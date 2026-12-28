import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Tactile 1–60 minute chronometer dial.
 * - Drag handle smoothly around the ring (1..60 min) when paused.
 * - Arrow keys adjust minutes (±1m, Shift ±5m) when focused or paused.
 * - Subtle breathing pulse ring in #1554D6 / #E5A93C while running.
 */
export default function InteractiveFocusDial({
  durationMinutes,
  formattedTime,
  progress,
  isRunning,
  completedCount,
  reducedMotion = false,
  onChangeDuration,
}) {
  const svgRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const dimension = 316;
  const center = dimension / 2;
  const strokeWidth = 10;
  const radius = center - 30;
  const circumference = 2 * Math.PI * radius;

  // When paused, arc reflects selected duration (1..60); when running, reflects remaining countdown
  const visualFraction = isRunning
    ? Math.max(0, Math.min(1, 1 - progress))
    : Math.max(1 / 60, Math.min(1, durationMinutes / 60));

  const dashOffset = circumference * (1 - visualFraction);

  // Knob angle (clockwise starting from 12 o'clock = -90deg)
  const knobAngleDeg = visualFraction * 360 - 90;
  const knobRad = (knobAngleDeg * Math.PI) / 180;
  const knobX = center + radius * Math.cos(knobRad);
  const knobY = center + radius * Math.sin(knobRad);

  const computeMinutesFromPointer = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;

    // Angle in degrees where 12 o'clock is 0 deg, clockwise to 360 deg
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    const mins = Math.round((deg / 360) * 60);
    return mins <= 0 ? 60 : Math.min(60, Math.max(1, mins));
  }, []);

  const handlePointerDown = (e) => {
    if (isRunning) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    setIsDragging(true);
    const nextMins = computeMinutesFromPointer(e.clientX, e.clientY);
    if (nextMins) onChangeDuration(nextMins);
  };

  useEffect(() => {
    if (!isDragging) return undefined;

    const onMove = (e) => {
      const nextMins = computeMinutesFromPointer(e.clientX, e.clientY);
      if (nextMins) onChangeDuration(nextMins);
    };
    const onUp = () => setIsDragging(false);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDragging, computeMinutesFromPointer, onChangeDuration]);

  const handleKeyDown = (e) => {
    if (isRunning) return;
    const step = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChangeDuration(Math.min(60, durationMinutes + step));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChangeDuration(Math.max(1, durationMinutes - step));
    }
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Selector de duración de enfoque (1 a 60 minutos)"
      aria-valuemin={1}
      aria-valuemax={60}
      aria-valuenow={durationMinutes}
      aria-valuetext={`${durationMinutes} minutos`}
      onKeyDown={handleKeyDown}
      className="relative inline-flex items-center justify-center select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1554D6] rounded-full"
      style={{ width: dimension, height: dimension }}
    >
      {/* Subtle Breathing Pulse Halo while running */}
      {isRunning && !reducedMotion && (
        <div
          aria-hidden="true"
          className="kairos-focus-pulse pointer-events-none absolute inset-3 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(21,84,214,0.16) 54%, rgba(229,169,60,0.22) 76%, transparent 100%)',
          }}
        />
      )}

      <svg
        ref={svgRef}
        width={dimension}
        height={dimension}
        viewBox={`0 0 ${dimension} ${dimension}`}
        onPointerDown={handlePointerDown}
        className={`relative z-10 overflow-visible touch-none ${
          isRunning ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* 60 Precision Architectural Minute Ticks */}
        {Array.from({ length: 60 }).map((_, idx) => {
          const angle = (idx / 60) * 360 - 90;
          const isMajor = idx % 5 === 0;
          const outerR = center - 5;
          const innerR = outerR - (isMajor ? 10 : 5);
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
              strokeOpacity={isMajor ? 0.36 : 0.14}
              strokeWidth={isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Base Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="#FFFFFF"
          stroke="rgba(11, 30, 66, 0.09)"
          strokeWidth={strokeWidth}
        />

        {/* Active Ring Arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={isRunning ? '#1554D6' : '#0B1E42'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: isDragging
              ? 'none'
              : 'stroke-dashoffset 260ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease',
          }}
        />

        {/* Tactile Gold Knob Handle */}
        <g
          style={{
            transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <circle
            cx={knobX}
            cy={knobY}
            r={isDragging ? 13 : isRunning ? 8 : 11}
            fill={isRunning ? '#E5A93C' : '#E5A93C'}
            stroke="#0B1E42"
            strokeWidth={isRunning ? 2 : 2.5}
          />
          {!isRunning && (
            <circle cx={knobX} cy={knobY} r={3} fill="#0B1E42" />
          )}
        </g>
      </svg>

      {/* Center Readout */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6">
        <span
          className="font-display text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ color: isRunning ? '#1554D6' : 'var(--text-subtle)' }}
        >
          {isRunning ? '✦ En curso' : 'Arrastra 1–60 min'}
        </span>

        <span className="mt-1 tabular-nums font-display text-[56px] font-bold tracking-tight text-[#0B1E42] leading-none">
          {formattedTime}
        </span>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="text-[#E5A93C] font-bold">✦</span>
          <span className="font-medium tabular-nums">
            {completedCount} {completedCount === 1 ? 'sesión completada' : 'sesiones completadas'}
          </span>
        </div>
      </div>
    </div>
  );
}
