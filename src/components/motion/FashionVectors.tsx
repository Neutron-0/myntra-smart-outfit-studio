"use client";

import React from "react";
import { motion } from "motion/react";
import { MOTION_TRANSITIONS } from "@/lib/motion/presets";

/**
 * Authentic 4-color folded-ribbon M brand mark inspired by Myntra's multi-color identity
 * (Coral Orange #F16565, Warm Amber #FD9F28, Magenta Pink #FF3F6C, Deep Crimson #E72744).
 */
export function StudioLogoVector({ className = "h-9 w-11" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left outer fold — Coral / Tangerine */}
      <path
        d="M4 30.5L11.8 6.8C12.6 4.4 15.8 4.2 16.9 6.5L21.5 16.5L15.4 26.8L11.2 17.5L8.6 30.5H4Z"
        fill="#F16565"
      />
      {/* Left inner fold — Warm Amber Gold */}
      <path
        d="M15.4 26.8L21.5 16.5L24.5 23.2L19.6 30.5H13.8L15.4 26.8Z"
        fill="#FD9F28"
      />
      {/* Right inner fold — Myntra Magenta Pink */}
      <path
        d="M32.6 26.8L26.5 16.5L21.5 26.8L24.5 30.5H30.4L32.6 26.8Z"
        fill="#FF3F6C"
      />
      {/* Right outer fold — Deep Crimson */}
      <path
        d="M44 30.5L36.2 6.8C35.4 4.4 32.2 4.2 31.1 6.5L24 21.8L29.6 29.8L36.8 17.5L39.4 30.5H44Z"
        fill="#E72744"
      />
    </svg>
  );
}

/**
 * 4-color Myntra ribbon accent bar for editorial campaign sections.
 */
export function MyntraRibbonBar({ className = "h-[3px] w-24" }: { className?: string }) {
  return (
    <div
      className={`rounded-full bg-gradient-to-r from-[#F26A10] via-[#FD9F28] via-50% to-[#FF3F6C] ${className}`}
      aria-hidden="true"
    />
  );
}

/**
 * Fluid animated multi-color tailoring contour lines for the editorial masthead.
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
        stroke="#FD9F28"
        strokeOpacity="0.22"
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
        fill="#FD9F28"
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
        <defs>
          <linearGradient id="lookbook-thread-grad" x1="6" y1="8" x2="114" y2="8" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F26A10" />
            <stop offset="0.5" stopColor="#FD9F28" />
            <stop offset="1" stopColor="#FF3F6C" />
          </linearGradient>
        </defs>
        <path
          d="M6 8H114"
          stroke="#EAEAEC"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <motion.path
          d="M6 8H114"
          stroke="url(#lookbook-thread-grad)"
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
        fill="#E8F6F5"
        stroke="#14958F"
        strokeWidth="2"
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={MOTION_TRANSITIONS.gentleSpring}
      />
      <motion.path
        d="M18 28.5L24.5 35L38 21.5"
        stroke="#14958F"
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
