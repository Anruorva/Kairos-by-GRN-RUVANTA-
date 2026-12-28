import React from 'react';
import { Video, ExternalLink, Clock } from 'lucide-react';
import {
  getMeetingPlatformMeta,
  getPrepStartTime,
  normalizeMeetingUrl,
} from '../lib/planner';

/**
 * Displays auto-detected Microsoft Teams, Google Meet, or Zoom badge,
 * optional prep margin indicator, and direct "Unirse" launch action.
 */
export default function MeetingBadge({
  meetingPlatform,
  meetingUrl,
  time = '',
  prepMinutes = 0,
  compact = false,
  showJoinButton = true,
}) {
  const meta = getMeetingPlatformMeta(meetingPlatform);
  if (!meta && !meetingUrl) return null;

  const prepTime = getPrepStartTime(time, prepMinutes);
  const href = normalizeMeetingUrl(meetingUrl);

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      {meta && (
        <span
          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10px] font-bold tracking-wide"
          style={{
            backgroundColor: meta.bg,
            color: meta.text,
            borderColor: meta.border,
          }}
        >
          <Video className="h-2.5 w-2.5" />
          {compact ? meta.label : meta.fullLabel}
        </span>
      )}

      {prepMinutes > 0 && (
        <span
          className="inline-flex items-center gap-1 rounded-full bg-[#E5A93C]/16 px-2 py-0.5 text-[10px] font-medium text-[#8C5E0B]"
          title={`Margen de preparación: ${prepMinutes} min antes`}
        >
          <Clock className="h-2.5 w-2.5" />
          {prepTime ? `Prep ${prepTime}` : `Prep -${prepMinutes}m`}
        </span>
      )}

      {showJoinButton && href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-[#1554D6] px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-white hover:bg-[#1044B2] transition"
          title={`Unirse a ${meta?.fullLabel || 'la reunión'}`}
        >
          <span>Unirse</span>
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      )}
    </div>
  );
}
