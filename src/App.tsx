import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppProvider, useAppContext } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Calendar } from './components/Calendar';
import { MiniStats } from './components/MiniStats';
import { SummaryPanel } from './components/SummaryPanel';

const ConfigModal = lazy(() => import('./components/ConfigModal').then((m) => ({ default: m.ConfigModal })));
const ExtraHoursModal = lazy(() => import('./components/ExtraHoursModal').then((m) => ({ default: m.ExtraHoursModal })));
const AccountModal = lazy(() => import('./components/AccountModal').then((m) => ({ default: m.AccountModal })));
const HelpGlossaryModal = lazy(() => import('./components/HelpGlossaryModal').then((m) => ({ default: m.HelpGlossaryModal })));
import {
  Lock,
  Unlock,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Clock,
  User as UserIcon,
  Cloud,
  CloudOff,
  Maximize2,
  Minimize2,
  HelpCircle,
  Paintbrush,
  RefreshCw,
  X,
} from 'lucide-react';
import { SHIFT_TYPES, STORAGE_KEYS, getYearConfig, isConfigEmpty } from './lib/constants';
import { useAppUpdater } from './lib/appUpdater';

// Colores vivos y de alto contraste para que cada turno destaque claramente en la barra desplegable
const BRUSH_ITEMS = [
  {
    type: SHIFT_TYPES.DIA,
    label: 'DÍA',
    fullLabel: 'Día',
    dotClass: 'bg-white border border-gray-400',
    vividClass: 'bg-white text-black border-gray-300',
  },
  {
    type: SHIFT_TYPES.NOCHE,
    label: 'NOCHE',
    fullLabel: 'Noche',
    dotClass: 'bg-[#2979ff]',
    vividClass: 'bg-[#2979ff] text-white border-[#82b1ff]',
  },
  {
    type: SHIFT_TYPES.FESTIVO,
    label: 'FEST',
    fullLabel: 'Festivo',
    dotClass: 'bg-[#ff1744]',
    vividClass: 'bg-[#ff1744] text-white border-[#ff8a80]',
  },
  {
    type: SHIFT_TYPES.VACACIONES,
    label: 'VAC',
    fullLabel: 'Vacaciones',
    dotClass: 'bg-[#00e676]',
    vividClass: 'bg-[#00e676] text-black border-[#b9f6ca]',
  },
  {
    type: SHIFT_TYPES.CONVENIO,
    label: 'CONV',
    fullLabel: 'Convenio',
    dotClass: 'bg-[#ffea00]',
    vividClass: 'bg-[#ffea00] text-black border-[#ffff8d]',
  },
  {
    type: SHIFT_TYPES.ADECUACION,
    label: 'ADEC',
    fullLabel: 'Adecuación',
    dotClass: 'bg-[#00b0ff]',
    vividClass: 'bg-[#00b0ff] text-black border-[#80d8ff]',
  },
  {
    type: SHIFT_TYPES.LIBRE,
    label: 'LIBRE',
    fullLabel: 'Libre',
    dotClass: 'bg-[#9e9e9e]',
    vividClass: 'bg-[#363636] text-white border-[#a3a3a3]',
  },
];

