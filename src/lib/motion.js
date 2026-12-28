/**
 * Kairos ✦ | GRN RUVANTA® — Framer Motion Editorial Presets
 * Calibrated curves (160–420ms) with controlled physics & reduced-motion degradation.
 */

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];
export const TACTILE_EASE = [0.19, 1, 0.22, 1];

export const MOTION_INTENSITIES = [
  {
    id: 'soft',
    label: 'Editorial suave',
    description: 'Transiciones serenas y desplazamientos contenidos.',
  },
  {
    id: 'tactile',
    label: 'Táctil completo',
    description: 'Física de papel, deshoje y micro-pop de chincheta.',
  },
  {
    id: 'reduced',
    label: 'Reducido',
    description: 'Solo crossfade limpio sin traslaciones ni rotaciones.',
  },
];

export function getMotionProfile(intensity = 'tactile') {
  const isReduced = intensity === 'reduced';
  const isSoft = intensity === 'soft';

  return {
    intensity,
    isReduced,
    isSoft,

    // Shared-element & modal surface transition
    editorial: isReduced
      ? { duration: 0.16, ease: 'easeOut' }
      : { duration: isSoft ? 0.3 : 0.28, ease: EDITORIAL_EASE },

    // Layout reflow (WeekView reorder, filter stagger)
    layout: isReduced
      ? { duration: 0.16, ease: 'easeOut' }
      : {
          type: 'spring',
          stiffness: isSoft ? 300 : 380,
          damping: isSoft ? 34 : 32,
          mass: 0.85,
        },

    // Micro-pop for gold pin ✦ and checkmarks
    pinPop: isReduced
      ? { duration: 0.16 }
      : {
          type: 'spring',
          stiffness: isSoft ? 420 : 520,
          damping: isSoft ? 28 : 24,
        },

    // TearSheet page fall variants (Calendar month change)
    tearSheetVariants: {
      enter: (dir) =>
        isReduced
          ? { opacity: 0 }
          : {
              opacity: 0,
              y: isSoft ? 12 : 18,
              scale: isSoft ? 0.99 : 0.985,
              rotateZ: dir >= 0 ? -0.4 : 0.4,
            },
      center: {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateZ: 0,
        transition: isReduced
          ? { duration: 0.18, ease: 'easeOut' }
          : { duration: isSoft ? 0.34 : 0.38, ease: EDITORIAL_EASE },
      },
      exit: (dir) =>
        isReduced
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              opacity: 0,
              y: isSoft ? 28 : 54,
              x: dir >= 0 ? (isSoft ? -18 : -44) : isSoft ? 18 : 44,
              rotateZ: dir >= 0 ? (isSoft ? -2 : -5) : isSoft ? 2 : 5,
              scale: 0.97,
              transition: { duration: isSoft ? 0.28 : 0.34, ease: TACTILE_EASE },
            },
    },

    // Stagger list container & children ("Hoy" panel & filters)
    listContainer: {
      hidden: { opacity: 0 },
      visible: {
        opacity: 1,
        transition: isReduced
          ? { duration: 0.16 }
          : { staggerChildren: isSoft ? 0.03 : 0.04, delayChildren: 0.02 },
      },
    },

    listItem: {
      hidden: isReduced ? { opacity: 0 } : { opacity: 0, y: isSoft ? 6 : 10 },
      visible: {
        opacity: 1,
        y: 0,
        transition: isReduced
          ? { duration: 0.16 }
          : { duration: 0.24, ease: EDITORIAL_EASE },
      },
      exit: isReduced
        ? { opacity: 0, transition: { duration: 0.14 } }
        : { opacity: 0, y: -6, transition: { duration: 0.18 } },
    },

    // Modal / DayZoom glass overlay
    backdrop: {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.2 } },
      exit: { opacity: 0, transition: { duration: 0.18 } },
    },

    modalCard: {
      initial: isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 },
      animate: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: isReduced
          ? { duration: 0.18 }
          : { duration: isSoft ? 0.3 : 0.28, ease: EDITORIAL_EASE },
      },
      exit: isReduced
        ? { opacity: 0, transition: { duration: 0.15 } }
        : { opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.2 } },
    },
  };
}
