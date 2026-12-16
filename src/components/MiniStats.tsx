import React, { useMemo, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { SHIFT_TYPES, getYearConfig, calculateUnpaidExtrasForYear, safeNum, formatDecimalES } from '../lib/constants';
import { Pencil, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react';

interface MiniStatsProps {
  currentDate: Date;
  onOpenConfigTab?: (tab: string) => void;
  onOpenHelp?: () => void;
}

export const MiniStats = ({ currentDate, onOpenConfigTab, onOpenHelp }: MiniStatsProps) => {
  const { state } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);

  const year = currentDate.getFullYear();

  const {
    conf,
    cVacAnual,
    cConvAnual,
    cAdecAnual,
    horasTrabajadas,
    hExtraStr,
    adecTotal,
    unpaidExtrasToBolsa,
    bolsa,
  } = useMemo(() => {
    const yearPrefix = `${year}-`;
    let diasT = 0;
    let vacAnual = 0;
    let convAnual = 0;
    let adecAnual = 0;

    Object.entries(state.data).forEach(([k, est]) => {
      if (k.startsWith(yearPrefix)) {
        if (est === SHIFT_TYPES.NOCHE || est === SHIFT_TYPES.FESTIVO || est === SHIFT_TYPES.DIA) diasT++;
        if (est === SHIFT_TYPES.VACACIONES) vacAnual++;
        if (est === SHIFT_TYPES.CONVENIO) convAnual++;
        if (est === SHIFT_TYPES.ADECUACION) adecAnual++;
      }
    });

    const yearConf = getYearConfig(state.config, year);
    let hExtraAnual = safeNum(yearConf.extraBase, 0);

    Object.entries(state.extras).forEach(([k, val]) => {
      if (k.startsWith(yearPrefix)) hExtraAnual += safeNum(val, 0);
    });

    const unpaidExtrasToBolsa = yearConf.sumarExtrasABolsa
      ? calculateUnpaidExtrasForYear(year, state.extras, yearConf)
      : 0;

    return {
      conf: yearConf,
      cVacAnual: vacAnual,
      cConvAnual: convAnual,
      cAdecAnual: adecAnual,
      horasTrabajadas: formatDecimalES(diasT * 7.75, 1, 1),
      hExtraStr: formatDecimalES(hExtraAnual, 1, 1),
      adecTotal: safeNum(yearConf.adecTotal, 0),
      unpaidExtrasToBolsa,
      bolsa: formatDecimalES(safeNum(yearConf.bolsa, 0) + unpaidExtrasToBolsa, 1, 1),
    };
  }, [year, state.data, state.extras, state.config]);

  return (
    <div className="bg-black border-b border-gray-800 shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Ocultar resumen anual de horas, extras y bolsa' : 'Mostrar resumen anual de horas trabajadas, extras, convenio, adecuación, bolsa y vacaciones'}
        className="w-full min-h-[30px] px-2.5 py-1 flex items-center justify-between gap-2 bg-[#0d0d0d] hover:bg-[#161616] text-[11px] font-bold text-gray-200 cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <BarChart3 size={13} className="text-[#64b5f6] shrink-0" aria-hidden="true" />
          <span className="uppercase tracking-wide text-gray-200 shrink-0">Anual {year}:</span>
          <span className="text-white font-black shrink-0">{horasTrabajadas}h</span>
          <span className="text-gray-500">·</span>
          <span className="text-[#ffd700] font-black shrink-0">Bolsa {bolsa}h</span>
          <span className="text-gray-500">·</span>
          <span className="text-[#00e676] font-black shrink-0">Vac {cVacAnual}</span>
        </span>
        <span className="flex items-center gap-1 text-[10px] text-[#64b5f6] font-black shrink-0">
          <span>{isOpen ? 'Ocultar' : 'Ver todo'}</span>
          {isOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </span>
      </button>

      {isOpen && (
        <div className="grid grid-cols-6 gap-0.5 p-0.5 bg-black border-t border-gray-800 text-center fade-in">
          <button
            type="button"
            onClick={onOpenHelp}
            title="Horas trabajadas en el año (7,75 h por turno). Pulsa para ver el glosario"
            aria-label={`Horas trabajadas en ${year}: ${horasTrabajadas} horas de 1.720 orientativas al año. Pulsa para abrir el glosario`}
            className="flex flex-col items-center justify-center font-bold border-r border-gray-800 hover:bg-gray-900 cursor-pointer py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-gray-200 leading-tight truncate w-full">H. TRAB</span>
            <span className="text-[8px] sm:text-[9px] text-gray-300 leading-tight">1.720/AÑO</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{horasTrabajadas}h</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenConfigTab?.('datos')}
            title="Horas extra anuales. Pulsa para ajustar la base arrastrada en Datos"
            aria-label={`Horas extra anuales en ${year}: ${hExtraStr} horas. Pulsar para ajustar`}
            className="flex flex-col items-center justify-center font-bold border-r border-gray-800 bg-[#ff9100]/25 hover:bg-[#ff9100]/35 cursor-pointer transition-colors py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-[#ffab40] leading-tight inline-flex items-center justify-center gap-0.5 w-full truncate">
              <span>EXTRAS</span>
              <Pencil size={9} className="shrink-0" aria-hidden="true" />
            </span>
            <span className="text-[8px] sm:text-[9px] text-gray-200 leading-tight">{year}</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{hExtraStr}h</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenConfigTab?.('turnos')}
            title="Días de convenio disfrutados en el año. Pulsa para gestionar turnos"
            aria-label={`Días de convenio en ${year}: ${cConvAnual} de 2 al año. Pulsar para gestionar turnos`}
            className="flex flex-col items-center justify-center font-bold border-r border-gray-800 bg-[#ffea00]/25 hover:bg-[#ffea00]/35 cursor-pointer transition-colors py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-[#ffea00] leading-tight inline-flex items-center justify-center gap-0.5 w-full truncate">
              <span>CONV</span>
              <Pencil size={9} className="shrink-0" aria-hidden="true" />
            </span>
            <span className="text-[8px] sm:text-[9px] text-gray-200 leading-tight">2/AÑO</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{cConvAnual}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenConfigTab?.('datos')}
            title="Días de adecuación disfrutados frente al saldo anual. Pulsa para ajustar"
            aria-label={`Días de adecuación en ${year}: ${cAdecAnual} de ${adecTotal}. Pulsar para ajustar`}
            className="flex flex-col items-center justify-center font-bold border-r border-gray-800 bg-[#00b0ff]/25 hover:bg-[#00b0ff]/35 cursor-pointer transition-colors py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-[#40c4ff] leading-tight inline-flex items-center justify-center gap-0.5 w-full truncate">
              <span>ADEC</span>
              <Pencil size={9} className="shrink-0" aria-hidden="true" />
            </span>
            <span className="text-[8px] sm:text-[9px] text-gray-200 leading-tight">{cAdecAnual}/{adecTotal}</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{cAdecAnual}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenConfigTab?.('datos')}
            title={conf.sumarExtrasABolsa
              ? `Bolsa de horas: base ${formatDecimalES(conf.bolsa, 1, 1)}h + extras a bolsa ${formatDecimalES(unpaidExtrasToBolsa, 1, 1)}h`
              : 'Bolsa oficial manual. Pulsa para ajustar'}
            aria-label={`Bolsa de horas en ${year}: ${bolsa} horas. Pulsar para ajustar`}
            className="flex flex-col items-center justify-center font-bold border-r border-gray-800 bg-[#ffd700]/25 hover:bg-[#ffd700]/35 cursor-pointer transition-colors py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-[#ffd700] leading-tight inline-flex items-center justify-center gap-0.5 w-full truncate">
              <span>BOLSA</span>
              <Pencil size={9} className="shrink-0" aria-hidden="true" />
            </span>
            <span className="text-[8px] sm:text-[9px] text-gray-200 leading-tight">{year}</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{bolsa}h</span>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            title="Vacaciones disfrutadas en el año (referencia 30 días/año). Pulsa para ver el glosario"
            aria-label={`Vacaciones en ${year}: ${cVacAnual} de 30 días al año. Pulsa para abrir el glosario`}
            className="flex flex-col items-center justify-center font-bold bg-[#00e676]/20 hover:bg-[#00e676]/30 cursor-pointer py-1 px-0.5 min-w-0 min-h-[44px]"
          >
            <span className="text-[9px] sm:text-[10px] uppercase text-[#00e676] leading-tight truncate w-full">VAC</span>
            <span className="text-[8px] sm:text-[9px] text-gray-200 leading-tight">30/AÑO</span>
            <span className="text-[11px] sm:text-xs text-white mt-0.5 font-black">{cVacAnual}</span>
          </button>
        </div>
      )}
    </div>
  );
};