const AppContent = () => {
  const { state, syncStatus, syncNotice, clearSyncNotice, pendingCloudRestore, updateData } = useAppContext();
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [direction, setDirection] = useState(0);
  const [editMode, setEditMode] = useState(0); // 0: Bloqueado, 1: Turnos, 2: Extras
  const [activeBrush, setActiveBrush] = useState<number | null>(null);
  const [isBrushOpen, setIsBrushOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [initialConfigTab, setInitialConfigTab] = useState('nomina');
  const [focusPayslipOnOpen, setFocusPayslipOnOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isExtraModalOpen, setIsExtraModalOpen] = useState(false);
  const [selectedDateStr, setSelectedDateStr] = useState('');
  const [selectedDisplayDate, setSelectedDisplayDate] = useState('');
  const [isLandscapeMobile, setIsLandscapeMobile] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lockedHint, setLockedHint] = useState(false);
  const lockedHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoFullscreenDoneRef = useRef(false);

  const updater = useAppUpdater({
    pauseAutoReload: isConfigOpen || isExtraModalOpen || isAccountOpen,
  });

  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ONBOARDING_DISMISSED) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (pendingCloudRestore) {
      setIsAccountOpen(true);
    }
  }, [pendingCloudRestore]);

  useEffect(() => {
    return () => {
      if (lockedHintTimerRef.current) clearTimeout(lockedHintTimerRef.current);
    };
  }, []);

  const dismissOnboarding = () => {
    setOnboardingDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEYS.ONBOARDING_DISMISSED, '1');
    } catch {}
  };

  const handlePrevMonth = useCallback(() => {
    setDirection(-1);
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }, []);

  const handleNextMonth = useCallback(() => {
    setDirection(1);
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isConfigOpen || isExtraModalOpen || isAccountOpen || isHelpOpen) return;
      if (e.key === 'ArrowLeft') handlePrevMonth();
      else if (e.key === 'ArrowRight') handleNextMonth();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isConfigOpen, isExtraModalOpen, isAccountOpen, isHelpOpen, handlePrevMonth, handleNextMonth]);

  useEffect(() => {
    const checkViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const landscape = w > h && h <= 580;
      setIsLandscapeMobile(landscape);
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    document.addEventListener('fullscreenchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
      document.removeEventListener('fullscreenchange', checkViewport);
    };
  }, []);

  // Abrir a pantalla completa por defecto (en PWA directo y en navegador al primer toque si el navegador exige gesto)
  useEffect(() => {
    const isStandaloneOrFullscreen =
      window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      Boolean((window.navigator as any).standalone);

    if (isStandaloneOrFullscreen || document.fullscreenElement) {
      autoFullscreenDoneRef.current = true;
      return;
    }

    const requestFs = () => {
      if (autoFullscreenDoneRef.current || document.fullscreenElement) return;
      autoFullscreenDoneRef.current = true;
      document.documentElement.requestFullscreen?.().catch(() => {});
    };

    // Intento inmediato al cargar
    document.documentElement.requestFullscreen?.().then(() => {
      autoFullscreenDoneRef.current = true;
    }).catch(() => {
      // Si el navegador exige gesto del usuario, entrar al primer toque
      window.addEventListener('pointerdown', requestFs, { once: true, capture: true });
    });

    return () => {
      window.removeEventListener('pointerdown', requestFs, { capture: true });
    };
  }, []);

  const toggleFullscreen = () => {
    autoFullscreenDoneRef.current = true;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    const t = e.targetTouches[0];
    setTouchStart({ x: t.clientX, y: t.clientY });
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const t = e.targetTouches[0];
    setTouchEnd({ x: t.clientX, y: t.clientY });
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const dx = touchStart.x - touchEnd.x;
    const dy = touchStart.y - touchEnd.y;
    const swipeThreshold = 55;
    if (Math.abs(dx) > Math.abs(dy) * 1.3 && Math.abs(dx) > swipeThreshold) {
      if (dx > 0) handleNextMonth();
      else handlePrevMonth();
    }
  };

  const handleToday = () => {
    const now = new Date();
    const curKey = currentDate.getFullYear() * 12 + currentDate.getMonth();
    const nowKey = now.getFullYear() * 12 + now.getMonth();
    if (curKey === nowKey) return;
    setDirection(nowKey > curKey ? 1 : -1);
    setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1));
  };

  const toggleLock = () => {
    setLockedHint(false);
    setEditMode((prev) => {
      const next = (prev + 1) % 3;
      if (next === 1) {
        setIsBrushOpen(true);
      } else {
        setActiveBrush(null);
        if (next === 0) setIsBrushOpen(false);
      }
      return next;
    });
  };

  const deactivateBrush = () => {
    setActiveBrush(null);
    setEditMode(0);
    setIsBrushOpen(false);
  };

  const handleDayClick = (dateStr: string, day: number, month: number, year: number) => {
    if (editMode === 0) {
      setLockedHint(true);
      if (lockedHintTimerRef.current) clearTimeout(lockedHintTimerRef.current);
      lockedHintTimerRef.current = setTimeout(() => setLockedHint(false), 3800);
      return;
    }
    if (editMode === 1) {
      const currentType = state.data[dateStr] || 0;
      if (activeBrush !== null) {
        const nextType = currentType === activeBrush ? 0 : activeBrush;
        updateData(dateStr, nextType);
      } else {
        updateData(dateStr, (currentType + 1) % 7);
      }
    } else if (editMode === 2) {
      setSelectedDateStr(dateStr);
      setSelectedDisplayDate(`${day} / ${month + 1} / ${year}`);
      setIsExtraModalOpen(true);
    }
  };

  const handleOpenConfigTab = (tab: string, focusPayslip = false) => {
    setInitialConfigTab(tab);
    setFocusPayslipOnOpen(focusPayslip);
    setIsConfigOpen(true);
  };

  const getCloudAria = () => {
    if (!user) return 'Sincronizar o gestionar cuenta con Google';
    if (syncStatus === 'offline') return `Cuenta ${user.email}, sin conexión (guardado en local)`;
    if (syncStatus === 'syncing') return `Cuenta ${user.email}, sincronizando`;
    return `Cuenta conectada ${user.email}. Pulsar para gestionar o cerrar sesión`;
  };

  const activeBrushItem = editMode === 1 && activeBrush !== null
    ? BRUSH_ITEMS.find((i) => i.type === activeBrush) || null
    : null;

  const yearConf = getYearConfig(state.config, currentDate.getFullYear());
  const isNewUnconfigured =
    !onboardingDismissed &&
    isConfigEmpty(yearConf) &&
    Object.keys(state.data).length === 0;

  return (
    <div className="flex justify-center bg-[#050505] text-white overflow-hidden select-none font-sans w-screen h-dvh max-h-dvh">
      <div className="flex flex-col bg-[#050505] h-full max-h-full w-full max-w-none border-0 overflow-hidden">
        {/* Header compacto para dar máxima altura al calendario */}
        {isLandscapeMobile ? (
          <div className="flex justify-between items-center gap-1.5 px-2 py-1 bg-[#111] border-b border-gray-800 shrink-0 min-h-[38px]">
            <div className="flex items-center gap-1 bg-[#1a1a1a] border border-gray-700 rounded p-0.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                title="Mes anterior"
                aria-label="Mes anterior"
                className="min-w-[32px] min-h-[32px] flex items-center justify-center bg-[#2a2a2a] hover:bg-gray-700 rounded text-white cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={handleToday}
                title="Toca para ir al mes actual"
                className="px-2 text-white uppercase font-black text-xs tracking-tight truncate cursor-pointer hover:text-[#64b5f6]"
              >
                {currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ')}
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                title="Mes siguiente"
                aria-label="Mes siguiente"
                className="min-w-[32px] min-h-[32px] flex items-center justify-center bg-[#2a2a2a] hover:bg-gray-700 rounded text-white cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLock}
                title={editMode === 0 ? 'Calendario bloqueado (pulsa para editar turnos)' : editMode === 1 ? 'Editando turnos' : 'Editando horas extra'}
                aria-label={editMode === 0 ? 'Calendario bloqueado, pulsar para editar turnos' : editMode === 1 ? 'Modo edición de turnos' : 'Modo horas extra'}
                className={`min-h-[32px] px-2 flex items-center gap-1 border border-gray-600 rounded text-[11px] font-bold cursor-pointer ${
                  editMode === 0 ? 'bg-red-600 text-white' : editMode === 1 ? 'bg-green-500 text-black' : 'bg-orange-500 text-black'
                }`}
              >
                {editMode === 0 ? <Lock size={13} /> : editMode === 1 ? <Unlock size={13} /> : <Clock size={13} />}
                <span>{editMode === 0 ? 'Bloq.' : editMode === 1 ? 'Turnos' : 'Extras'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenConfigTab('nomina')}
                title="Configuración y Simulación de Nómina"
                aria-label="Abrir configuración y simulación de nómina"
                className="min-h-[32px] px-2 flex items-center gap-1 bg-[#2a2a2a] border border-gray-600 rounded text-[11px] font-bold text-white cursor-pointer"
              >
                <Settings size={13} />
                <span>Ajustes</span>
              </button>
            </div>
          </div>
        ) : (
          <header className="flex flex-col bg-[#111] border-b border-gray-800 shrink-0">
            {/* Fila 1 compacta: Mes + Ayuda */}
            <div className="flex items-center gap-1 px-1.5 pt-1 pb-1">
              <div className="flex items-center gap-0.5 flex-1 min-w-0 bg-[#1a1a1a] border border-gray-700 rounded-md p-0.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  title="Mes anterior"
                  aria-label="Mes anterior"
                  className="min-w-[36px] min-h-[34px] shrink-0 flex items-center justify-center bg-[#2a2a2a] hover:bg-gray-700 rounded text-white active:scale-95 transition-transform cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  type="button"
                  onClick={handleToday}
                  title="Toca para volver al mes actual"
                  aria-label={`Mes mostrado: ${currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}. Pulsar para ir al mes actual`}
                  className="flex-1 min-w-0 min-h-[38px] text-center m-0 px-1 text-white uppercase font-black text-lg sm:text-xl leading-none tracking-tight truncate cursor-pointer hover:text-[#64b5f6] transition-colors bg-transparent border-0"
                >
                  {currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(' de ', ' ')}
                </button>

                <button
                  type="button"
                  onClick={handleNextMonth}
                  title="Mes siguiente"
                  aria-label="Mes siguiente"
                  className="min-w-[36px] min-h-[34px] shrink-0 flex items-center justify-center bg-[#2a2a2a] hover:bg-gray-700 rounded text-white active:scale-95 transition-transform cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsHelpOpen(true)}
                title="Guía rápida y glosario de códigos"
                aria-label="Abrir guía rápida y glosario de abreviaturas y códigos"
                className="min-w-[38px] min-h-[36px] shrink-0 flex items-center justify-center bg-[#232323] border border-gray-600 rounded-md hover:bg-gray-700 text-[#64b5f6] cursor-pointer px-1.5"
              >
                <HelpCircle size={17} />
              </button>
            </div>

            {/* Fila 2 compacta: Acciones con etiqueta visible */}
            <div className="grid grid-cols-4 gap-1 px-1.5 pb-1">
              <button
                type="button"
                onClick={toggleLock}
                title={
                  editMode === 0
                    ? 'Calendario bloqueado para evitar toques accidentales. Pulsa para editar turnos'
                    : editMode === 1
                    ? 'Editando turnos. Pulsa para pasar a horas extra'
                    : 'Editando horas extra. Pulsa para volver a bloquear'
                }
                aria-label={
                  editMode === 0
                    ? 'Calendario bloqueado para evitar cambios accidentales. Pulsar para editar turnos'
                    : editMode === 1
                    ? 'Modo edición de turnos activo. Pulsar para editar horas extra'
                    : 'Modo horas extra activo. Pulsar para bloquear el calendario'
                }
                className={`min-h-[32px] px-1 flex items-center justify-center gap-1 border rounded text-[11px] font-black transition-colors cursor-pointer ${
                  editMode === 0
                    ? 'bg-red-600 hover:bg-red-700 border-red-400/50 text-white'
                    : editMode === 1
                    ? 'bg-green-500 hover:bg-green-600 border-green-300/60 text-black'
                    : 'bg-orange-500 hover:bg-orange-600 border-orange-300/60 text-black'
                }`}
              >
                {editMode === 0 ? <Lock size={13} className="shrink-0" /> : editMode === 1 ? <Unlock size={13} className="shrink-0" /> : <Clock size={13} className="shrink-0" />}
                <span className="truncate">{editMode === 0 ? 'Bloq.' : editMode === 1 ? 'Turnos' : 'Extras'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAccountOpen(true)}
                className={`min-h-[32px] px-1 flex items-center justify-center gap-1 bg-[#232323] border rounded hover:bg-gray-700 text-[11px] font-bold cursor-pointer ${
                  !user
                    ? 'border-gray-600 text-gray-100'
                    : syncStatus === 'offline'
                    ? 'border-amber-500/70 text-amber-300'
                    : syncStatus === 'syncing'
                    ? 'border-[#2979ff] text-[#64b5f6] animate-pulse'
                    : 'border-[#00e676]/70 text-[#69f0ae]'
                }`}
                title={getCloudAria()}
                aria-label={getCloudAria()}
              >
                {!user ? (
                  <UserIcon size={13} className="shrink-0" />
                ) : syncStatus === 'offline' ? (
                  <CloudOff size={13} className="shrink-0" />
                ) : (
                  <Cloud size={13} className="shrink-0" />
                )}
                <span className="truncate">{user ? 'Cuenta' : 'Sync'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Activar pantalla completa'}
                className="min-h-[32px] px-1 flex items-center justify-center gap-1 bg-[#232323] border border-gray-600 rounded hover:bg-gray-700 text-gray-100 text-[11px] font-bold cursor-pointer"
              >
                {isFullscreen ? <Minimize2 size={13} className="shrink-0 text-[#64b5f6]" /> : <Maximize2 size={13} className="shrink-0 text-[#64b5f6]" />}
                <span className="truncate">{isFullscreen ? 'Salir' : 'Pant.'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenConfigTab('nomina')}
                title="Configuración y Simulación de Nómina"
                aria-label="Abrir configuración y simulación de nómina"
                className="min-h-[32px] px-1 flex items-center justify-center gap-1 bg-[#232323] border border-gray-600 rounded hover:bg-gray-700 text-white text-[11px] font-bold cursor-pointer"
              >
                <Settings size={13} className="shrink-0" />
                <span className="truncate">Ajustes</span>
              </button>
            </div>
          </header>
        )}

        {/* Aviso de actualización automática */}
        {!isLandscapeMobile && (updater.status === 'available' || updater.status === 'updating') && (
          <div className="w-full bg-[#2979ff]/20 border-b border-[#2979ff]/60 text-[#bbdefb] text-[11px] font-bold px-2.5 py-1.5 flex items-center justify-between gap-2 shrink-0 fade-in">
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              <RefreshCw size={13} className={`shrink-0 ${updater.status === 'updating' ? 'animate-spin' : ''}`} />
              <span className="truncate">
                {updater.status === 'updating'
                  ? `Nueva versión${updater.remoteInfo?.versionLabel ? ` ${updater.remoteInfo.versionLabel}` : ''} detectada. Actualizando...`
                  : `Nueva versión${updater.remoteInfo?.versionLabel ? ` ${updater.remoteInfo.versionLabel}` : ''} disponible.`}
              </span>
            </span>
            {updater.status === 'available' && (
              <button
                type="button"
                onClick={() => void updater.applyUpdate()}
                className="px-2.5 py-0.5 rounded bg-[#00e676] hover:bg-[#00c853] text-black font-black text-[10px] shrink-0 cursor-pointer"
              >
                Actualizar ahora
              </button>
            )}
          </div>
        )}

        {/* Aviso de sincronización */}
        {!isLandscapeMobile && syncNotice && (
          <button
            type="button"
            onClick={clearSyncNotice}
            className="w-full bg-[#00e676]/15 border-b border-[#00e676]/50 text-[#b9f6ca] text-[11px] font-bold px-2 py-1 text-center cursor-pointer shrink-0 fade-in"
          >
            {syncNotice}
          </button>
        )}

        {/* Aviso al tocar un día con el calendario bloqueado */}
        {!isLandscapeMobile && lockedHint && (
          <div className="bg-red-950/85 border-b border-red-500/60 text-red-100 text-[11px] font-semibold px-2 py-1 text-center shrink-0 fade-in">
            Calendario bloqueado. Pulsa <strong>Bloq.</strong> arriba o abre <strong>Pincel de turnos</strong> abajo.
          </div>
        )}

        {/* Guía inicial en una sola línea compacta para no encoger el calendario */}
        {!isLandscapeMobile && isNewUnconfigured && (
          <div className="bg-[#111927] border-b border-[#2979ff]/50 px-2 py-1 text-[11px] text-gray-100 shrink-0 flex items-center justify-between gap-1.5 fade-in">
            <button
              type="button"
              onClick={() => handleOpenConfigTab('precios')}
              className="flex-1 min-w-0 text-left truncate text-[#90caf9] hover:text-white font-bold cursor-pointer"
            >
              Primer uso: configura precios y patrón →
            </button>
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="px-2 py-0.5 rounded bg-[#2979ff]/25 border border-[#2979ff] text-white font-bold text-[10px] shrink-0 cursor-pointer"
            >
              Guía
            </button>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Ocultar aviso inicial"
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 text-gray-300 cursor-pointer shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* MiniStats desplegable (colapsado por defecto para maximizar el calendario) */}
        {!isLandscapeMobile && (
          <MiniStats
            currentDate={currentDate}
            onOpenConfigTab={handleOpenConfigTab}
            onOpenHelp={() => setIsHelpOpen(true)}
          />
        )}

        {/* Calendario: ocupa el máximo espacio posible */}
        <div className="relative flex-1 min-h-0 overflow-hidden">
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={`${currentDate.getFullYear()}-${currentDate.getMonth()}`}
              custom={direction}
              initial={{ x: direction > 0 ? 300 : -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: direction > 0 ? -300 : 300, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              className="w-full h-full absolute inset-0 touch-pan-y"
            >
              <Calendar
                currentDate={currentDate}
                editMode={editMode}
                onDayClick={handleDayClick}
                isLandscapeMobile={isLandscapeMobile}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Pincel de turnos desplegable con colores muy resaltados + Resumen compacto */}
        {!isLandscapeMobile && (
          <>
            <section
              aria-label="Pincel de turnos"
              className="bg-[#0b0b0b] border-t border-gray-700 shrink-0"
            >
              <div className="flex items-center justify-between gap-1.5 px-2 py-1">
                <button
                  type="button"
                  onClick={() => setIsBrushOpen((prev) => !prev)}
                  aria-expanded={isBrushOpen}
                  aria-label={isBrushOpen ? 'Ocultar pincel y colores de turnos' : 'Desplegar pincel y colores de turnos'}
                  className="flex-1 min-w-0 min-h-[28px] flex items-center justify-between gap-2 text-[11px] font-bold text-gray-100 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Paintbrush size={13} className="text-[#64b5f6] shrink-0" aria-hidden="true" />
                    <span className="uppercase tracking-wide truncate">Pincel / Colores</span>
                    {activeBrushItem ? (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-black border shrink-0 ${activeBrushItem.vividClass}`}>
                        {activeBrushItem.label}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                        {BRUSH_ITEMS.slice(0, 6).map((item) => (
                          <span key={item.type} className={`w-2.5 h-2.5 rounded-full inline-block ${item.dotClass}`}></span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] text-[#64b5f6] font-black shrink-0">
                    <span>{isBrushOpen ? 'Ocultar' : 'Colores'}</span>
                    {isBrushOpen ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
                  </span>
                </button>

                {(activeBrush !== null || editMode !== 0) && (
                  <button
                    type="button"
                    onClick={deactivateBrush}
                    className="min-h-[28px] px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-black cursor-pointer shrink-0 flex items-center gap-1"
                  >
                    <X size={12} />
                    <span>Desactivar</span>
                  </button>
                )}
              </div>

              {isBrushOpen && (
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 px-2 pb-2 pt-1 border-t border-gray-800 fade-in">
                  {BRUSH_ITEMS.map((item) => {
                    const isSelected = editMode === 1 && activeBrush === item.type;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setActiveBrush(null);
                          } else {
                            setEditMode(1);
                            setActiveBrush(item.type);
                            setLockedHint(false);
                          }
                        }}
                        aria-pressed={isSelected}
                        aria-label={`Pincel ${item.fullLabel}${isSelected ? ' (activo)' : ''}`}
                        title={`Pintar días como ${item.fullLabel}`}
                        className={`min-h-[34px] flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[11px] font-black uppercase transition-all cursor-pointer border-2 shadow-sm ${item.vividClass} ${
                          isSelected
                            ? 'ring-2 ring-white scale-[1.04] brightness-110 shadow-[0_0_12px_rgba(255,255,255,0.45)]'
                            : 'opacity-90 hover:opacity-100'
                        }`}
                      >
                        <span className="truncate">{isSelected ? `✓ ${item.label}` : item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <SummaryPanel currentDate={currentDate} onOpenPayroll={() => handleOpenConfigTab('nomina', true)} />
          </>
        )}

        <Suspense fallback={null}>
          {isConfigOpen && (
            <ConfigModal
              isOpen={isConfigOpen}
              onClose={() => {
                setIsConfigOpen(false);
                setFocusPayslipOnOpen(false);
              }}
              currentDate={currentDate}
              initialTab={initialConfigTab}
              scrollToPayslip={focusPayslipOnOpen}
              appUpdater={updater}
            />
          )}
          {isAccountOpen && (
            <AccountModal
              isOpen={isAccountOpen}
              onClose={() => setIsAccountOpen(false)}
            />
          )}
          {isHelpOpen && (
            <HelpGlossaryModal
              isOpen={isHelpOpen}
              onClose={() => setIsHelpOpen(false)}
              onOpenConfigTab={handleOpenConfigTab}
            />
          )}
          {isExtraModalOpen && (
            <ExtraHoursModal
              isOpen={isExtraModalOpen}
              onClose={() => setIsExtraModalOpen(false)}
              dateStr={selectedDateStr}
              displayDate={selectedDisplayDate}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </AuthProvider>
  );
}
