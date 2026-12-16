import React from 'react';
import { STORAGE_KEYS } from '../lib/constants';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary capturó un error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleEmergencyBackup = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        data: JSON.parse(localStorage.getItem(STORAGE_KEYS.DATA) || '{}'),
        extras: JSON.parse(localStorage.getItem(STORAGE_KEYS.EXTRAS) || '{}'),
        config: JSON.parse(localStorage.getItem(STORAGE_KEYS.CONFIG) || '{}'),
        patron: JSON.parse(localStorage.getItem(STORAGE_KEYS.PATRON) || '[]'),
        start: localStorage.getItem(STORAGE_KEYS.START) || '2026-01-01',
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nomina-emergencia-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Si localStorage está corrupto, no bloquear la UI
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#050505] text-white flex flex-col items-center justify-center p-5 text-center gap-4">
          <div className="max-w-md w-full bg-[#141414] border border-red-500/60 rounded-xl p-5 space-y-4 shadow-xl">
            <h1 className="text-base font-black text-red-400 uppercase tracking-wide">
              Ha ocurrido un error inesperado
            </h1>
            <p className="text-xs text-gray-300 leading-relaxed">
              Tus datos locales siguen guardados en el dispositivo. Puedes recargar la aplicación o descargar una copia de emergencia antes de recargar.
            </p>
            {this.state.errorMessage && (
              <div className="bg-black/60 border border-gray-800 rounded p-2 text-[11px] font-mono text-gray-400 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full min-h-[44px] rounded-lg bg-[#2979ff] hover:bg-blue-600 text-white font-black text-xs uppercase cursor-pointer"
              >
                Recargar aplicación
              </button>
              <button
                type="button"
                onClick={this.handleEmergencyBackup}
                className="w-full min-h-[42px] rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-100 font-bold text-xs cursor-pointer"
              >
                Descargar copia de emergencia (.JSON)
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
