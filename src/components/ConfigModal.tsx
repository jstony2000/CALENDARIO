import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_CONFIG,
  DEMO_EXAMPLE_CONFIG,
  APP_VERSION,
  R2,
  safeNum,
  parseDecimalInput,
  formatDecimalES,
  formatEditableDecimalES,
  isConfigEmpty,
  normalizeIrpf,
  getYearConfig,
  getDefaultOtrosForMonth,
  calculatePayrollForMonth,
  calculateUnpaidExtrasForYear,
  getReferenceMonday,
  inspectBackupSummary,
  PAYSLIP_CODE_HELP,
  type BackupPreviewSummary,
} from '../lib/constants';
import { AlertTriangle, HelpCircle, Shield, Undo2, Download, Upload, Trash2, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import type { AppUpdaterState } from '../lib/appUpdater';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDate: Date;
  initialTab?: string;
  scrollToPayslip?: boolean;
  appUpdater?: AppUpdaterState;
}

const MONTHS_ES = [
  'ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO',
  'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE',
];

interface DecimalFieldProps {
  value: number | '';
  onValueChange: (val: number | '') => void;
  maxDecimals?: number;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

const DecimalField: React.FC<DecimalFieldProps> = ({
  value,
  onValueChange,
  maxDecimals = 2,
  placeholder,
  className,
  ariaLabel,
}) => {
  const [text, setText] = useState<string>(() =>
    value === '' || value === undefined || value === null ? '' : formatEditableDecimalES(value, maxDecimals)
  );
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setText(value === '' || value === undefined || value === null ? '' : formatEditableDecimalES(value, maxDecimals));
    }
  }, [value, maxDecimals]);

  return (
    <Input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={text}
      onFocus={() => { isFocusedRef.current = true; }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        onValueChange(parseDecimalInput(raw));
      }}
      onBlur={() => {
        isFocusedRef.current = false;
        const parsed = parseDecimalInput(text);
        onValueChange(parsed);
        setText(parsed === '' ? '' : formatEditableDecimalES(parsed, maxDecimals));
      }}
      className={className}
    />
  );
};

