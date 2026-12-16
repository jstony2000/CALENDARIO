import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'available'
  | 'updating'
  | 'error';

export interface RemoteVersionInfo {
  version: string;
  versionLabel?: string;
  buildId: string;
  builtAt?: string;
}

export interface AppUpdaterState {
  status: UpdateStatus;
  message: string;
  remoteInfo: RemoteVersionInfo | null;
  lastCheckedAt: number | null;
  currentBuildId: string;
  checkForUpdate: (options?: { silent?: boolean; autoReload?: boolean }) => Promise<void>;
  applyUpdate: () => Promise<void>;
}

const CHECK_COOLDOWN_MS = 60_000;
const PERIODIC_CHECK_MS = 30 * 60_000;
const RELOAD_GUARD_KEY = 'nomina_updater_last_reload_v1';

interface UseAppUpdaterOptions {
  /** Si es true (p. ej. hay un modal de edición abierto), avisa pero no recarga hasta que se cierre o el usuario pulse Actualizar. */
  pauseAutoReload?: boolean;
}

function wasRecentlyReloadedForBuild(targetBuildId: string): boolean {
  try {
    const raw = sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { buildId?: string; at?: number };
    return parsed.buildId === targetBuildId && typeof parsed.at === 'number' && Date.now() - parsed.at < 20_000;
  } catch {
    return false;
  }
}

function markReloadAttemptForBuild(targetBuildId: string): void {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, JSON.stringify({ buildId: targetBuildId, at: Date.now() }));
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

