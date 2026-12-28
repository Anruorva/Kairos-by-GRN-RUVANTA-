import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Tactile editorial checkbox with animated SVG checkmark stroke and
 * discrete `#E5A93C` gold `✦` spark when completing a task.
 */
export default function AnimatedCheck({
  checked,
  onToggle,
  priority = false,
  ariaLabel = 'Marcar tarea',
  reducedMotion = false,
  size = 'md',
}) {
  const [burstKey, setBurstKey] = useState(0);
  const prevChecked = useRef(checked);

  useEffect(() => {
    if (checked && !prevChecked.current && !reducedMotion) {
      setBurstKey((k) => k + 1);
    }
    prevChecked.current = checked;
  }, [checked, reducedMotion]);

  const dims = size === 'sm' ? 'h-[18px] w-[18px]' : 'h-5 w-5';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`relative mt-0.5 inline-flex ${dims} shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
        checked
          ? 'border-[#1554D6] bg-[#1554D6] text-white'
          : priority
            ? 'border-[#E5A93C] bg-[#FFFDF7] hover:bg-[#FFF6E1]'
            : 'border-black/25 bg-white hover:border-[#1554D6]'
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5 overflow-visible"
        fill="none"
        aria-hidden="true"
      >
        <AnimatePresence initial={false}>
          {checked && (
            <motion.path
              key="check-stroke"
              d="M3.2 8.4L6.5 11.6L12.8 4.6"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reducedMotion ? { opacity: 0 } : { pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={
                reducedMotion
                  ? { duration: 0.14 }
                  : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
              }
            />
          )}
        </AnimatePresence>
      </svg>

      {/* Discrete gold ✦ completion burst */}
      {burstKey > 0 && !reducedMotion && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="kairos-spark-burst pointer-events-none absolute -top-2.5 -right-2 text-[11px] font-bold text-[#E5A93C] select-none"
        >
          ✦
        </span>
      )}
    </button>
  );
}
