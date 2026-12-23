"use client";

import React from "react";
import { motion } from "motion/react";
import { MOTION_TRANSITIONS } from "@/lib/motion/presets";

/**
 * Iconic geometric M-ribbon brand vector mark.
 */
export function StudioLogoVector({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="myntra-ribbon-a" x1="4" y1="8" x2="20" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF3F6C" />
          <stop offset="1" stopColor="#FF6B4A" />
        </linearGradient>
        <linearGradient id="myntra-ribbon-b" x1="36" y1="8" x2="20" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF3F6C" />
          <stop offset="1" stopColor="#D81B60" />
        </linearGradient>
      </defs>
      <path
        d="M5 31L12.5 9.5C13.1 7.8 15.4 7.7 16.2 9.3L20 17.5L15.2 27.5L10.2 17.2L8.4 31H5Z"
        fill="url(#myntra-ribbon-a)"
      />
      <path
        d="M35 31L27.5 9.5C26.9 7.8 24.6 7.7 23.8 9.3L16 25.5L20 31L29.8 17.2L31.6 31H35Z"
        fill="url(#myntra-ribbon-b)"
      />
    </svg>
  );
}

/**
 * Fluid animated tailoring contour lines for the editorial hero backdrop.
 */
export function AtelierThreadVector({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <motion.path
        d="M-20 210 C 90 120, 190 250, 310 140 C 420 40, 520 170, 620 80"
        stroke="#FF3F6C"
        strokeOpacity="0.16"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M-10 165 C 120 75, 240 210, 360 105 C 460 20, 540 120, 620 45"
        stroke="#282C3F"
        strokeOpacity="0.10"
        strokeWidth="1.25"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.4, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/**
 * Animated measuring tape & garment silhouette vector for Size & Fit Confidence.
 */
export function FitTapeVector({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d="M15 11L10 16V22L14 21V37H34V21L38 22V16L33 11L28 13C25.5 14 22.5 14 20 13L15 11Z"
        stroke="#282C3F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M14 24H34"
        stroke="#FF3F6C"
        strokeWidth="1.75"
        strokeDasharray="3 3"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      />
      <motion.circle
        cx="24"
        cy="24"
        r="2.5"
        fill="#FF3F6C"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={MOTION_TRANSITIONS.gentleSpring}
      />
    </svg>
  );
}

/**
 * Animated pairing thread connecting outfit slots in the Lookbook Studio.
 */
export function LookbookConnectorVector({ activeCount }: { activeCount: number }) {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      <svg viewBox="0 0 120 16" fill="none" className="h-4 w-28">
        <path
          d="M6 8H114"
          stroke="#EAEAEC"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <motion.path
          d="M6 8H114"
          stroke="#FF3F6C"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.min(1, activeCount / 4) }}
          transition={MOTION_TRANSITIONS.gentleSpring}
        />
        {[6, 42, 78, 114].map((cx, idx) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy={8}
            r={idx < activeCount ? 4 : 3}
            fill={idx < activeCount ? "#FF3F6C" : "#D4D5D9"}
            animate={{ scale: idx < activeCount ? 1.1 : 1 }}
            transition={MOTION_TRANSITIONS.snappySpring}
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * Fluid animated confirmation seal vector for reserved orders.
 */
export function ConfirmedSealVector({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <motion.circle
        cx="28"
        cy="28"
        r="24"
        fill="#E6F7F3"
        stroke="#03A685"
        strokeWidth="2"
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={MOTION_TRANSITIONS.gentleSpring}
      />
      <motion.path
        d="M18 28.5L24.5 35L38 21.5"
        stroke="#03A685"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}