export const ConfigModal: React.FC<ConfigModalProps> = ({ isOpen, onClose, currentDate, initialTab = 'nomina', scrollToPayslip = false, appUpdater }) => {
  const {
    state,
    updateConfig,
    updateMonthConfig,
    applyPatron,
    updatePatron,
    updateStart,
    resetYear,
    restoreYearSnapshot,
    importData,
    clearAllLocalData,
  } = useAppContext();
  const { user } = useAuth();

  const [year, setYear] = useState(currentDate.getFullYear().toString());
  const [month, setMonth] = useState(currentDate.getMonth().toString());
  const [config, setConfig] = useState<any>(DEFAULT_CONFIG);
  const [monthParams, setMonthParams] = useState<any>({
    irpf: 0,
    prima: '',
    otrosMes: 0,
    ajusteNeto: '',
    hNocheManual: '',
    hFestivoManual: '',
    cobrarExtras: false,
  });

  const [activeTab, setActiveTab] = useState(initialTab);
  const [isEditingYear, setIsEditingYear] = useState(false);
  const [showAnnualBreakdown, setShowAnnualBreakdown] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [activeCodeHelp, setActiveCodeHelp] = useState<string | null>(null);

  // Confirmaciones y deshacer para acciones masivas en Turnos
  const [showApplyConfirm, setShowApplyConfirm] = useState(false);
  const [deleteYearInput, setDeleteYearInput] = useState('');
  const [undoSnapshot, setUndoSnapshot] = useState<{
    year: number;
    label: string;
    prevYearData: Record<string, number>;
  } | null>(null);

  // Confirmaciones de seguridad en Datos (copia / restauración / borrado local)
  const [showBackupWarning, setShowBackupWarning] = useState(false);
  const [pendingImport, setPendingImport] = useState<BackupPreviewSummary | null>(null);
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const payslipRef = useRef<HTMLDivElement | null>(null);
  const hasAutoCenteredRef = useRef(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3200);
  };

  const getValidYearStr = () => (/^\d{4}$/.test(year) ? year : currentDate.getFullYear().toString());

  const buildMonthParamsState = (conf: any, mStr: string) => {
    const mIdx = parseInt(mStr, 10) || 0;
    const saved = conf.mesesParams?.[mStr] || {};
    const defaultOtros = getDefaultOtrosForMonth(mIdx, conf);
    return {
      irpf: saved.irpf !== undefined && saved.irpf !== '' ? normalizeIrpf(saved.irpf, conf.deduccion) : safeNum(conf.deduccion, 0),
      prima: saved.prima ? saved.prima : '',
      otrosMes: saved.otrosMes !== undefined ? saved.otrosMes : defaultOtros,
      ajusteNeto: saved.ajusteNeto ? saved.ajusteNeto : '',
      hNocheManual: saved.hNocheManual !== undefined ? saved.hNocheManual : '',
      hFestivoManual: saved.hFestivoManual !== undefined ? saved.hFestivoManual : '',
      cobrarExtras: Boolean(saved.cobrarExtras),
    };
  };

  const loadConfigForYear = (y: string, mOverride?: string) => {
    const conf = getYearConfig(state.config, y);
    setConfig(conf);
    const m = mOverride !== undefined ? mOverride : month;
    setMonthParams(buildMonthParamsState(conf, m));
  };

  useEffect(() => {
    if (isOpen) {
      const currentYearConf = getYearConfig(state.config, currentDate.getFullYear());
      const useMesVencido = scrollToPayslip && currentYearConf.cobroMesVencido !== false;
      const targetDate = useMesVencido
        ? new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
        : currentDate;
      const y = targetDate.getFullYear().toString();
      const m = targetDate.getMonth().toString();
      setActiveTab(initialTab || 'nomina');
      setShowApplyConfirm(false);
      setDeleteYearInput('');
      setShowBackupWarning(false);
      setPendingImport(null);
      setConfirmClearLocal(false);
      setActiveCodeHelp(null);
      setYear(y);
      setMonth(m);
      loadConfigForYear(y, m);
    }
  }, [isOpen, currentDate, initialTab, scrollToPayslip]);

  const centerPayslipInstantly = (node: HTMLDivElement | null) => {
    if (!node) return;
    const scroller = node.closest('[data-slot="dialog-content"]') as HTMLElement | null;
    if (scroller) {
      const nodeRect = node.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const offsetTop = nodeRect.top - scrollerRect.top + scroller.scrollTop;
      const targetTop = Math.max(0, offsetTop - Math.max(0, (scroller.clientHeight - node.offsetHeight) / 2));
      scroller.scrollTop = targetTop;
    } else {
      node.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'center' });
    }
  };

  useEffect(() => {
    if (!isOpen) {
      hasAutoCenteredRef.current = false;
    }
  }, [isOpen]);

  const attachPayslipRef = (node: HTMLDivElement | null) => {
    payslipRef.current = node;
    if (node && isOpen && scrollToPayslip && !hasAutoCenteredRef.current) {
      hasAutoCenteredRef.current = true;
      centerPayslipInstantly(node);
      requestAnimationFrame(() => centerPayslipInstantly(node));
    }
  };

  const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const y = e.target.value;
    setYear(y);
    if (y.length === 4) {
      loadConfigForYear(y);
    }
  };

  const handleMonthChange = (val: string) => {
    setMonth(val);
    setMonthParams(buildMonthParamsState(config, val));
  };

  const handleConfigChange = (key: string, value: any) => {
    setConfig((prev: any) => ({ ...prev, [key]: value, isDemoExample: false }));
  };

  const handleMonthParamChange = (key: string, value: any) => {
    setMonthParams((prev: any) => ({ ...prev, [key]: value }));
  };

  const loadDemoExample = () => {
    const demoConf = { ...DEMO_EXAMPLE_CONFIG, mesesParams: {} };
    setConfig(demoConf);
    setMonthParams(buildMonthParamsState(demoConf, month));
    showToast('Ejemplo ficticio cargado solo para vista previa (no guardado todavía)');
  };

  const resetConfigToZero = () => {
    const zeroConf = { ...DEFAULT_CONFIG, mesesParams: {} };
    setConfig(zeroConf);
    setMonthParams(buildMonthParamsState(zeroConf, month));
    showToast('Parámetros restablecidos a 0');
  };

  const saveMonthOnly = () => {
    const validYear = getValidYearStr();
    if (validYear !== year) setYear(validYear);
    const cleanMonth = {
      irpf: monthParams.irpf === '' ? 0 : safeNum(monthParams.irpf, 0),
      prima: safeNum(monthParams.prima, 0),
      otrosMes: monthParams.otrosMes === '' ? 0 : safeNum(monthParams.otrosMes, 0),
      ajusteNeto: safeNum(monthParams.ajusteNeto, 0),
      hNocheManual: monthParams.hNocheManual === '' ? '' : safeNum(monthParams.hNocheManual, 0),
      hFestivoManual: monthParams.hFestivoManual === '' ? '' : safeNum(monthParams.hFestivoManual, 0),
      cobrarExtras: Boolean(monthParams.cobrarExtras),
    };
    const nextConfig = {
      ...config,
      mesesParams: { ...(config.mesesParams || {}), [month]: cleanMonth },
    };
    setConfig(nextConfig);
    updateMonthConfig(validYear, month, cleanMonth, nextConfig);
    showToast(`✓ Mes guardado (${MONTHS_ES[parseInt(month, 10) || 0]} ${validYear})`);
  };

  const saveConfig = () => {
    const validYear = getValidYearStr();
    if (validYear !== year) setYear(validYear);
    const cleanConfig = {
      ...config,
      salario: safeNum(config.salario, 0),
      pagaExtra: safeNum(config.pagaExtra, 0),
      pagaExtraVeranoMes: safeNum(config.pagaExtraVeranoMes, 4),
      pagaExtraNavidadMes: safeNum(config.pagaExtraNavidadMes, 9),
      cobroMesVencido: config.cobroMesVencido !== false,
      noche: safeNum(config.noche, 0),
      garantia: safeNum(config.garantia, 0),
      festivo: safeNum(config.festivo, 0),
      precioExtra: safeNum(config.precioExtra, 0),
      otros: safeNum(config.otros, 0),
      mesesOtros: safeNum(config.mesesOtros, 12) === 11 ? 11 : 12,
      prorrataSS: safeNum(config.prorrataSS, 0),
      deduccion: safeNum(config.deduccion, 0),
      f99: safeNum(config.f99, 0),
      bolsa: safeNum(config.bolsa, 0),
      extraBase: safeNum(config.extraBase, 0),
      adecTotal: safeNum(config.adecTotal, 0),
      sumarExtrasABolsa: Boolean(config.sumarExtrasABolsa),
      isDemoExample: false,
      mesesParams: {
        ...(config.mesesParams || {}),
        [month]: {
          irpf: monthParams.irpf === '' ? 0 : safeNum(monthParams.irpf, 0),
          prima: safeNum(monthParams.prima, 0),
          otrosMes: monthParams.otrosMes === '' ? 0 : safeNum(monthParams.otrosMes, 0),
          ajusteNeto: safeNum(monthParams.ajusteNeto, 0),
          hNocheManual: monthParams.hNocheManual === '' ? '' : safeNum(monthParams.hNocheManual, 0),
          hFestivoManual: monthParams.hFestivoManual === '' ? '' : safeNum(monthParams.hFestivoManual, 0),
          cobrarExtras: Boolean(monthParams.cobrarExtras),
        },
      },
    };
    setConfig(cleanConfig);
    updateConfig(validYear, cleanConfig);
    showToast(`✓ Datos del año ${validYear} guardados`);
  };

  const extractYearDataSnapshot = (targetYear: number): Record<string, number> => {
    const prefix = `${targetYear}-`;
    const snap: Record<string, number> = {};
    Object.entries(state.data).forEach(([k, v]) => {
      if (k.startsWith(prefix)) snap[k] = v;
    });
    return snap;
  };

  const registerUndo = (targetYear: number, label: string, prevYearData: Record<string, number>) => {
    setUndoSnapshot({ year: targetYear, label, prevYearData });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 20000);
  };

  const handleUndoMassAction = async () => {
    if (!undoSnapshot) return;
    const snap = undoSnapshot;
    setUndoSnapshot(null);
    await restoreYearSnapshot(snap.year, snap.prevYearData);
    showToast(`✓ Cambios deshechos en ${snap.year}`);
  };

  const executeBackupDownload = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      data: state.data,
      configAnual: state.config,
      extras: state.extras,
      patron: state.patron,
      start: state.start,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nomina_stellantis_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowBackupWarning(false);
    showToast('✓ Copia de seguridad descargada (documento confidencial)');
  };

  const executeApplyPatron = () => {
    const refMonday = getReferenceMonday(state.start);
    if (!refMonday) {
      showToast('⚠️ Fecha de inicio de ciclo inválida');
      return;
    }
    const validYear = getValidYearStr();
    if (validYear !== year) setYear(validYear);
    const yInt = parseInt(validYear, 10);
    const prevYearData = extractYearDataSnapshot(yInt);
    applyPatron(yInt, refMonday);
    setShowApplyConfirm(false);
    registerUndo(yInt, `Patrón aplicado al año ${validYear}`, prevYearData);
    showToast(`✓ Patrón aplicado al año ${validYear}`);
  };

  const executeResetYear = () => {
    const validYear = getValidYearStr();
    if (deleteYearInput.trim() !== validYear) return;
    const yInt = parseInt(validYear, 10);
    const prevYearData = extractYearDataSnapshot(yInt);
    resetYear(yInt);
    setDeleteYearInput('');
    registerUndo(yInt, `Turnos de ${validYear} borrados`, prevYearData);
    showToast(`✓ Turnos de ${validYear} borrados`);
  };

  const handleFileSelectedForImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        const summary = inspectBackupSummary(imported, file.name, file.lastModified);
        if (!summary) {
          showToast('⚠️ El archivo JSON no corresponde a una copia válida');
          return;
        }
        setPendingImport(summary);
      } catch {
        showToast('⚠️ Error al leer el archivo JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImportBackup = () => {
    if (!pendingImport) return;
    const ok = importData(pendingImport.raw);
    setPendingImport(null);
    if (!ok) {
      showToast('⚠️ No se pudo restaurar la copia');
      return;
    }
    showToast('✓ Copia de seguridad restaurada correctamente');
    setTimeout(() => onClose(), 800);
  };

  const handleClearLocalData = () => {
    clearAllLocalData();
    setConfirmClearLocal(false);
    const zeroConf = { ...DEFAULT_CONFIG };
    setConfig(zeroConf);
    setMonthParams(buildMonthParamsState(zeroConf, month));
    showToast('✓ Datos locales borrados del dispositivo');
  };

  const yNum = parseInt(year, 10) || currentDate.getFullYear();
  const mNum = parseInt(month, 10) || 0;
  const validYearStr = getValidYearStr();
  const existingYearTurnCount = Object.keys(state.data).filter((k) => k.startsWith(`${validYearStr}-`)).length;

  const payroll = calculatePayrollForMonth(yNum, mNum, state.data, state.extras, config, monthParams);

  const annualMonths = Array.from({ length: 12 }, (_, currentM) => {
    const p = currentM === mNum ? monthParams : undefined;
    const res = calculatePayrollForMonth(yNum, currentM, state.data, state.extras, config, p);
    return { monthIdx: currentM, ...res };
  });

  const annualEstimates = annualMonths.reduce(
    (acc, item) => ({
      bruto: R2(acc.bruto + item.totalBruto),
      neto: R2(acc.neto + item.liquido),
    }),
    { bruto: 0, neto: 0 }
  );

  const unpaidExtrasBolsa = calculateUnpaidExtrasForYear(yNum, state.extras, config);
  const bolsaTotalEfectiva = R2(safeNum(config.bolsa, 0) + (config.sumarExtrasABolsa ? unpaidExtrasBolsa : 0));
  const unconfigured = isConfigEmpty(config);

  const fmtM = (n: number) => formatDecimalES(n, 2, 2);
  const fmtN = (n: number) => formatDecimalES(n, 2, 2);

  const toggleCodeHelp = (code: string) => {
    setActiveCodeHelp((prev) => (prev === code ? null : code));
  };

  const renderHelpTrigger = (code: string) => {
    const info = PAYSLIP_CODE_HELP[code];
    if (!info) return null;
    return (
      <button
        type="button"
        onClick={() => toggleCodeHelp(code)}
        aria-label={`Explicación de ${info.label}`}
        title={info.description}
        className="inline-flex items-center justify-center w-5 h-5 ml-1 rounded-full bg-gray-200 hover:bg-blue-100 text-gray-800 text-[10px] font-black align-middle cursor-pointer print:hidden"
      >
        ?
      </button>
    );
  };

  const renderPatternGrid = () => {
    const refMonday = getReferenceMonday(state.start);
    if (!refMonday) return null;

    const cells = [];
    for (let i = 0; i < 42; i++) {
      const cd = new Date(refMonday.getFullYear(), refMonday.getMonth(), refMonday.getDate() + i, 12, 0, 0);
      const isWork = state.patron[i] !== 1;
      cells.push(
        <button
          key={i}
          type="button"
          onClick={() => updatePatron(i, isWork ? 1 : 0)}
          aria-label={`Día ${cd.getDate()} ${cd.toLocaleDateString('es-ES', { month: 'short' })}: ${isWork ? 'Trabajo' : 'Libre'}`}
          className={`flex flex-col items-center justify-center h-10 sm:h-11 min-w-0 px-0.5 cursor-pointer font-bold text-xs sm:text-sm text-white border-0 ${isWork ? 'bg-[#2979ff]' : 'bg-[#1a1a1a] text-gray-200'}`}
        >
          <span className="text-[9px] sm:text-[10px] text-gray-200 leading-none mb-0.5 truncate max-w-full">{cd.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '').toUpperCase()}</span>
          <span className="leading-none">{cd.getDate()}</span>
        </button>
      );
    }

    return (
      <div className="w-full min-w-0 grid grid-cols-7 gap-px bg-gray-800 border border-gray-700 rounded overflow-hidden">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <div key={d} className="bg-black text-gray-200 text-center text-[11px] sm:text-xs py-1 font-bold min-w-0">{d}</div>
        ))}
        {cells}
      </div>
    );
  };

  const nextMonthIdx = (mNum + 1) % 12;
  const payYear = nextMonthIdx === 0 ? yNum + 1 : yNum;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        initialFocus={scrollToPayslip ? payslipRef : undefined}
        className={`bg-[#1e1e1e] text-white border-gray-700 w-[96vw] max-w-[96vw] sm:max-w-4xl max-h-[95vh] overflow-y-auto overflow-x-hidden px-3 sm:px-8 py-4 ${scrollToPayslip ? 'duration-0 animate-none' : ''}`}
      >
        <DialogHeader className="flex flex-row items-center justify-between pb-3 border-b border-gray-800 pr-10">
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-black flex-wrap">
            <span>⚙️ AÑO:</span>
            <button
              type="button"
              onClick={() => setIsEditingYear(true)}
              aria-label={`Año seleccionado ${year}. Pulsar para cambiar de año`}
              className="px-3 py-1 bg-[#2a2a2a] border border-gray-600 rounded-md font-mono text-lg cursor-pointer hover:border-gray-400 transition-colors flex items-center justify-center min-w-[80px] min-h-[44px]"
            >
              {isEditingYear ? (
                <input
                  autoFocus
                  type="number"
                  value={year}
                  onChange={handleYearChange}
                  onBlur={() => {
                    const valid = getValidYearStr();
                    if (valid !== year) {
                      setYear(valid);
                      loadConfigForYear(valid);
                    }
                    setIsEditingYear(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const valid = getValidYearStr();
                      if (valid !== year) {
                        setYear(valid);
                        loadConfigForYear(valid);
                      }
                      setIsEditingYear(false);
                    }
                  }}
                  className="w-20 bg-transparent border-none text-center focus:outline-none focus:ring-0 p-0 m-0"
                />
              ) : (
                year
              )}
            </button>
            <span className="text-[11px] font-mono bg-[#2979ff]/20 text-[#90caf9] border border-[#2979ff]/50 px-2 py-0.5 rounded">
              {APP_VERSION}
            </span>
          </DialogTitle>
        </DialogHeader>

        {toastMsg && (
          <div className="bg-[#00e676]/20 border border-[#00e676] text-[#b9f6ca] text-xs font-bold px-3 py-2 rounded text-center fade-in">
            {toastMsg}
          </div>
        )}

        {undoSnapshot && (
          <div className="bg-amber-950/80 border border-amber-500 text-amber-100 text-xs font-bold px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 fade-in">
            <span>{undoSnapshot.label}</span>
            <Button
              type="button"
              onClick={handleUndoMassAction}
              className="min-h-[38px] bg-amber-400 hover:bg-amber-300 text-black font-black text-xs px-3 flex items-center gap-1.5 shrink-0"
            >
              <Undo2 size={14} />
              <span>Deshacer</span>
            </Button>
          </div>
        )}

        <div className="w-full min-w-0 mt-1 flex flex-col gap-4">
          <div className="grid w-full min-w-0 grid-cols-4 bg-[#222] rounded-md overflow-hidden p-1 shadow-inner gap-1">
            {[
              { id: 'nomina', label: 'Nómina' },
              { id: 'precios', label: 'Precios' },
              { id: 'turnos', label: 'Turnos' },
              { id: 'datos', label: 'Datos' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[44px] min-w-0 px-1 py-2 text-[11px] sm:text-xs font-bold uppercase transition-colors rounded cursor-pointer truncate ${
                  activeTab === t.id
                    ? 'bg-[#121212] text-[#64b5f6] shadow-sm border border-[#2979ff]/40'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'nomina' && (
            <div className={scrollToPayslip ? 'space-y-4' : 'space-y-4 fade-in'}>
              {unconfigured && (
                <div className="bg-amber-950/60 border border-amber-500/70 rounded-lg p-3.5 space-y-2.5 text-xs text-amber-100">
                  <div className="flex items-start gap-2 font-bold text-amber-300 text-sm">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                    <span>Configura tus parámetros antes de consultar la simulación</span>
                  </div>
                  <p className="leading-relaxed text-gray-100">
                    Por privacidad, esta app arranca con todos los importes en <strong>0,00 €</strong>. Introduce tu salario base, IRPF, pluses y bolsa en <strong>Precios</strong> y <strong>Datos</strong>, o carga un ejemplo ficticio para ver cómo funciona el recibo.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      onClick={() => setActiveTab('precios')}
                      className="min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold text-xs"
                    >
                      Configurar Precios y Salario
                    </Button>
                    <Button
                      type="button"
                      onClick={loadDemoExample}
                      variant="secondary"
                      className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-amber-200 border border-amber-500/50 font-bold text-xs"
                    >
                      Cargar ejemplo ficticio
                    </Button>
                  </div>
                </div>
              )}

              {config.isDemoExample && (
                <div className="bg-blue-950/70 border border-[#2979ff] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-blue-100">
                    <span className="inline-block bg-[#2979ff] text-white font-black px-2 py-0.5 rounded mr-2">EJEMPLO FICTICIO</span>
                    Cifras inventadas de demostración. No representan ninguna nómina real.
                  </div>
                  <Button
                    type="button"
                    onClick={resetConfigToZero}
                    variant="secondary"
                    className="min-h-[38px] bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 text-xs font-bold"
                  >
                    Volver a 0
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-gray-200 mb-1 block">MES DE DEVENGO:</Label>
                  <Select value={month} onValueChange={handleMonthChange}>
                    <SelectTrigger className="bg-[#333] border-gray-500 w-full min-h-[44px] text-white">
                      <SelectValue>{MONTHS_ES[mNum]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#2a2a2a] border-gray-600 text-white">
                      {MONTHS_ES.map((m, i) => (
                        <SelectItem key={i} value={i.toString()}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs text-gray-200 mb-1 block">% IRPF DEL MES (vacío = 0 %):</Label>
                  <DecimalField
                    value={monthParams.irpf}
                    onValueChange={(val) => handleMonthParamChange('irpf', val)}
                    maxDecimals={2}
                    placeholder="Ej: 15,00"
                    ariaLabel="Porcentaje de IRPF del mes"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="bg-[#222] p-2.5 rounded border border-gray-700">
                  <Label className="text-xs text-gray-200 mb-1 block">FIJOS MES (K70+KEA+Transp €):</Label>
                  <DecimalField
                    value={monthParams.otrosMes}
                    onValueChange={(val) => handleMonthParamChange('otrosMes', val)}
                    maxDecimals={2}
                    placeholder="0,00"
                    ariaLabel="Importe de fijos del mes en euros"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                  <p className="text-[11px] text-gray-300 mt-1">Valor real aplicado en el cálculo (vacío = 0,00 €).</p>
                </div>
                <div className="bg-[#222] p-2.5 rounded border border-gray-700">
                  <Label className="text-xs text-gray-200 mb-1 block">PRIMA / ATRASOS DEL MES (€):</Label>
                  <DecimalField
                    value={monthParams.prima}
                    onValueChange={(val) => handleMonthParamChange('prima', val)}
                    maxDecimals={2}
                    placeholder="Ej: 250,00"
                    ariaLabel="Prima o atrasos del mes en euros"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
                <div className="bg-[#222] p-2.5 rounded border border-gray-700">
                  <Label className="text-xs text-gray-200 mb-1 block">AJUSTE NETO / COMEDOR (€):</Label>
                  <DecimalField
                    value={monthParams.ajusteNeto}
                    onValueChange={(val) => handleMonthParamChange('ajusteNeto', val)}
                    maxDecimals={2}
                    placeholder="Ej: 0,00 (KG5 - U27)"
                    ariaLabel="Ajuste neto o comedor en euros"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="bg-[#222] p-2.5 rounded border border-gray-700">
                  <Label className="text-xs text-gray-200 mb-1 block">H. NOCHE MANUAL (opcional):</Label>
                  <DecimalField
                    value={monthParams.hNocheManual}
                    onValueChange={(val) => handleMonthParamChange('hNocheManual', val)}
                    maxDecimals={2}
                    placeholder={`Auto calendario: ${fmtN(payroll.cN * 7.75)} h`}
                    ariaLabel="Horas de noche manuales"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
                <div className="bg-[#222] p-2.5 rounded border border-gray-700">
                  <Label className="text-xs text-gray-200 mb-1 block">H. FESTIVO MANUAL (opcional):</Label>
                  <DecimalField
                    value={monthParams.hFestivoManual}
                    onValueChange={(val) => handleMonthParamChange('hFestivoManual', val)}
                    maxDecimals={2}
                    placeholder={`Auto calendario: ${fmtN(payroll.cF * 7.75)} h`}
                    ariaLabel="Horas de festivo manuales"
                    className="bg-[#333] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
              </div>

              <label
                htmlFor="cobrarExtras"
                className="flex items-center gap-3 bg-[#222] border border-gray-700 p-3 rounded cursor-pointer min-h-[44px]"
              >
                <input
                  type="checkbox"
                  id="cobrarExtras"
                  checked={monthParams.cobrarExtras}
                  onChange={(e) => handleMonthParamChange('cobrarExtras', e.target.checked)}
                  className="w-5 h-5 shrink-0"
                />
                <span className="text-sm font-bold text-white">Cobrar Horas Extra este mes (si no, pasan a Bolsa)</span>
              </label>

              <Button onClick={saveMonthOnly} className="w-full min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold">
                GUARDAR CONFIGURACIÓN DEL MES
              </Button>

              <div
                ref={attachPayslipRef}
                id="printable-payslip"
                tabIndex={-1}
                className="bg-white text-black p-3 sm:p-4 rounded font-mono text-[11px] sm:text-[13px] border border-gray-300 mt-4 overflow-x-auto shadow-md scroll-my-4 outline-none"
              >
                <div className="text-center font-bold text-[13px] sm:text-base border-b-2 border-black pb-2 mb-2 uppercase">
                  <div>RECIBO SIMULADO STELLANTIS — {MONTHS_ES[mNum]} {year}</div>
                  {config.isDemoExample && (
                    <div className="text-[11px] font-black text-amber-800 bg-amber-100 border border-amber-400 rounded px-2 py-0.5 inline-block mt-1">
                      MODO EJEMPLO FICTICIO
                    </div>
                  )}
                  <div className="text-[11px] font-normal text-gray-700 mt-1">
                    {config.cobroMesVencido !== false
                      ? `Cobro fin de ${MONTHS_ES[nextMonthIdx]} ${payYear} (mes vencido)`
                      : `Abono fin de ${MONTHS_ES[nextMonthIdx]} ${payYear}`}
                    {` · ${payroll.cN} Noches (${payroll.cF} Festivos) · ${payroll.cV} Vacaciones`}
                  </div>
                </div>

                {activeCodeHelp && PAYSLIP_CODE_HELP[activeCodeHelp] && (
                  <div className="mb-2.5 p-2.5 rounded bg-blue-50 border border-blue-300 text-blue-950 font-sans text-xs print:hidden">
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <strong className="block">{PAYSLIP_CODE_HELP[activeCodeHelp].label}</strong>
                        <span>{PAYSLIP_CODE_HELP[activeCodeHelp].description}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCodeHelp(null)}
                        className="text-blue-900 font-bold px-2 py-0.5 rounded hover:bg-blue-100 cursor-pointer shrink-0"
                        aria-label="Cerrar explicación del código"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}

                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="text-gray-700 border-b border-black text-[10px] sm:text-[11px]">
                      <th className="text-left py-1 pr-2">CONCEPTO</th>
                      <th className="py-1 px-1 text-center min-w-[48px]">UNID.</th>
                      <th className="py-1 px-1 text-center min-w-[66px]">PRECIO</th>
                      <th className="py-1 pl-2 text-right min-w-[86px]">IMPORTE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    <tr>
                      <td className="text-left font-bold py-1.5 pr-2">
                        G60 Salario Base{renderHelpTrigger('G60')}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.diasBase)}</td>
                      <td className="py-1.5 px-1 text-center">{formatDecimalES(payroll.ratioDia, 4, 4)}</td>
                      <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impBase)} €</td>
                    </tr>
                    {payroll.impVacaciones > 0 && (
                      <tr>
                        <td className="text-left font-bold py-1.5 pr-2 text-green-900">
                          G70 Vacaciones{renderHelpTrigger('G70')}
                        </td>
                        <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.diasVac)}</td>
                        <td className="py-1.5 px-1 text-center">{formatDecimalES(payroll.ratioDia, 4, 4)}</td>
                        <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap text-green-900">{fmtM(payroll.impVacaciones)} €</td>
                      </tr>
                    )}
                    {payroll.impPagaExtra > 0 && (
                      <tr>
                        <td className="text-left font-bold py-1.5 pr-2">Paga Extra</td>
                        <td className="py-1.5 px-1 text-center font-mono">1,00</td>
                        <td className="py-1.5 px-1 text-center font-mono">{fmtM(config.pagaExtra)}</td>
                        <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impPagaExtra)} €</td>
                      </tr>
                    )}
                    <tr>
                      <td className="text-left font-bold py-1.5 pr-2">
                        K05 Turno Variable Nocturno{renderHelpTrigger('K05')}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.hNoche)}</td>
                      <td className="py-1.5 px-1 text-center font-mono text-gray-700">{formatDecimalES(config.noche, 2, 6)}</td>
                      <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impNoche)} €</td>
                    </tr>
                    <tr>
                      <td className="text-left font-bold py-1.5 pr-2">
                        K75 Garantía Nocturna{renderHelpTrigger('K75')}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.hGarantia)}</td>
                      <td className="py-1.5 px-1 text-center font-mono text-gray-700">{formatDecimalES(config.garantia, 4, 4)}</td>
                      <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impGarantia)} €</td>
                    </tr>
                    <tr>
                      <td className="text-left font-bold py-1.5 pr-2">
                        KA9 Jornada Ord. Sáb/Dom{renderHelpTrigger('KA9')}
                      </td>
                      <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.hFestivo)}</td>
                      <td className="py-1.5 px-1 text-center font-mono text-gray-700">{formatDecimalES(config.festivo, 4, 4)}</td>
                      <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impFestivo)} €</td>
                    </tr>
                    {payroll.impOtros > 0 && (
                      <tr>
                        <td className="text-left font-bold py-1.5 pr-2">
                          Fijos (K70, KEA, Plus Transp.){renderHelpTrigger('K70_KEA')}
                        </td>
                        <td className="py-1.5 px-1 text-center font-mono">1,00</td>
                        <td className="py-1.5 px-1 text-center">-</td>
                        <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.impOtros)} €</td>
                      </tr>
                    )}
                    {payroll.hExtraMes !== 0 && (
                      <tr>
                        <td className="text-left font-bold py-1.5 pr-2 leading-tight">
                          H. Extra {monthParams.cobrarExtras ? '(Cobro)' : '(Bolsa)'}
                        </td>
                        <td className="py-1.5 px-1 text-center font-mono">{fmtN(payroll.hExtraMes)}</td>
                        <td className="py-1.5 px-1 text-center font-mono text-gray-700">{monthParams.cobrarExtras ? fmtM(config.precioExtra) : '-'}</td>
                        <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{monthParams.cobrarExtras ? `${fmtM(payroll.impExtras)} €` : '(A Bolsa)'}</td>
                      </tr>
                    )}
                    {payroll.valPrima > 0 && (
                      <tr>
                        <td className="text-left font-bold py-1.5 pr-2">Prima / Atrasos</td>
                        <td className="py-1.5 px-1 text-center font-mono">1,00</td>
                        <td className="py-1.5 px-1 text-center">-</td>
                        <td className="py-1.5 pl-2 text-right font-bold whitespace-nowrap">{fmtM(payroll.valPrima)} €</td>
                      </tr>
                    )}
                  </tbody>
                </table>
                <div className="mt-4 border-t-2 border-black pt-2 flex flex-col gap-1">
                  <div className="flex justify-between items-center text-[12px] sm:text-[14px]">
                    <span>(A) TOTAL DEVENGOS</span>
                    <span className="font-bold">{fmtM(payroll.totalBruto)} €</span>
                  </div>
                  <div className="flex justify-between items-center text-red-700 text-[11px] sm:text-[13px]">
                    <span>
                      F75 IRPF ({fmtM(payroll.irpfPct)} %) + F99 ({fmtM(payroll.f99)} €)
                      {renderHelpTrigger('F75')}
                      {renderHelpTrigger('F99')}
                    </span>
                    <span className="font-bold">-{fmtM(payroll.cuotaIRPF + payroll.f99)} €</span>
                  </div>
                  <div className="flex justify-between items-center text-red-700 text-[11px] sm:text-[13px]">
                    <span>
                      Seg. Social (6,50 % s/ Base {fmtM(payroll.baseSS)} €){renderHelpTrigger('SS')}
                    </span>
                    <span className="font-bold">-{fmtM(payroll.cuotaSS)} €</span>
                  </div>
                  <div className="flex justify-between items-center text-red-800 text-[12px] sm:text-[13px] border-t border-gray-300 pt-1">
                    <span>(B) TOTAL COTIZ. + RETENC.</span>
                    <span className="font-bold">-{fmtM(payroll.totalDeduccion)} €</span>
                  </div>
                  {payroll.ajusteNeto !== 0 && (
                    <div className="flex justify-between items-center text-blue-800 text-[11px] sm:text-[13px]">
                      <span>
                        Ajuste Neto / Comedor (KG5 - U27){renderHelpTrigger('KG5_U27')}
                      </span>
                      <span className="font-bold">{payroll.ajusteNeto > 0 ? '+' : ''}{fmtM(payroll.ajusteNeto)} €</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center font-black text-sm sm:text-base mt-2 border-t border-dashed border-black pt-2">
                    <span>LÍQUIDO A PERCIBIR</span>
                    <span>{fmtM(payroll.liquido)} €</span>
                  </div>

                  <div className="mt-2.5 p-2.5 rounded bg-amber-50 border border-amber-400 text-amber-950 font-sans text-[11px] sm:text-xs leading-snug">
                    <strong>Aviso:</strong> Estimación orientativa, no oficial; puede diferir de tu nómina real y no sustituye al recibo emitido por la empresa.
                  </div>
                </div>
              </div>

              {/* Desplegable de supuestos y exclusiones del cálculo */}
              <div className="bg-[#161616] border border-gray-700 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAssumptions((prev) => !prev)}
                  className="w-full min-h-[44px] px-3 py-2.5 flex items-center justify-between text-xs font-bold text-gray-200 hover:bg-[#202020] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle size={15} className="text-[#64b5f6]" />
                    <span>Supuestos principales del cálculo y conceptos no contemplados</span>
                  </span>
                  {showAssumptions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {showAssumptions && (
                  <div className="px-3.5 pb-3.5 pt-1 text-xs text-gray-300 space-y-2 border-t border-gray-800 leading-relaxed">
                    <p>
                      <strong className="text-white">Supuestos aplicados:</strong> base salarial comercial de 30 días, 7,75 h por turno de noche o festivo, 3,75 unidades de garantía nocturna por noche, retención de IRPF plana según el porcentaje introducido y cotización obrera estimada del 6,50 % (4,70 % contingencias comunes + 1,55 % desempleo + 0,10 % formación + 0,15 % MEI) sobre <em>(bruto sin paga extra + prorrata SS)</em>.
                    </p>
                    <p>
                      <strong className="text-white">Pueden no estar contemplados o variar:</strong> bajas por IT/AT, permisos no retribuidos, topes máximos/mínimos de bases de cotización, regularizaciones anuales de IRPF, embargos, anticipos, revisiones de convenio, antigüedad específica o atrasos retroactivos.
                    </p>
                  </div>
                )}
              </div>

              <Button onClick={() => window.print()} className="w-full min-h-[44px] bg-[#00e676] hover:bg-green-500 text-black font-bold mt-2">
                🖨️ EXPORTAR PDF / IMPRIMIR RECIBO
              </Button>

              <div className="bg-black border border-gray-700 rounded p-4 text-center mt-2 shadow-inner">
                <div className="text-xs text-gray-300 font-bold mb-1 tracking-wider uppercase">Proyección Anual Estimada ({year})</div>
                <div className="text-2xl font-black text-[#00e676] mb-1">{fmtM(annualEstimates.bruto)} € Brutos</div>
                <div className="text-sm text-gray-200 font-mono mb-3">{fmtM(annualEstimates.neto)} € Netos</div>
                <button
                  type="button"
                  onClick={() => setShowAnnualBreakdown((prev) => !prev)}
                  className="min-h-[40px] px-3 text-xs font-bold text-[#64b5f6] hover:underline cursor-pointer"
                >
                  {showAnnualBreakdown ? '▲ Ocultar desglose 12 meses' : '▼ Ver desglose mes a mes'}
                </button>

                {showAnnualBreakdown && (
                  <div className="mt-3 overflow-x-auto text-left">
                    <table className="w-full text-[11px] font-mono border-collapse">
                      <thead>
                        <tr className="border-b border-gray-700 text-gray-300">
                          <th className="py-1 text-left">MES</th>
                          <th className="py-1 text-center">N/F</th>
                          <th className="py-1 text-right">BRUTO</th>
                          <th className="py-1 text-right">LÍQUIDO</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                        {annualMonths.map((item) => (
                          <tr
                            key={item.monthIdx}
                            onClick={() => handleMonthChange(item.monthIdx.toString())}
                            className={`cursor-pointer hover:bg-gray-900 ${item.monthIdx === mNum ? 'bg-[#2979ff]/20 text-white font-bold' : 'text-gray-200'}`}
                          >
                            <td className="py-2">{MONTHS_ES[item.monthIdx].slice(0, 3)}{item.impPagaExtra > 0 ? ' ★' : ''}</td>
                            <td className="py-2 text-center">{item.cN}/{item.cF}</td>
                            <td className="py-2 text-right">{fmtM(item.totalBruto)} €</td>
                            <td className="py-2 text-right text-[#69f0ae]">{fmtM(item.liquido)} €</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {appUpdater && (
                <>
                  <hr className="border-gray-700" />

                  <div className="bg-[#181818] border border-gray-700 rounded-lg p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black uppercase tracking-wider text-gray-200 flex items-center gap-1.5">
                        <RefreshCw size={14} className={`text-[#64b5f6] ${appUpdater.status === 'checking' || appUpdater.status === 'updating' ? 'animate-spin' : ''}`} />
                        <span>Actualizaciones de la app</span>
                      </span>
                      <span className="text-[11px] font-mono text-gray-300">
                        {APP_VERSION}
                        {appUpdater.status === 'up-to-date' ? ' · Al día ✓' : ''}
                      </span>
                    </div>

                    {appUpdater.message && (
                      <p
                        className={`text-xs font-semibold leading-relaxed ${
                          appUpdater.status === 'available' || appUpdater.status === 'updating' || appUpdater.status === 'up-to-date'
                            ? 'text-[#69f0ae]'
                            : appUpdater.status === 'error'
                            ? 'text-amber-300'
                            : 'text-gray-300'
                        }`}
                      >
                        {appUpdater.message}
                      </p>
                    )}

                    {appUpdater.status === 'available' || appUpdater.status === 'updating' ? (
                      <Button
                        type="button"
                        disabled={appUpdater.status === 'updating'}
                        onClick={() => void appUpdater.applyUpdate()}
                        className="w-full min-h-[42px] bg-[#00e676] hover:bg-[#00c853] text-black font-black text-xs flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={14} className={appUpdater.status === 'updating' ? 'animate-spin' : ''} />
                        <span>{appUpdater.status === 'updating' ? 'Actualizando aplicación...' : 'Actualizar ahora'}</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={appUpdater.status === 'checking'}
                        onClick={() => void appUpdater.checkForUpdate({ silent: false, autoReload: true })}
                        className="w-full min-h-[42px] bg-[#1e293b] hover:bg-[#334155] border border-[#38bdf8]/40 text-[#38bdf8] font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={14} className={appUpdater.status === 'checking' ? 'animate-spin' : ''} />
                        <span>{appUpdater.status === 'checking' ? 'Comprobando...' : 'Buscar actualización'}</span>
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'precios' && (
            <div className="space-y-3 overflow-y-auto fade-in">
              <div className="bg-[#141414] border border-gray-700 rounded-lg p-3 text-xs text-gray-200 leading-relaxed">
                Introduce tus valores reales según tu última nómina. Puedes escribir decimales con <strong>coma (,)</strong> o <strong>punto (.)</strong>; la aplicación los normaliza en formato español.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Salario Mensual (Base G60):</Label>
                  <DecimalField value={config.salario} onValueChange={(v) => handleConfigChange('salario', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Salario base mensual íntegro que figura en tu nómina (€).</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Importe Paga Extra:</Label>
                  <DecimalField value={config.pagaExtra} onValueChange={(v) => handleConfigChange('pagaExtra', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Importe bruto aplicado en los meses de paga extra configurados abajo.</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Mes Paga Extra Verano:</Label>
                  <Select value={String(config.pagaExtraVeranoMes ?? 4)} onValueChange={(v) => handleConfigChange('pagaExtraVeranoMes', parseInt(v, 10))}>
                    <SelectTrigger className="bg-[#2a2a2a] border-gray-500 w-full min-h-[44px] text-white">
                      <SelectValue>{MONTHS_ES[safeNum(config.pagaExtraVeranoMes, 4)]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#2a2a2a] border-gray-600 text-white">
                      {MONTHS_ES.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-gray-300 mt-1">Por defecto Mayo (abonada a finales de junio según nómina Stellantis).</p>
                </div>

                <label className="p-2.5 border border-gray-700 bg-[#222] rounded-md flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.cobroMesVencido !== false}
                    onChange={(e) => handleConfigChange('cobroMesVencido', e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#2979ff] shrink-0"
                  />
                  <span className="text-xs text-gray-200 leading-relaxed">
                    <strong className="text-[#64b5f6] block">Cobro a mes vencido (1 mes después)</strong>
                    Al pulsar <em>Recibo</em> desde un mes del calendario, muestra directamente la nómina del mes anterior (la que se cobra a finales de este mes).
                  </span>
                </label>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Mes Paga Extra Navidad:</Label>
                  <Select value={String(config.pagaExtraNavidadMes ?? 9)} onValueChange={(v) => handleConfigChange('pagaExtraNavidadMes', parseInt(v, 10))}>
                    <SelectTrigger className="bg-[#2a2a2a] border-gray-500 w-full min-h-[44px] text-white">
                      <SelectValue>{MONTHS_ES[safeNum(config.pagaExtraNavidadMes, 9)]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-[#2a2a2a] border-gray-600 text-white">
                      {MONTHS_ES.map((m, i) => <SelectItem key={i} value={i.toString()}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-gray-300 mt-1">Por defecto Octubre (habitualmente abonada a finales de noviembre).</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Hora Noche (K05, €/h):</Label>
                  <DecimalField value={config.noche} onValueChange={(v) => handleConfigChange('noche', v)} maxDecimals={6} placeholder="0,000000" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Precio por hora de nocturnidad (se multiplica por 7,75 h por noche).</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Garantía Nocturna (K75, €/u):</Label>
                  <DecimalField value={config.garantia} onValueChange={(v) => handleConfigChange('garantia', v)} maxDecimals={4} placeholder="0,0000" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Precio unitario del plus de garantía nocturna (3,75 unidades por noche).</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Hora Festivo (KA9, €/h):</Label>
                  <DecimalField value={config.festivo} onValueChange={(v) => handleConfigChange('festivo', v)} maxDecimals={4} placeholder="0,0000" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Plus por cada hora trabajada en sábado, domingo o festivo.</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Hora Extra (€/h):</Label>
                  <DecimalField value={config.precioExtra} onValueChange={(v) => handleConfigChange('precioExtra', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Precio por hora al cobrar horas extra en lugar de pasarlas a bolsa.</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Fijos Habituales (K70 + KEA + Transp):</Label>
                  <div className="flex gap-2">
                    <DecimalField value={config.otros} onValueChange={(v) => handleConfigChange('otros', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] flex-1 text-white" />
                    <Select value={String(safeNum(config.mesesOtros, 12) === 11 ? 11 : 12)} onValueChange={(v) => handleConfigChange('mesesOtros', parseInt(v, 10))}>
                      <SelectTrigger className="bg-[#2a2a2a] border-gray-500 w-[124px] min-h-[44px] text-xs text-white">
                        <SelectValue>{safeNum(config.mesesOtros, 12) === 11 ? '11m (sin Ago)' : '12 meses'}</SelectValue>
                      </SelectTrigger>
                      <SelectContent className="bg-[#2a2a2a] border-gray-600 text-white">
                        <SelectItem value="12">12 meses</SelectItem>
                        <SelectItem value="11">11m (sin Ago)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-[11px] text-gray-300 mt-1">Suma mensual de pluses fijos (€). Permite omitir agosto si aplica.</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-[#64b5f6] mb-1 block">Prorrata + Extras Base SS (€):</Label>
                  <DecimalField value={config.prorrataSS} onValueChange={(v) => handleConfigChange('prorrataSS', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Importe mensual prorrateado sumado a la base de Seguridad Social.</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-red-400 mb-1 block">% IRPF Base Anual:</Label>
                  <DecimalField value={config.deduccion} onValueChange={(v) => handleConfigChange('deduccion', v)} maxDecimals={2} placeholder="Ej: 15,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Porcentaje de retención de IRPF por defecto (SS del 6,50 % aparte).</p>
                </div>

                <div className="p-2.5 border border-gray-700 bg-[#222] rounded-md">
                  <Label className="text-xs font-bold text-red-400 mb-1 block">Retención Especie F99 (€):</Label>
                  <DecimalField value={config.f99} onValueChange={(v) => handleConfigChange('f99', v)} maxDecimals={2} placeholder="0,00" className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
                  <p className="text-[11px] text-gray-300 mt-1">Importe fijo mensual del concepto F99 si aparece en tu recibo.</p>
                </div>
              </div>
              <Button onClick={saveConfig} className="w-full min-h-[44px] bg-[#2979ff] hover:bg-blue-600 mt-4 text-white font-bold tracking-wider">
                GUARDAR DATOS DEL AÑO
              </Button>
            </div>
          )}

          {activeTab === 'turnos' && (
            <div className="space-y-4 fade-in">
              <div>
                <Label className="text-xs text-gray-200 mb-1 block">Fecha Inicio Ciclo (referencia lunes del patrón de 6 semanas):</Label>
                <Input type="date" value={state.start} onChange={(e) => updateStart(e.target.value)} className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white" />
              </div>

              <div className="border border-gray-700 p-2.5 rounded-lg bg-[#111]">
                <div className="flex justify-center gap-4 mb-2 text-xs font-bold bg-[#222] p-2 rounded">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-[#2979ff]"></div>TRABAJO</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-[#1a1a1a] border border-gray-500"></div>LIBRE</div>
                </div>
                {renderPatternGrid()}
              </div>

              {/* Acción principal: Aplicar patrón al año con confirmación + copia previa */}
              {!showApplyConfirm ? (
                <Button
                  type="button"
                  onClick={() => setShowApplyConfirm(true)}
                  className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-[#2979ff] hover:bg-blue-600 text-white font-bold"
                >
                  APLICAR PATRÓN AL AÑO {validYearStr}
                </Button>
              ) : (
                <div className="bg-blue-950/50 border border-[#2979ff] rounded-lg p-3.5 space-y-2.5 text-xs">
                  <p className="font-bold text-white text-sm">
                    ¿Aplicar este patrón a todo el año {validYearStr}?
                  </p>
                  <p className="text-gray-200 leading-relaxed">
                    Esto sustituirá los <strong>{existingYearTurnCount} días</strong> marcados actualmente en {validYearStr} (las horas extra se conservan). Podrás pulsar <strong>Deshacer</strong> justo después o descargar primero una copia rápida.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      type="button"
                      onClick={executeBackupDownload}
                      variant="secondary"
                      className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-gray-100 border border-gray-600 font-bold text-xs flex items-center gap-1.5"
                    >
                      <Download size={14} />
                      <span>Copia rápida previa</span>
                    </Button>
                    <Button
                      type="button"
                      onClick={executeApplyPatron}
                      className="min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold text-xs flex-1"
                    >
                      Confirmar y aplicar patrón
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setShowApplyConfirm(false)}
                      variant="secondary"
                      className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs"
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}

              {/* Zona de peligro separada visualmente para Borrar año completo */}
              <div className="mt-6 pt-4 border-t border-gray-700">
                <div className="bg-red-950/35 border border-red-600/70 rounded-lg p-3.5 space-y-3">
                  <div className="flex items-center gap-2 text-red-300 font-black text-xs uppercase tracking-wider">
                    <AlertTriangle size={16} />
                    <span>Zona de peligro — Borrar año completo</span>
                  </div>
                  <p className="text-xs text-gray-200 leading-relaxed">
                    Esta acción eliminará todos los turnos del año <strong>{validYearStr}</strong> ({existingYearTurnCount} días marcados actualmente). Te recomendamos descargar primero una copia de seguridad.
                  </p>
                  <Button
                    type="button"
                    onClick={executeBackupDownload}
                    variant="secondary"
                    className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-gray-800 hover:bg-gray-700 text-gray-100 border border-gray-600 font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <Download size={14} className="shrink-0" />
                    <span>Descargar copia rápida antes de borrar</span>
                  </Button>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-delete-year" className="text-xs text-red-200 font-bold block">
                      Escribe el año <span className="font-mono text-white">{validYearStr}</span> para habilitar el borrado:
                    </Label>
                    <Input
                      id="confirm-delete-year"
                      type="text"
                      inputMode="numeric"
                      value={deleteYearInput}
                      onChange={(e) => setDeleteYearInput(e.target.value)}
                      placeholder={`Escribe ${validYearStr}`}
                      className="bg-[#1a1a1a] border-red-500/60 min-h-[44px] text-white"
                    />
                  </div>
                  <Button
                    type="button"
                    disabled={deleteYearInput.trim() !== validYearStr}
                    onClick={executeResetYear}
                    className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white font-bold flex items-center justify-center gap-2"
                  >
                    <Trash2 size={15} className="shrink-0" />
                    <span>BORRAR TODOS LOS TURNOS DE {validYearStr}</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'datos' && (
            <div className="space-y-4 fade-in">
              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-[#ffd740] font-bold mb-1 block">BOLSA DE HORAS (Base oficial del año):</Label>
                  <DecimalField
                    value={config.bolsa}
                    onValueChange={(v) => handleConfigChange('bolsa', v)}
                    maxDecimals={2}
                    placeholder="0,0"
                    className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white"
                  />
                  <label
                    htmlFor="sumarExtrasABolsa"
                    className="flex items-center gap-2.5 mt-2 bg-[#222] border border-gray-700 p-2.5 rounded cursor-pointer min-h-[44px]"
                  >
                    <input
                      type="checkbox"
                      id="sumarExtrasABolsa"
                      checked={Boolean(config.sumarExtrasABolsa)}
                      onChange={(e) => handleConfigChange('sumarExtrasABolsa', e.target.checked)}
                      className="w-5 h-5 shrink-0"
                    />
                    <span className="text-xs text-gray-100">
                      Sumar extras no cobradas ({formatDecimalES(unpaidExtrasBolsa, 1, 1)} h) → Total Bolsa:{' '}
                      <span className="text-[#ffd740] font-bold">{formatDecimalES(bolsaTotalEfectiva, 1, 1)} h</span>
                    </span>
                  </label>
                </div>
                <div>
                  <Label className="text-xs text-[#ffab40] font-bold mb-1 block">HORAS EXTRA (Base arrastrada):</Label>
                  <DecimalField
                    value={config.extraBase}
                    onValueChange={(v) => handleConfigChange('extraBase', v)}
                    maxDecimals={2}
                    placeholder="0,0"
                    className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
                <div>
                  <Label className="text-xs text-[#40c4ff] font-bold mb-1 block">SALDO ADEC TOTAL (Días por año):</Label>
                  <DecimalField
                    value={config.adecTotal}
                    onValueChange={(v) => handleConfigChange('adecTotal', v)}
                    maxDecimals={0}
                    placeholder="0"
                    className="bg-[#2a2a2a] border-gray-500 min-h-[44px] text-white"
                  />
                </div>
                <Button onClick={saveConfig} className="w-full min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold">
                  GUARDAR DATOS DEL AÑO
                </Button>
              </div>

              <hr className="border-gray-700" />

              {/* Copias de seguridad con advertencia confidencial y vista previa antes de sobrescribir */}
              <div className="space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-gray-200">Copia de seguridad (.JSON)</h3>

                {!showBackupWarning ? (
                  <Button
                    type="button"
                    onClick={() => setShowBackupWarning(true)}
                    className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-gray-700 hover:bg-gray-600 text-white font-bold flex items-center justify-center gap-2 text-xs sm:text-sm"
                  >
                    <Download size={16} className="shrink-0" />
                    <span>DESCARGAR COPIA DE SEGURIDAD (.JSON)</span>
                  </Button>
                ) : (
                  <div className="bg-amber-950/60 border border-amber-500/70 rounded-lg p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <AlertTriangle size={16} />
                      <span>Archivo salarial confidencial</span>
                    </div>
                    <p className="text-gray-100 leading-relaxed">
                      Esta copia incluye datos sensibles (salario, IRPF, turnos, vacaciones, horas extra y bolsa). Guárdala en un lugar privado y trátala como un documento salarial confidencial; no la compartas públicamente.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={executeBackupDownload}
                        className="min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold text-xs flex-1"
                      >
                        Entendido, descargar copia
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setShowBackupWarning(false)}
                        variant="secondary"
                        className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                <div className="relative">
                  <Input
                    type="file"
                    accept=".json"
                    aria-label="Seleccionar archivo JSON de copia de seguridad para restaurar"
                    onChange={handleFileSelectedForImport}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Button
                    type="button"
                    className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-gray-800 border border-gray-500 hover:bg-gray-700 pointer-events-none text-white font-bold flex items-center justify-center gap-2 text-xs sm:text-sm"
                  >
                    <Upload size={16} className="shrink-0" />
                    <span>RESTAURAR COPIA (.JSON)...</span>
                  </Button>
                </div>

                {pendingImport && (
                  <div className="bg-amber-950/70 border border-amber-500 rounded-lg p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center gap-2 font-black text-amber-300 text-sm">
                      <AlertTriangle size={16} />
                      <span>Confirmar restauración de copia</span>
                    </div>
                    <div className="bg-[#121212] border border-gray-700 rounded p-2.5 space-y-1 text-gray-200">
                      <div><strong>Archivo:</strong> {pendingImport.fileName}</div>
                      {pendingImport.exportedAt && <div><strong>Fecha de la copia:</strong> {pendingImport.exportedAt}</div>}
                      <div><strong>Turnos incluidos:</strong> {pendingImport.turnCount} días{pendingImport.dateRange ? ` (${pendingImport.dateRange})` : ''}</div>
                      <div><strong>Horas extra:</strong> {pendingImport.extrasCount} días</div>
                      <div><strong>Años configurados:</strong> {pendingImport.configYears.length > 0 ? pendingImport.configYears.join(', ') : 'Ninguno'}</div>
                      <div><strong>Patrón de 42 días:</strong> {pendingImport.hasPatron ? 'Sí' : 'No'}</div>
                    </div>
                    <p className="text-amber-100 leading-relaxed">
                      <strong>Atención:</strong> restaurar esta copia <strong>sobrescribirá los datos actuales</strong> de este dispositivo{user ? ' y los sincronizados en tu cuenta en la nube' : ''}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={confirmImportBackup}
                        className="min-h-[44px] bg-[#00e676] hover:bg-green-500 text-black font-black text-xs flex-1"
                      >
                        Confirmar y sobrescribir
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setPendingImport(null)}
                        variant="secondary"
                        className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 font-bold text-xs"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <hr className="border-gray-700" />

              {/* Bloque de Privacidad y borrado de datos locales */}
              <div className="bg-[#141414] border border-gray-700 rounded-lg p-3.5 space-y-2.5 text-xs text-gray-200 leading-relaxed">
                <div className="flex items-center gap-2 font-black text-white text-sm">
                  <Shield size={17} className="text-[#00e676]" />
                  <span>Privacidad y control de datos</span>
                </div>
                <ul className="space-y-1.5 list-disc list-inside text-gray-300">
                  <li>
                    <strong className="text-white">Solo en este dispositivo (local):</strong> sin iniciar sesión, toda tu configuración, turnos, vacaciones y horas extra se guardan únicamente en el almacenamiento local de tu navegador.
                  </li>
                  <li>
                    <strong className="text-white">En la nube (solo si activas sincronización):</strong> al iniciar sesión con Google en el botón <em>Sync / Cuenta</em>, tus datos se sincronizan en tu espacio privado de Firebase Firestore.
                  </li>
                  <li>
                    <strong className="text-white">Copia de seguridad (.JSON):</strong> contiene información salarial y laboral sensible (salario, IRPF, turnos, vacaciones y bolsa). No la subas a carpetas ni repositorios públicos.
                  </li>
                  <li>
                    <strong className="text-white">Revocar acceso:</strong> puedes cerrar sesión desde <em>Sync / Cuenta</em> o revocar el permiso de la app en tu cuenta de Google (<span className="font-mono text-gray-200 break-all">myaccount.google.com/permissions</span>).
                  </li>
                </ul>

                {!confirmClearLocal ? (
                  <Button
                    type="button"
                    onClick={() => setConfirmClearLocal(true)}
                    variant="secondary"
                    className="w-full min-h-[44px] whitespace-normal text-center leading-tight bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-600/60 font-bold text-xs flex items-center justify-center gap-2 mt-2"
                  >
                    <Trash2 size={14} className="shrink-0" />
                    <span>Borrar datos locales de este dispositivo</span>
                  </Button>
                ) : (
                  <div className="bg-red-950/70 border border-red-500 rounded p-3 space-y-2 mt-2">
                    <p className="text-red-100 font-bold">
                      ¿Seguro que quieres borrar todos los turnos, horas extra y precios guardados localmente en este navegador?
                    </p>
                    <p className="text-gray-200">
                      Si tienes cuenta sincronizada en la nube, cierra sesión primero si no quieres volver a cargarlos.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handleClearLocalData}
                        className="min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex-1"
                      >
                        Sí, borrar datos locales
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setConfirmClearLocal(false)}
                        variant="secondary"
                        className="min-h-[44px] bg-gray-800 hover:bg-gray-700 text-white font-bold text-xs"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {appUpdater && (
                <>
                  <hr className="border-gray-700" />

                  <div className="bg-[#181818] border border-gray-700 rounded-lg p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black uppercase tracking-wider text-gray-200 flex items-center gap-1.5">
                        <RefreshCw size={14} className={`text-[#64b5f6] ${appUpdater.status === 'checking' || appUpdater.status === 'updating' ? 'animate-spin' : ''}`} />
                        <span>Actualizaciones de la app</span>
                      </span>
                      <span className="text-[11px] font-mono text-gray-300">
                        {APP_VERSION}
                        {appUpdater.status === 'up-to-date' ? ' · Al día ✓' : ''}
                      </span>
                    </div>

                    {appUpdater.message && (
                      <p
                        className={`text-xs font-semibold leading-relaxed ${
                          appUpdater.status === 'available' || appUpdater.status === 'updating' || appUpdater.status === 'up-to-date'
                            ? 'text-[#69f0ae]'
                            : appUpdater.status === 'error'
                            ? 'text-amber-300'
                            : 'text-gray-300'
                        }`}
                      >
                        {appUpdater.message}
                      </p>
                    )}

                    {appUpdater.status === 'available' || appUpdater.status === 'updating' ? (
                      <Button
                        type="button"
                        disabled={appUpdater.status === 'updating'}
                        onClick={() => void appUpdater.applyUpdate()}
                        className="w-full min-h-[42px] bg-[#00e676] hover:bg-[#00c853] text-black font-black text-xs flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={14} className={appUpdater.status === 'updating' ? 'animate-spin' : ''} />
                        <span>{appUpdater.status === 'updating' ? 'Actualizando aplicación...' : 'Actualizar ahora'}</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        disabled={appUpdater.status === 'checking'}
                        onClick={() => void appUpdater.checkForUpdate({ silent: false, autoReload: true })}
                        className="w-full min-h-[42px] bg-[#1e293b] hover:bg-[#334155] border border-[#38bdf8]/40 text-[#38bdf8] font-bold text-xs flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={14} className={appUpdater.status === 'checking' ? 'animate-spin' : ''} />
                        <span>{appUpdater.status === 'checking' ? 'Comprobando...' : 'Buscar actualización'}</span>
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
