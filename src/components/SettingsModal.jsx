import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Layers,
  Download,
  Upload,
  RotateCcw,
  Cloud,
  Check,
} from 'lucide-react';
import { MOTION_INTENSITIES } from '../lib/motion';
import { PROJECTS } from '../lib/planner';

export default function SettingsModal({
  isOpen,
  motionIntensity,
  motionProfile,
  visibleProjects,
  onChangeMotionIntensity,
  onToggleProjectLayer,
  onShowAllLayers,
  onExportBackup,
  onTriggerImport,
  onResetDemo,
  storageNotice,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="settings-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E42]/45 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
          initial={motionProfile.backdrop.initial}
          animate={motionProfile.backdrop.animate}
          exit={motionProfile.backdrop.exit}
          onClick={onClose}
        >
          <motion.div
            key="settings-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            initial={motionProfile.modalCard.initial}
            animate={motionProfile.modalCard.animate}
            exit={motionProfile.modalCard.exit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[22px] border border-black/12 bg-white shadow-lifted my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#0B1E42] px-6 py-4 text-[#F6F4EC]">
              <div>
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-[#E5A93C]">
                  ✦ Preferencias Editorial & Sistema
                </p>
                <h2 id="settings-modal-title" className="font-serif text-xl font-bold text-white">
                  Ajustes Kairos
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition"
                aria-label="Cerrar ajustes"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6 max-h-[78vh] overflow-y-auto">
              {/* Motion Intensity Selector */}
              <section className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E5A93C]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                    Intensidad de animación
                  </h3>
                </div>
                <p className="text-xs text-ink-muted">
                  Respeta automáticamente <code className="rounded bg-[#F6F4EC] px-1 py-0.5 text-[11px]">prefers-reduced-motion</code> del sistema.
                </p>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {MOTION_INTENSITIES.map((option) => {
                    const selected = motionIntensity === option.id;
                    return (
                      <button
                        key={option.id}
                        id={`motion-intensity-${option.id}`}
                        type="button"
                        onClick={() => onChangeMotionIntensity(option.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#1554D6] bg-[#EEF4FF]/70 ring-2 ring-[#1554D6]/20'
                            : 'border-black/10 bg-[#FAF9F4] hover:border-black/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-xs font-bold text-[#0B1E42]">
                            {option.label}
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#1554D6]" />}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Calendar Layers (Non-destructive visibility toggles) */}
              <section className="space-y-2.5 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#1554D6]" />
                    <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                      Capas de calendario
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onShowAllLayers}
                    className="text-[11px] font-medium text-[#1554D6] hover:underline"
                  >
                    Mostrar todas
                  </button>
                </div>
                <p className="text-xs text-ink-muted">
                  Oculta o muestra capas por proyecto con transición suave sin borrar ningún registro.
                </p>

                <div className="flex flex-wrap gap-2">
                  {PROJECTS.map((proj) => {
                    const active = visibleProjects[proj.id] !== false;
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => onToggleProjectLayer(proj.id)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-black/12 bg-white text-[#0B1E42] shadow-sm'
                            : 'border-dashed border-black/15 bg-[#F6F4EC]/60 text-ink-subtle opacity-60'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: proj.dot }}
                        />
                        <span>{proj.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Backup & Cloud Readiness */}
              <section className="space-y-3 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-[#0B1E42]" />
                  <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#0B1E42]">
                    Datos locales y respaldo JSON
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    id="settings-export-json"
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1E42] px-3 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#1554D6] transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar JSON
                  </button>
                  <button
                    id="settings-import-json"
                    type="button"
                    onClick={onTriggerImport}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-white px-3 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#0B1E42] hover:border-[#1554D6] transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Importar JSON
                  </button>
                  <button
                    id="settings-reset-demo"
                    type="button"
                    onClick={onResetDemo}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-[#FAF9F4] px-3 py-2.5 font-display text-[11px] font-bold uppercase tracking-wider text-ink-muted hover:border-[#E5A93C] hover:text-[#9A6810] transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restablecer
                  </button>
                </div>

                {storageNotice && (
                  <p className="text-xs font-medium text-[#1554D6]">✦ {storageNotice}</p>
                )}

                <div className="rounded-xl border border-black/[0.08] bg-[#F6F4EC] px-3.5 py-3 text-[11px] text-ink-muted leading-relaxed">
                  <strong className="text-[#0B1E42]">Adaptador listo para nube:</strong>{' '}
                  Los registros unificados en <code className="font-mono text-[10px]">src/lib/planner.ts</code> y{' '}
                  <code className="font-mono text-[10px]">src/services/storage.js</code> están desacoplados para conectar{' '}
                  <strong>Firebase / Supabase</strong> y sincronización futura con{' '}
                  <strong>Microsoft Graph (Teams)</strong> o <strong>Google Calendar</strong> sin afectar GitHub Pages.
                </div>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
