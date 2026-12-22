"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface UIContextValue {
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  isWishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  isFitModalOpen: boolean;
  setFitModalOpen: (open: boolean) => void;
  isStylistOpen: boolean;
  setStylistOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const UIContext = createContext<UIContextValue | null>(null);

/**
 * Isolated ephemeral UI state (drawers, modals, toast notifications)
 * with timeout cleanup to prevent leaked timers or unnecessary domain rerenders.
 */
export function UIProvider({ children }: { children: React.ReactNode }) {
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isWishlistOpen, setWishlistOpen] = useState(false);
  const [isFitModalOpen, setFitModalOpen] = useState(false);
  const [isStylistOpen, setStylistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  const value = useMemo<UIContextValue>(
    () => ({
      isAuthModalOpen,
      setAuthModalOpen,
      isCartOpen,
      setCartOpen,
      isWishlistOpen,
      setWishlistOpen,
      isFitModalOpen,
      setFitModalOpen,
      isStylistOpen,
      setStylistOpen,
      toast,
      showToast,
    }),
    [
      isAuthModalOpen,
      isCartOpen,
      isWishlistOpen,
      isFitModalOpen,
      isStylistOpen,
      toast,
      showToast,
    ]
  );

  return (
    <UIContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="sr-only">
        {toast ?? ""}
      </div>
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 rounded-lg bg-[#282C3F] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) {
    throw new Error("useUI must be used inside UIProvider");
  }
  return ctx;
}
