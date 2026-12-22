"use client";

import React from "react";
import { MotionConfig, motion } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  MOTION_TRANSITIONS,
  fadeUpVariants,
  staggerContainerVariants,
} from "@/lib/motion/presets";

/**
 * Global Motion + Tooltip provider respecting user reduced-motion preferences.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={MOTION_TRANSITIONS.standard}>
      <TooltipProvider delay={200}>{children}</TooltipProvider>
    </MotionConfig>
  );
}

/**
 * Subtle editorial section reveal for below-the-fold merchandising bands.
 */
export function EditorialReveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={fadeUpVariants}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated numerical counter / price transition wrapper.
 */
export function AnimatedValue({
  valueKey,
  children,
  className,
}: {
  valueKey: string | number;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.span
      key={valueKey}
      initial={{ opacity: 0.55, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={MOTION_TRANSITIONS.fast}
      className={className}
    >
      {children}
    </motion.span>
  );
}

export { staggerContainerVariants, fadeUpVariants };
