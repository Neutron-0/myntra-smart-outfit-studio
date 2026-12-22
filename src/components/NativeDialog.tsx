"use client";

import React, { useEffect, useRef } from "react";

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  variant?: "modal" | "drawer-right" | "drawer-left";
  className?: string;
  children: React.ReactNode;
}

/**
 * Accessible native HTML <dialog> wrapper using showModal() for top-layer rendering,
 * inert background, Esc dismissal, focus return, and pointer-based light-dismiss.
 */
export function NativeDialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  variant = "modal",
  className = "",
  children,
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = ref.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const variantClass =
    variant === "drawer-right"
      ? "drawer-right"
      : variant === "drawer-left"
      ? "drawer-left"
      : "";

  return (
    <dialog
      ref={ref}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className={`${variantClass} ${className}`}
    >
      {open ? children : null}
    </dialog>
  );
}
