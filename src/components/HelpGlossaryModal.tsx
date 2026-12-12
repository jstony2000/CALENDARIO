import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { GLOSSARY_ITEMS, PAYSLIP_CODE_HELP, APP_VERSION } from '../lib/constants';
import { HelpCircle, Lock, User, Settings, Maximize2 } from 'lucide-react';

interface HelpGlossaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenConfigTab?: (tab: string) => void;
}

export const HelpGlossaryModal: React.FC<HelpGlossaryModalProps> = ({ isOpen, onClose, onOpenConfigTab }) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="bg-[#1e1e1e] text-white border-gray-700 w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto p-5">
        <DialogHeader className="pb-3 border-b border-gray-800">
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-white flex-wrap">
            <HelpCircle size={20} className="text-[#2979ff] shrink-0" />
            <span>Guía rápida y glosario</span>
            <span className="text-[11px] font-mono bg-[#2979ff]/20 text-[#90caf9] border border-[#2979ff]/50 px-2 py-0.5 rounded">
              {APP_VERSION}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs text-gray-200 leading-relaxed">
          <section className="bg-[#121212] border border-gray-700 rounded-lg p-3 space-y-2">
            <h3 className="font-black text-sm text-[#2979ff] uppercase">Primeros pasos recomendados</h3>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>
                <strong className="text-white">Configura tus precios y parámetros:</strong> entra en <em>Ajustes → Precios</em> y <em>Datos</em> para introducir tu salario base, IRPF, pluses y bolsa.
              </li>
              <li>
                <strong className="text-white">Carga tu patrón o pinta tus turnos:</strong> aplica tu ciclo de 42 días en <em>Ajustes → Turnos</em> o desbloquea el calendario con el botón <strong>Bloq.</strong> y usa el <strong>Pincel de turnos</strong>.
              </li>
              <li>
                <strong className="text-white">Consulta tu recibo estimado:</strong> pulsa la barra inferior <strong>«Ver recibo del mes»</strong> para revisar la simulación orientativa.
              </li>
            </ol>
            {onOpenConfigTab && (
              <div className="pt-1 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => { onClose(); onOpenConfigTab('precios'); }}
                  className="min-h-[40px] bg-[#2979ff] hover:bg-blue-600 text-white text-xs font-bold"
                >
                  Ir a Precios
                </Button>
                <Button
                  type="button"
                  onClick={() => { onClose(); onOpenConfigTab('turnos'); }}
                  variant="secondary"
                  className="min-h-[40px] bg-gray-800 hover:bg-gray-700 text-white border border-gray-600 text-xs font-bold"
                >
                  Ir a Turnos
                </Button>
              </div>
            )}
          </section>

          <section className="bg-[#121212] border border-gray-700 rounded-lg p-3 space-y-2">
            <h3 className="font-black text-sm text-white uppercase">Controles superiores</h3>
            <ul className="space-y-1.5">
              <li className="flex items-start gap-2">
                <Lock size={14} className="text-red-400 shrink-0 mt-0.5" />
                <span><strong className="text-white">Bloq. / Turnos / Extras:</strong> el calendario arranca bloqueado para evitar cambios accidentales. Pulsa para alternar entre Bloqueado, Editar turnos y Editar horas extra.</span>
              </li>
              <li className="flex items-start gap-2">
                <User size={14} className="text-[#00e676] shrink-0 mt-0.5" />
                <span><strong className="text-white">Sync / Cuenta:</strong> inicia o cierra sesión con Google para sincronizar tus datos de forma opcional y privada.</span>
              </li>
              <li className="flex items-start gap-2">
                <Maximize2 size={14} className="text-[#2979ff] shrink-0 mt-0.5" />
                <span><strong className="text-white">Pantalla completa:</strong> amplía la vista del calendario.</span>
              </li>
              <li className="flex items-start gap-2">
                <Settings size={14} className="text-gray-200 shrink-0 mt-0.5" />
                <span><strong className="text-white">Ajustes:</strong> acceso al recibo simulado, precios anuales, patrón de turnos, bolsa y copias de seguridad.</span>
              </li>
            </ul>
          </section>

          <section className="bg-[#121212] border border-gray-700 rounded-lg p-3 space-y-2">
            <h3 className="font-black text-sm text-[#ffd700] uppercase">Abreviaturas del calendario</h3>
            <dl className="space-y-1.5">
              {GLOSSARY_ITEMS.map((item) => (
                <div key={item.code} className="border-b border-gray-800/80 pb-1.5 last:border-0 last:pb-0">
                  <dt className="font-black text-white">{item.code} — {item.title}</dt>
                  <dd className="text-gray-300">{item.description}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="bg-[#121212] border border-gray-700 rounded-lg p-3 space-y-2">
            <h3 className="font-black text-sm text-[#00e676] uppercase">Códigos del recibo simulado</h3>
            <dl className="space-y-1.5">
              {Object.entries(PAYSLIP_CODE_HELP).map(([code, info]) => (
                <div key={code} className="border-b border-gray-800/80 pb-1.5 last:border-0 last:pb-0">
                  <dt className="font-black text-white">{info.label}</dt>
                  <dd className="text-gray-300">{info.description}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <Button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] bg-[#2979ff] hover:bg-blue-600 text-white font-bold mt-2"
        >
          Entendido
        </Button>
      </DialogContent>
    </Dialog>
  );
};
