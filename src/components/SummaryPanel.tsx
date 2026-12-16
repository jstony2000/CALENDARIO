import React, { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { SHIFT_TYPES, getYearConfig } from '../lib/constants';
import { ChevronRight, ReceiptText } from 'lucide-react';

const SHORT_MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

interface SummaryPanelProps {
  currentDate: Date;
  onOpenPayroll?: () => void;
}

export const SummaryPanel = ({ currentDate, onOpenPayroll }: SummaryPanelProps) => {
  const { state } = useAppContext();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const conf = getYearConfig(state.config, year);
  const cobroMesVencido = conf.cobroMesVencido !== false;
  const reciboDate = cobroMesVencido ? new Date(year, month - 1, 1) : currentDate;
  const reciboShortMonth = SHORT_MONTHS_ES[reciboDate.getMonth()];

  const { cT, cN, cF, libres } = useMemo(() => {
    let t = 0;
    let n = 0;
    let f = 0;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const est = state.data[k] || 0;
      if (est === SHIFT_TYPES.NOCHE) {
        n++;
        t++;
      } else if (est === SHIFT_TYPES.FESTIVO) {
        n++;
        f++;
        t++;
      } else if (est === SHIFT_TYPES.DIA) {
        t++;
      }
    }

    return { cT: t, cN: n, cF: f, libres: daysInMonth - t };
  }, [year, month, state.data]);

  return (
    <button
      type="button"
      onClick={onOpenPayroll}
      title={
        cobroMesVencido
          ? `Ver recibo de ${reciboShortMonth} ${reciboDate.getFullYear()} (lo que se cobra a fin de mes)`
          : 'Ver recibo simulado de nómina del mes'
      }
      aria-label={`Resumen del mes: ${cT} días trabajados, ${cN} noches, ${cF} festivos, ${libres} libres. Pulsar para ver el recibo de ${reciboShortMonth} ${reciboDate.getFullYear()}`}
      className="w-full bg-[#111] hover:bg-[#191919] active:bg-[#222] transition-colors cursor-pointer border-t border-gray-700 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+5px)] shrink-0 flex items-center justify-between gap-1 text-center"
    >
      <div className="flex-1 min-w-0 grid grid-cols-4 gap-1">
        <div className="flex flex-col items-center justify-center min-w-0">
          <span className="text-[10px] text-gray-300 uppercase font-black leading-none truncate w-full">TRAB.</span>
          <span className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">{cT}</span>
        </div>
        <div className="flex flex-col items-center justify-center min-w-0">
          <span className="text-[10px] text-[#40a9ff] uppercase font-black leading-none truncate w-full">NOCH.</span>
          <span className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">{cN}</span>
        </div>
        <div className="flex flex-col items-center justify-center min-w-0">
          <span className="text-[10px] text-[#ff5252] uppercase font-black leading-none truncate w-full">FEST.</span>
          <span className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">{cF}</span>
        </div>
        <div className="flex flex-col items-center justify-center min-w-0">
          <span className="text-[10px] text-gray-300 uppercase font-black leading-none truncate w-full">LIBR.</span>
          <span className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">{libres}</span>
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#2979ff]/25 border border-[#2979ff] text-[10px] sm:text-xs font-black text-[#90caf9] uppercase">
        <ReceiptText size={12} aria-hidden="true" />
        <span>{cobroMesVencido ? `Recibo ${reciboShortMonth}` : 'Recibo'}</span>
        <ChevronRight size={13} aria-hidden="true" />
      </div>
    </button>
  );
};
