export const APP_VERSION =
  typeof __APP_VERSION_LABEL__ !== 'undefined' ? __APP_VERSION_LABEL__ : 'V58 PRO';

export const STORAGE_KEYS = {
  DATA: 'nomina_stellantis_universal_data_v3',
  CONFIG: 'nomina_stellantis_universal_config_v4',
  EXTRAS: 'nomina_stellantis_universal_extras_diarias_v1',
  PATRON: 'nomina_stellantis_universal_patron_v3',
  START: 'nomina_stellantis_universal_start_v3',
  DIRTY_OFFLINE: 'nomina_stellantis_dirty_offline_v1',
  ONBOARDING_DISMISSED: 'nomina_stellantis_onboarding_dismissed_v1',
  LAST_SYNCED_UID: 'nomina_stellantis_last_synced_uid_v1',
};

export const SHIFT_TYPES = {
  LIBRE: 0,
  NOCHE: 1,
  FESTIVO: 2,
  VACACIONES: 3,
  CONVENIO: 4,
  ADECUACION: 5,
  DIA: 6,
};

export const COLORS = {
  NOCHE: '#2979ff',
  FESTIVO: '#ff1744',
  VACACIONES: '#00e676',
  CONVENIO: '#ffea00',
  ADECUACION: '#00b0ff',
  DIA: '#ffffff',
  LIBRE: '#1a1a1a',
  EXTRA: '#ff9100',
  BOLSA: '#ffd700',
};

// Valores neutros en 0 para evitar exponer datos salariales personales en el código público.
export const DEFAULT_CONFIG = {
  salario: 0,
  pagaExtra: 0,
  pagaExtraVeranoMes: 4,   // Mayo (abono fin junio)
  pagaExtraNavidadMes: 9,  // Octubre (abono fin noviembre)
  cobroMesVencido: true,   // Lo trabajado en el mes M-1 se cobra a fin del mes M
  noche: 0,
  garantia: 0,
  festivo: 0,
  deduccion: 0,
  prorrataSS: 0,
  f99: 0,
  bolsa: 0,
  sumarExtrasABolsa: true,
  extraBase: 0,
  otros: 0,
  adecTotal: 0,
  mesesOtros: 12,
  precioExtra: 0,
  isDemoExample: false,
  mesesParams: {} as Record<string, any>,
};

// Ejemplo ficticio explícito con cifras redondas inventadas (solo bajo solicitud del usuario).
export const DEMO_EXAMPLE_CONFIG = {
  salario: 1800,
  pagaExtra: 1800,
  pagaExtraVeranoMes: 4,
  pagaExtraNavidadMes: 9,
  cobroMesVencido: true,
  noche: 2.5,
  garantia: 1.8,
  festivo: 6,
  deduccion: 15,
  prorrataSS: 300,
  f99: 0,
  bolsa: 12,
  sumarExtrasABolsa: true,
  extraBase: 0,
  otros: 25,
  adecTotal: 8,
  mesesOtros: 12,
  precioExtra: 18,
  isDemoExample: true,
  mesesParams: {} as Record<string, any>,
};

export const GLOSSARY_ITEMS = [
  {
    code: 'H. TRAB',
    title: 'Horas trabajadas',
    description: 'Suma anual estimada de horas trabajadas (7,75 h por cada turno de Día, Noche o Festivo). La referencia de 1.720 h/año es orientativa.',
  },
  {
    code: 'EXTRAS',
    title: 'Horas extra',
    description: 'Total anual de horas extra: suma de la base arrastrada configurada en Datos más las horas extra diarias registradas en el calendario.',
  },
  {
    code: 'CONV',
    title: 'Días de convenio',
    description: 'Días libres por convenio disfrutados en el año (referencia habitual: 2 días al año).',
  },
  {
    code: 'ADEC',
    title: 'Días de adecuación',
    description: 'Días de adecuación de jornada marcados en el año frente al saldo anual total configurado en Datos.',
  },
  {
    code: 'BOLSA',
    title: 'Bolsa de horas',
    description: 'Saldo acumulado en bolsa: base oficial del año más las horas extra de meses en los que no esté marcada la casilla de cobro.',
  },
  {
    code: 'VAC',
    title: 'Vacaciones',
    description: 'Días de vacaciones marcados en el calendario (referencia habitual: 30 días naturales/año).',
  },
  {
    code: 'FEST',
    title: 'Festivo',
    description: 'Turno trabajado en sábado, domingo o festivo que devenga plus festivo (KA9) además de computar como jornada trabajada.',
  },
];

