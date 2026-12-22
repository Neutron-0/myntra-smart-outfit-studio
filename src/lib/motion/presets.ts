import type { Transition, Variants } from "motion/react";

/**
 * Centralized Motion for React tokens for Myntra Studio.
 * All durations and springs are tuned for crisp fashion-commerce interactions
 * and automatically respect <MotionConfig reducedMotion="user">.
 */
export const MOTION_TRANSITIONS = {
  fast: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } satisfies Transition,
  standard: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } satisfies Transition,
  gentleSpring: {
    type: "spring",
    stiffness: 340,
    damping: 30,
    mass: 0.9,
  } satisfies Transition,
  snappySpring: {
    type: "spring",
    stiffness: 460,
    damping: 34,
  } satisfies Transition,
  layout: {
    type: "spring",
    stiffness: 380,
    damping: 32,
  } satisfies Transition,
} as const;

export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: MOTION_TRANSITIONS.standard,
  },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

export const slotPopVariants: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 6 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: MOTION_TRANSITIONS.gentleSpring,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -4,
    transition: MOTION_TRANSITIONS.fast,
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: MOTION_TRANSITIONS.standard,
  },
  exit: {
    opacity: 0,
    x: 16,
    transition: MOTION_TRANSITIONS.fast,
  },
};
