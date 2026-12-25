import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONFIG,
  DEMO_EXAMPLE_CONFIG,
  SHIFT_TYPES,
  calculatePayrollForMonth,
  calculateUnpaidExtrasForYear,
  getYearConfig,
  normalizeIrpf,
  parseDecimalInput,
  safeNum,
  sanitizeImportedBackup,
} from './constants';

describe('parseDecimalInput y safeNum', () => {
  it('normaliza formatos decimales español e inglés', () => {
    expect(parseDecimalInput('2.516,37')).toBe(2516.37);
    expect(parseDecimalInput('1,234.56')).toBe(1234.56);
    expect(parseDecimalInput('15,5')).toBe(15.5);
    expect(parseDecimalInput('')).toBe('');
    expect(safeNum('3,15', 0)).toBe(3.15);
    expect(safeNum(undefined, 7)).toBe(7);
  });
});

describe('normalizeIrpf', () => {
  it('convierte factores legacy menores que 1 descontando el 6,5% de SS', () => {
    expect(normalizeIrpf(0.215, 0)).toBe(15);
    expect(normalizeIrpf(18.5, 0)).toBe(18.5);
    expect(normalizeIrpf('', 14)).toBe(14);
  });
});

describe('calculatePayrollForMonth', () => {
  it('calcula turnos de noche, festivo, vacaciones, SS (6,50%) e IRPF con cifras de ejemplo', () => {
    const data: Record<string, number> = {
      '2026-04-01': SHIFT_TYPES.NOCHE,
      '2026-04-02': SHIFT_TYPES.NOCHE,
      '2026-04-04': SHIFT_TYPES.FESTIVO,
      '2026-04-10': SHIFT_TYPES.VACACIONES,
      '2026-04-11': SHIFT_TYPES.VACACIONES,
    };
    const extras: Record<string, number> = {
      '2026-04-01': 2,
    };
    const conf = {
      ...DEMO_EXAMPLE_CONFIG,
      deduccion: 15,
      mesesParams: {
        '3': { cobrarExtras: true },
      },
    };

    const res = calculatePayrollForMonth(2026, 3, data, extras, conf);

    expect(res.cN).toBe(3); // 2 noches + 1 festivo
    expect(res.cF).toBe(1);
    expect(res.cV).toBe(2);
    expect(res.hNoche).toBe(23.25);
    expect(res.hGarantia).toBe(11.25);
    expect(res.hFestivo).toBe(7.75);
    expect(res.impVacaciones).toBe(120);
    expect(res.impBase).toBe(1680);
    expect(res.impExtras).toBe(36);
    expect(res.impPagaExtra).toBe(0);
    expect(res.baseSS).toBe(2285.88);
    expect(res.cuotaSS).toBe(148.59);
  });

  it('aplica la paga extra de verano en mayo (índice 4) incluso si falta en configuraciones antiguas', () => {
    const legacyConf = {
      salario: 1800,
      pagaExtra: 1800,
      noche: 0,
      garantia: 0,
      festivo: 0,
      deduccion: 10,
      prorrataSS: 300,
      otros: 0,
    };

    const mayo = calculatePayrollForMonth(2026, 4, {}, {}, legacyConf);
    const junio = calculatePayrollForMonth(2026, 5, {}, {}, legacyConf);

    expect(getYearConfig({ '2026': legacyConf }, 2026).pagaExtraVeranoMes).toBe(4);
    expect(DEFAULT_CONFIG.pagaExtraVeranoMes).toBe(4);
    expect(mayo.impPagaExtra).toBe(1800);
    expect(junio.impPagaExtra).toBe(0);
    // La paga extra no suma dos veces a la base SS (ya va en prorrataSS)
    expect(mayo.baseSS).toBe(2100);
  });
});

describe('calculateUnpaidExtrasForYear', () => {
  it('suma solo las horas extra de meses sin cobro marcado', () => {
    const extras = {
      '2026-01-10': 2,
      '2026-02-15': 3.5,
      '2025-12-20': 4,
    };
    const conf = {
      mesesParams: {
        '0': { cobrarExtras: true },
        '1': { cobrarExtras: false },
      },
    };
    expect(calculateUnpaidExtrasForYear(2026, extras, conf)).toBe(3.5);
  });
});

describe('sanitizeImportedBackup', () => {
  it('filtra fechas, turnos y horas extra fuera de rango', () => {
    const clean = sanitizeImportedBackup({
      data: {
        '2026-05-01': SHIFT_TYPES.NOCHE,
        'fecha-mala': 1,
        '2026-05-02': 99,
      },
      extras: {
        '2026-05-01': 2.5,
        '2026-05-02': 40,
      },
      patron: new Array(42).fill(0),
      start: '2026-01-05',
    });

    expect(clean).not.toBeNull();
    expect(clean?.data).toEqual({ '2026-05-01': SHIFT_TYPES.NOCHE });
    expect(clean?.extras).toEqual({ '2026-05-01': 2.5 });
    expect(clean?.patron?.length).toBe(42);
    expect(clean?.start).toBe('2026-01-05');
  });
});