export const PAYSLIP_CODE_HELP: Record<string, { label: string; description: string }> = {
  G60: {
    label: 'G60 Salario Base',
    description: 'Salario base mensual prorrateado en base comercial de 30 días (descontando los días liquidados en concepto de vacaciones).',
  },
  G70: {
    label: 'G70 Vacaciones',
    description: 'Importe proporcional del salario base correspondiente a los días de vacaciones (VAC) marcados en el mes.',
  },
  K05: {
    label: 'K05 Turno Variable Nocturno',
    description: 'Plus por horas trabajadas en turno nocturno (7,75 h por noche o ajuste manual) multiplicadas por el precio/hora K05.',
  },
  K75: {
    label: 'K75 Garantía Nocturna',
    description: 'Complemento de garantía nocturna calculado sobre 3,75 unidades por cada noche trabajada (proporcional a las horas de noche).',
  },
  KA9: {
    label: 'KA9 Jornada Ord. Sáb/Dom/Festivo',
    description: 'Plus por horas trabajadas en sábado, domingo o festivo (FEST): 7,75 h por turno festivo (o ajuste manual) por su precio/hora.',
  },
  K70_KEA: {
    label: 'Fijos (K70, KEA, Plus Transp.)',
    description: 'Suma mensual de pluses fijos habituales configurados en Precios (puede omitirse en agosto si seleccionas 11 meses).',
  },
  F75: {
    label: 'F75 IRPF',
    description: 'Retención estimada de IRPF aplicada sobre el total de devengos brutos del mes según el porcentaje configurado.',
  },
  F99: {
    label: 'F99 Retención en especie',
    description: 'Retención fija repercutida por retribución en especie configurada en Precios (si aplica en tu recibo).',
  },
  SS: {
    label: 'Seguridad Social (6,50 %)',
    description: 'Cotización obrera estimada: 4,70 % contingencias comunes + 1,55 % desempleo + 0,10 % formación + 0,15 % MEI sobre base SS.',
  },
  KG5_U27: {
    label: 'Ajuste Neto / Comedor (KG5 - U27)',
    description: 'Ajuste directo sobre el líquido a percibir (por ejemplo compensaciones o descuentos de comedor en neto).',
  },
};