export function useAppUpdater(options?: UseAppUpdaterOptions): AppUpdaterState {
  const pauseAutoReload = options?.pauseAutoReload ?? false;
  const currentBuildId = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [message, setMessage] = useState<string>('');
  const [remoteInfo, setRemoteInfo] = useState<RemoteVersionInfo | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const reloadingRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const pauseAutoReloadRef = useRef(pauseAutoReload);
  const pendingBuildIdRef = useRef<string | null>(null);

  useEffect(() => {
    pauseAutoReloadRef.current = pauseAutoReload;
  }, [pauseAutoReload]);

  const triggerReload = useCallback(async (targetBuildId?: string) => {
    if (reloadingRef.current) return;
    if (targetBuildId && wasRecentlyReloadedForBuild(targetBuildId)) {
      return;
    }

    reloadingRef.current = true;
    setStatus('updating');
    setMessage('✨ Nueva versión disponible. Actualizando...');

    if (targetBuildId) {
      markReloadAttemptForBuild(targetBuildId);
    }

    try {
      await registrationRef.current?.update();
      if (updateSWRef.current) {
        await updateSWRef.current(true);
      }
    } catch {
      // Continuar con reload directo si el SW falla
    }

    window.setTimeout(() => {
      window.location.reload();
    }, 350);
  }, []);

  const applyUpdate = useCallback(async () => {
    await triggerReload(pendingBuildIdRef.current ?? remoteInfo?.buildId ?? 'manual');
  }, [remoteInfo?.buildId, triggerReload]);

  const checkForUpdate = useCallback(
    async (opts?: { silent?: boolean; autoReload?: boolean }) => {
      const silent = opts?.silent ?? false;
      const autoReload = opts?.autoReload ?? true;

      if (reloadingRef.current) return;

      const now = Date.now();
      if (silent && now - lastCheckAtRef.current < CHECK_COOLDOWN_MS) {
        return;
      }
      lastCheckAtRef.current = now;

      if (!silent) {
        setStatus('checking');
        setMessage('Comprobando si hay una versión nueva...');
      }

      try {
        // Forzar actualización del Service Worker en segundo plano si está registrado
        void registrationRef.current?.update().catch(() => {});

        const res = await fetch(`./version.json?t=${now}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as Partial<RemoteVersionInfo>;
        const remoteBuildId = typeof data.buildId === 'string' ? data.buildId.trim() : '';
        const remoteVersion = typeof data.version === 'string' ? data.version.trim() : '';
        const remoteLabel = typeof data.versionLabel === 'string' ? data.versionLabel.trim() : '';

        setLastCheckedAt(now);

        if (!remoteBuildId) {
          throw new Error('Manifiesto de versión incompleto');
        }

        if (remoteBuildId !== currentBuildId) {
          const info: RemoteVersionInfo = {
            version: remoteVersion || 'nueva',
            versionLabel: remoteLabel || undefined,
            buildId: remoteBuildId,
            builtAt: data.builtAt,
          };
          const displayLabel = info.versionLabel || info.version;
          pendingBuildIdRef.current = remoteBuildId;
          setRemoteInfo(info);

          if (autoReload && !pauseAutoReloadRef.current && !wasRecentlyReloadedForBuild(remoteBuildId)) {
            setStatus('updating');
            setMessage(`✨ Nueva versión (${displayLabel}) disponible. Actualizando...`);
            window.setTimeout(() => {
              void triggerReload(remoteBuildId);
            }, 1200);
          } else {
            setStatus('available');
            setMessage(`✨ Nueva versión (${displayLabel}) disponible lista para aplicar.`);
          }
          return;
        }

        pendingBuildIdRef.current = null;
        setRemoteInfo(null);
        setStatus('up-to-date');
        setMessage(silent ? '' : '✅ Tienes la última versión.');
      } catch (err) {
        setLastCheckedAt(now);
        if (!silent) {
          const detail = err instanceof Error ? err.message : 'sin conexión';
          setStatus('error');
          setMessage(`No se pudo comprobar actualizaciones (${detail}).`);
        }
      }
    },
    [currentBuildId, triggerReload],
  );

  // Registro único del Service Worker + listeners de cambio de controlador
  useEffect(() => {
    const updateSW = registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          registrationRef.current = registration;
        }
      },
      onNeedRefresh() {
        setStatus((prev) => (prev === 'updating' ? prev : 'available'));
        setMessage('✨ Nueva versión disponible lista para aplicar.');
        if (!pauseAutoReloadRef.current) {
          window.setTimeout(() => {
            void triggerReload(pendingBuildIdRef.current ?? 'sw-refresh');
          }, 1200);
        }
      },
    });
    updateSWRef.current = updateSW;

    let hadController = Boolean(typeof navigator !== 'undefined' && navigator.serviceWorker?.controller);
    const handleControllerChange = () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (!pauseAutoReloadRef.current && !reloadingRef.current) {
        void triggerReload(pendingBuildIdRef.current ?? 'sw-controller');
      }
    };

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    }

    // Comprobación inicial al arrancar (tras 1.5s para no competir con el render inicial)
    const initialTimer = window.setTimeout(() => {
      void checkForUpdate({ silent: true, autoReload: true });
    }, 1500);

    // Comprobación al volver a primer plano / enfocar la PWA
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate({ silent: true, autoReload: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Comprobación periódica cada 30 min si la app permanece abierta
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate({ silent: true, autoReload: true });
      }
    }, PERIODIC_CHECK_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, [checkForUpdate, triggerReload]);

  // Si había una actualización pendiente mientras un modal estaba abierto, auto-aplicar al cerrarlo
  useEffect(() => {
    if (!pauseAutoReload && status === 'available' && pendingBuildIdRef.current) {
      if (!wasRecentlyReloadedForBuild(pendingBuildIdRef.current)) {
        const timer = window.setTimeout(() => {
          void triggerReload(pendingBuildIdRef.current ?? undefined);
        }, 1200);
        return () => window.clearTimeout(timer);
      }
    }
  }, [pauseAutoReload, status, triggerReload]);

  return {
    status,
    message,
    remoteInfo,
    lastCheckedAt,
    currentBuildId,
    checkForUpdate,
    applyUpdate,
  };
}
