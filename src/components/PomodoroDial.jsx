import React from 'react';

/**
 * Precision editorial SVG Pomodoro chronometer dial.
 * Shared between CalendarView ("Hoy" sidebar) and FocusView (large studio display).
 */
export default function PomodoroDial({
  formattedTime,
  progress,
  mode,
  modeLabel,
  isRunning,
  size = 'compact',
  completedSessions = 0,
}) {
  const isHero = size === 'hero';
  const dimension = isHero ? 300 : 156;
  const strokeWidth = isHero ? 10 : 7;
  const center = dimension / 2;
  const radius = center - (isHero ? 26 : 14);
  const circumference = 2 * Math.PI * radius;
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const dashOffset = circumference * (1 - clampedProgress);

  const strokeColor =
    mode === 'shortBreak'
      ? '#E5A93C'
      : mode === 'longBreak'
        ? '#0B1E42'
        : '#1554D6';

  const tickCount = isHero ? 60 : 24;

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: dimension, height: dimension }}
      aria-label={`Temporizador Pomodoro ${formattedTime}`}
    >
      <svg
        width={dimension}
        height={dimension}
        viewBox={`0 0 ${dimension} ${dimension}`}
        className="overflow-visible"
      >
        {/* Outer architectural tick ring */}
        {Array.from({ length: tickCount }).map((_, idx) => {
          const angle = (idx / tickCount) * 360 - 90;
          const isMajor = isHero ? idx % 5 === 0 : idx % 6 === 0;
          const outerR = center - (isHero ? 4 : 2);
          const innerR = outerR - (isMajor ? (isHero ? 10 : 6) : isHero ? 5 : 3);
          const rad = (angle * Math.PI) / 180;
          const x1 = center + innerR * Math.cos(rad);
          const y1 = center + innerR * Math.sin(rad);
          const x2 = center + outerR * Math.cos(rad);
          const y2 = center + outerR * Math.sin(rad);

          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isMajor ? '#0B1E42' : '#1C1B18'}
              strokeOpacity={isMajor ? 0.34 : 0.14}
              strokeWidth={isMajor ? (isHero ? 2 : 1.5) : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Track circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill={isHero ? '#FFFFFF' : '#FAF9F4'}
          stroke="rgba(11, 30, 66, 0.09)"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: 'stroke-dashoffset 0.65s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease',
          }}
        />
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span
          className={`font-display uppercase tracking-[0.16em] ${
            isHero ? 'text-[11px] mb-1.5' : 'text-[9px] mb-0.5'
          } font-bold`}
          style={{ color: isRunning ? strokeColor : 'var(--text-subtle)' }}
        >
          {isRunning ? '✦ ' : ''}
          {modeLabel}
        </span>

        <span
          className={`tabular-nums font-display font-bold tracking-tight text-[#0B1E42] leading-none ${
            isHero ? 'text-[58px]' : 'text-[30px]'
          }`}
        >
          {formattedTime}
        </span>

        {isHero ? (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
            <span className="text-[#E5A93C] font-bold">✦</span>
            <span className="font-medium">
              {completedSessions}{' '}
              {completedSessions === 1 ? 'sesión hoy' : 'sesiones hoy'}
            </span>
          </div>
        ) : (
          <span className="mt-1 text-[10px] font-medium text-ink-subtle">
            {isRunning ? 'En curso' : 'Listo'}
          </span>
        )}
      </div>
    </div>
  );
}