export const R2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const safeNum = (val: any, fallback = 0): number => {
  if (val === '' || val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    const parsed = parseDecimalInput(val);
    return parsed === '' ? fallback : parsed;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

// Acepta coma (,) y punto (.) decimal, además de separadores de miles españoles (ej. 2.516,37).
export const parseDecimalInput = (raw: string): number | '' => {
  if (raw === '' || raw === null || raw === undefined) return '';
  let cleaned = String(raw).trim().replace(/\s+/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '+' || cleaned === ',' || cleaned === '.') return '';
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');
  if (hasComma && hasDot) {
    // Si la coma aparece después del punto, el punto es separador de miles (formato ES: 1.234,56)
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato EN: 1,234.56
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    cleaned = cleaned.replace(',', '.');
  }
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : '';
};

export const formatDecimalES = (n: any, minDecimals = 2, maxDecimals = 2): string => {
  const num = safeNum(n, 0);
  return num.toLocaleString('es-ES', {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  });
};

export const formatEditableDecimalES = (val: any, maxDecimals = 6): string => {
  if (val === '' || val === null || val === undefined) return '';
  const num = safeNum(val, NaN);
  if (!Number.isFinite(num)) return '';
  // Sin separador de miles para facilitar edición directa, pero siempre con coma decimal.
  const rounded = Number(num.toFixed(maxDecimals));
  return String(rounded).replace('.', ',');
};

export const isConfigEmpty = (conf: any): boolean => {
  if (!conf) return true;
  return (
    safeNum(conf.salario, 0) === 0 &&
    safeNum(conf.pagaExtra, 0) === 0 &&
    safeNum(conf.noche, 0) === 0 &&
    safeNum(conf.garantia, 0) === 0 &&
    safeNum(conf.festivo, 0) === 0 &&
    safeNum(conf.deduccion, 0) === 0 &&
    safeNum(conf.otros, 0) === 0 &&
    safeNum(conf.precioExtra, 0) === 0
  );
};

export const normalizeIrpf = (val: any, fallback: any) => {
  const raw = val !== undefined && val !== '' && val !== null ? safeNum(val, 0) : safeNum(fallback, 0);
  if (raw > 0 && raw < 1) {
    return R2(Math.max(0, (raw - 0.065) * 100));
  }
  return raw;
};

export const getYearConfig = (configMap: Record<string, any>, year: number | string) => {
  const yStr = year.toString();
  const keys = Object.keys(configMap || {}).sort().reverse();
  const rawConf = configMap?.[yStr] || (keys.length > 0 ? configMap[keys[0]] : DEFAULT_CONFIG) || DEFAULT_CONFIG;
  return {
    ...DEFAULT_CONFIG,
    ...rawConf,
    noche: safeNum(rawConf.noche, 0),
    prorrataSS: rawConf.prorrataSS !== undefined ? safeNum(rawConf.prorrataSS, 0) : 0,
    f99: rawConf.f99 !== undefined ? safeNum(rawConf.f99, 0) : 0,
    pagaExtraVeranoMes: rawConf.pagaExtraVeranoMes !== undefined ? safeNum(rawConf.pagaExtraVeranoMes, 4) : 4,
    pagaExtraNavidadMes: rawConf.pagaExtraNavidadMes !== undefined ? safeNum(rawConf.pagaExtraNavidadMes, 9) : 9,
    cobroMesVencido: rawConf.cobroMesVencido !== undefined ? Boolean(rawConf.cobroMesVencido) : true,
    sumarExtrasABolsa: rawConf.sumarExtrasABolsa !== undefined ? Boolean(rawConf.sumarExtrasABolsa) : true,
    isDemoExample: Boolean(rawConf.isDemoExample),
  };
};

export const calculateUnpaidExtrasForYear = (
  year: number,
  extras: Record<string, number>,
  rawConfig: any
): number => {
  const yPrefix = `${year}-`;
  let unpaid = 0;
  Object.entries(extras || {}).forEach(([dateStr, val]) => {
    if (!dateStr.startsWith(yPrefix)) return;
    const parts = dateStr.split('-');
    if (parts.length < 2) return;
    const mIdx = parseInt(parts[1], 10) - 1;
    if (Number.isNaN(mIdx)) return;
    const monthParam = rawConfig?.mesesParams?.[mIdx.toString()];
    const cobrarExtras = Boolean(monthParam?.cobrarExtras);
    if (!cobrarExtras) {
      unpaid += safeNum(val, 0);
    }
  });
  return R2(unpaid);
};

export const getDefaultOtrosForMonth = (month: number, rawConfig: any): number => {
  const mesesOtros = rawConfig?.mesesOtros !== undefined ? safeNum(rawConfig.mesesOtros, 12) : 12;
  return (mesesOtros === 11 && month === 7) ? 0 : R2(safeNum(rawConfig?.otros, 0));
};

export const calculatePayrollForMonth = (
  year: number,
  month: number,
  data: Record<string, number>,
  extras: Record<string, number>,
  rawConfig: any,
  customMonthParams?: any
) => {
  let cN = 0, cF = 0, cV = 0, cD = 0, cT = 0, hExtraMes = 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const v = data[k] || 0;
    if (v === SHIFT_TYPES.NOCHE) { cN++; cT++; }
    else if (v === SHIFT_TYPES.FESTIVO) { cN++; cF++; cT++; }
    else if (v === SHIFT_TYPES.DIA) { cD++; cT++; }
    else if (v === SHIFT_TYPES.VACACIONES) { cV++; }
    if (extras[k]) hExtraMes += safeNum(extras[k], 0);
  }
  hExtraMes = R2(hExtraMes);

  const p = customMonthParams || rawConfig?.mesesParams?.[month.toString()] || {};
  // Si el campo irpf existe explícitamente como '' en edición, computa como 0; si no existe, hereda el anual.
  const irpfPct = customMonthParams && customMonthParams.irpf === ''
    ? 0
    : normalizeIrpf(p.irpf, rawConfig?.deduccion);

  const hNoche = p.hNocheManual !== undefined && p.hNocheManual !== '' ? safeNum(p.hNocheManual, 0) : R2(cN * 7.75);
  const hGarantia = R2((hNoche / 7.75) * 3.75);
  const hFestivo = p.hFestivoManual !== undefined && p.hFestivoManual !== '' ? safeNum(p.hFestivoManual, 0) : R2(cF * 7.75);

  const salarioTotal = R2(safeNum(rawConfig?.salario, 0));
  const ratioDia = salarioTotal / 30;
  const diasVac = Math.min(30, cV);
  const diasBase = Math.max(0, 30 - diasVac);
  const impVacaciones = diasVac > 0 ? R2(diasVac * ratioDia) : 0;
  const impBase = R2(salarioTotal - impVacaciones);

  const impNoche = R2(hNoche * safeNum(rawConfig?.noche, 0));
  const impGarantia = R2(hGarantia * safeNum(rawConfig?.garantia, 0));
  const impFestivo = R2(hFestivo * safeNum(rawConfig?.festivo, 0));

  const defaultOtros = getDefaultOtrosForMonth(month, rawConfig);
  // Si el usuario dejó vacío el campo Fijos en edición (otrosMes === ''), computa como 0;
  // si nunca se fijó para ese mes (undefined), usa el valor base anual (que también se muestra editable en el campo).
  let impOtros: number;
  if (customMonthParams && Object.prototype.hasOwnProperty.call(customMonthParams, 'otrosMes')) {
    impOtros = customMonthParams.otrosMes === '' ? 0 : R2(safeNum(customMonthParams.otrosMes, 0));
  } else if (p.otrosMes !== undefined && p.otrosMes !== '') {
    impOtros = R2(safeNum(p.otrosMes, 0));
  } else {
    impOtros = R2(defaultOtros);
  }

  const mesExtraVerano = rawConfig?.pagaExtraVeranoMes !== undefined ? safeNum(rawConfig.pagaExtraVeranoMes, 5) : 5;
  const mesExtraNavidad = rawConfig?.pagaExtraNavidadMes !== undefined ? safeNum(rawConfig.pagaExtraNavidadMes, 9) : 9;
  const impPagaExtra = (month === mesExtraVerano || month === mesExtraNavidad) ? R2(safeNum(rawConfig?.pagaExtra, 0)) : 0;

  let impExtras = 0;
  if (hExtraMes !== 0 && p.cobrarExtras) {
    impExtras = R2(hExtraMes * safeNum(rawConfig?.precioExtra, 0));
  }

  const valPrima = R2(safeNum(p.prima, 0));
  const ajusteNeto = R2(safeNum(p.ajusteNeto, 0));

  const totalBruto = R2(impBase + impVacaciones + impNoche + impGarantia + impFestivo + impPagaExtra + impOtros + impExtras + valPrima);

  const prorrataSS = safeNum(rawConfig?.prorrataSS, 0);
  const f99 = safeNum(rawConfig?.f99, 0);
  const baseSS = totalBruto > 0 || prorrataSS > 0 ? R2((totalBruto - impPagaExtra) + prorrataSS) : 0;

  const cuotaIRPF = R2(totalBruto * (irpfPct / 100));
  const cuotaSS = R2(
    R2(baseSS * 0.047) +
    R2(baseSS * 0.0155) +
    R2(baseSS * 0.001) +
    R2(baseSS * 0.0015)
  );

  const totalDeduccion = R2(cuotaIRPF + cuotaSS + f99);
  const liquido = R2(totalBruto - totalDeduccion + ajusteNeto);

  return {
    cT, cN, cF, cV, cD, daysInMonth,
    diasBase, diasVac, ratioDia,
    hNoche, hGarantia, hFestivo, hExtraMes,
    impBase, impVacaciones, impNoche, impGarantia, impFestivo, impOtros, impPagaExtra, impExtras, valPrima,
    baseSS, cuotaIRPF, cuotaSS, f99, irpfPct, ajusteNeto,
    totalBruto, totalDeduccion, liquido
  };
};


const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const parseLocalDate = (dateStr: string): Date | null => {
  if (typeof dateStr !== 'string' || !DATE_KEY_REGEX.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
};

export const getReferenceMonday = (dateStr: string): Date | null => {
  const ref = parseLocalDate(dateStr);
  if (!ref) return null;
  const day = ref.getDay();
  const offsetToMonday = day === 0 ? -6 : 1 - day;
  return new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + offsetToMonday, 12, 0, 0);
};

export const diffDaysUTC = (a: Date, b: Date): number => {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86400000);
};

