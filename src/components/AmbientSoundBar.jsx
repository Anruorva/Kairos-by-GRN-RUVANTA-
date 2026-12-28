import React from 'react';
import { CloudRain, Waves, Radio, VolumeX, Volume2 } from 'lucide-react';
import { getCopy } from '../lib/i18n';

export default function AmbientSoundBar({
  locale = 'es',
  activeSound,
  volume,
  onSelectSound,
  onChangeVolume,
  compact = false,
}) {
  const t = getCopy(locale).focus;

  const modes = [
    { id: 'off', label: t.off, icon: VolumeX },
    { id: 'rain', label: t.rain, icon: CloudRain },
    { id: 'brown', label: t.brown, icon: Waves },
    { id: 'hum', label: t.hum, icon: Radio },
  ];

  return (
    <div
      className={`rounded-2xl border border-black/[0.08] bg-[#FAF9F4] ${
        compact ? 'p-3.5' : 'p-4'
      } space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
          <Volume2 className="h-3.5 w-3.5 text-[#1554D6]" />
          {t.soundscapeTitle}
        </span>

        {activeSound !== 'off' && (
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0.05"
              max="0.7"
              step="0.05"
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="Volumen ambiente"
              className="w-24 accent-[#1554D6]"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {modes.map((m) => {
          const Icon = m.icon;
          const active = activeSound === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectSound(m.id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                active
                  ? 'bg-[#0B1E42] text-[#E5A93C] shadow-sm'
                  : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{m.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