export const sanitizeImportedBackup = (raw: any) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const hasAnySection =
    raw.data !== undefined ||
    raw.d !== undefined ||
    raw.extras !== undefined ||
    raw.e !== undefined ||
    raw.configAnual !== undefined ||
    raw.config !== undefined ||
    raw.patron !== undefined ||
    raw.start !== undefined;

  if (!hasAnySection) return null;

  const result: {
    data?: Record<string, number>;
    extras?: Record<string, number>;
    config?: Record<string, any>;
    patron?: number[];
    start?: string;
  } = {};

  const rawData = raw.data ?? raw.d;
  if (rawData !== undefined) {
    if (typeof rawData !== 'object' || rawData === null || Array.isArray(rawData)) return null;
    const cleanData: Record<string, number> = {};
    Object.entries(rawData).forEach(([k, v]) => {
      if (!DATE_KEY_REGEX.test(k)) return;
      const t = Math.trunc(Number(v));
      if (Number.isInteger(t) && t >= 1 && t <= 6) {
        cleanData[k] = t;
      }
    });
    result.data = cleanData;
  }

  const rawExtras = raw.extras ?? raw.e;
  if (rawExtras !== undefined) {
    if (typeof rawExtras !== 'object' || rawExtras === null || Array.isArray(rawExtras)) return null;
    const cleanExtras: Record<string, number> = {};
    Object.entries(rawExtras).forEach(([k, v]) => {
      if (!DATE_KEY_REGEX.test(k)) return;
      const h = Number(v);
      if (Number.isFinite(h) && h !== 0 && h >= -24 && h <= 24) {
        cleanExtras[k] = R2(h);
      }
    });
    result.extras = cleanExtras;
  }

  if (raw.patron !== undefined) {
    if (!Array.isArray(raw.patron) || raw.patron.length !== 42) return null;
    result.patron = raw.patron.map((v: any) => (Number(v) === 1 ? 1 : 0));
  }

  if (raw.start !== undefined) {
    if (typeof raw.start !== 'string' || !DATE_KEY_REGEX.test(raw.start)) return null;
    result.start = raw.start;
  }

  const rawConf = raw.configAnual ?? raw.config;
  if (rawConf !== undefined) {
    if (typeof rawConf !== 'object' || rawConf === null || Array.isArray(rawConf)) return null;
    if (rawConf.salario !== undefined) {
      const yStr = new Date().getFullYear().toString();
      result.config = { [yStr]: { ...DEFAULT_CONFIG, ...rawConf } };
    } else {
      const cleanYears: Record<string, any> = {};
      Object.entries(rawConf).forEach(([yKey, yVal]) => {
        if (/^\d{4}$/.test(yKey) && typeof yVal === 'object' && yVal !== null) {
          cleanYears[yKey] = { ...DEFAULT_CONFIG, ...yVal };
        }
      });
      result.config = cleanYears;
    }
  }

  return result;
};

export interface BackupPreviewSummary {
  fileName: string;
  exportedAt: string | null;
  turnCount: number;
  extrasCount: number;
  dateRange: string | null;
  configYears: string[];
  hasPatron: boolean;
  raw: any;
}

export const inspectBackupSummary = (raw: any, fileName: string, lastModified?: number): BackupPreviewSummary | null => {
  const sanitized = sanitizeImportedBackup(raw);
  if (!sanitized) return null;

  const turnDates = Object.keys(sanitized.data || {}).sort();
  const extraDates = Object.keys(sanitized.extras || {}).sort();
  const allDates = Array.from(new Set([...turnDates, ...extraDates])).sort();
  const dateRange = allDates.length > 0
    ? (allDates[0] === allDates[allDates.length - 1] ? allDates[0] : `${allDates[0]} a ${allDates[allDates.length - 1]}`)
    : null;

  let exportedAt: string | null = null;
  if (typeof raw?.exportedAt === 'string' && !Number.isNaN(Date.parse(raw.exportedAt))) {
    exportedAt = new Date(raw.exportedAt).toLocaleString('es-ES');
  } else if (lastModified) {
    exportedAt = new Date(lastModified).toLocaleString('es-ES');
  }

  return {
    fileName,
    exportedAt,
    turnCount: turnDates.length,
    extrasCount: extraDates.length,
    dateRange,
    configYears: Object.keys(sanitized.config || {}).sort(),
    hasPatron: Boolean(sanitized.patron),
    raw,
  };
};
