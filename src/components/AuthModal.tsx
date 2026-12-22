"use client";

import React, { useId, useState } from "react";
import { AlertCircle, LogOut, User, X } from "lucide-react";
import { NativeDialog } from "./NativeDialog";
import { useStore } from "@/context/StoreContext";

export function AuthModal() {
  const {
    user,
    authConfigured,
    refreshSession,
    isAuthModalOpen,
    setAuthModalOpen,
    setFitModalOpen,
    showToast,
  } = useStore();

  const titleId = useId();
  const emailId = useId();
  const passwordId = useId();
  const nameId = useId();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login" ? { email, password } : { email, password, displayName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Authentication failed.");
        return;
      }

      await refreshSession();
      showToast(
        mode === "login"
          ? "Signed in to your Myntra Studio account"
          : "Account created! Check email if confirmation is enabled."
      );
      setAuthModalOpen(false);
    } catch {
      setErrorMsg("Network error while contacting authentication server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refreshSession();
      showToast("Signed out");
      setAuthModalOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <NativeDialog
      open={isAuthModalOpen}
      onClose={() => setAuthModalOpen(false)}
      ariaLabelledBy={titleId}
      className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between border-b border-[#EAEAEC] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#FF3F6C]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 id={titleId} className="text-lg font-extrabold text-[#282C3F]">
              {user ? "Account Profile" : mode === "login" ? "Sign In" : "Create Account"}
            </h1>
            <p className="text-xs text-[#686B78]">
              Sync your fit profile, saved outfits &amp; orders
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close account dialog"
          className="rounded-lg p-1.5 text-[#535766] hover:bg-[#F5F5F6]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!authConfigured ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-[#03A685]/30 bg-[#F4FBF9] p-4 text-xs text-[#282C3F] space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-[#03A685]">
              <User className="h-4 w-4 shrink-0" />
              <span>Guest Demo Mode Active</span>
            </div>
            <p className="text-[#535766] leading-relaxed">
              No sign-in is required for this hackathon demonstration. Your Fit
              Profile, Lookbook outfits, Shopping Bag, Mock Orders, Fit Feedback,
              and Store Insights are saved locally in this browser.
            </p>
            <p className="text-[11px] text-[#686B78]">
              Cloud account sync requires Supabase credentials in{" "}
              <code className="font-mono">.env.local</code>, which are optional.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthModalOpen(false);
                setFitModalOpen(true);
              }}
              className="flex-1 rounded-lg bg-[#03A685] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#028D71]"
            >
              Open Fit Profile
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="flex-1 rounded-lg border border-[#D4D5D9] py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6]"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      ) : user ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-[#EAEAEC] bg-[#FAFAFB] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#686B78]">
              Signed In As
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#282C3F]">
              {user.displayName || user.email}
            </p>
            {user.displayName && user.email && (
              <p className="text-xs text-[#535766]">{user.email}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D4D5D9] py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#282C3F] hover:bg-[#F5F5F6]"
          >
            <LogOut className="h-4 w-4" />
            {loading ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 rounded-lg bg-[#F5F5F6] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`rounded-md py-1.5 text-xs font-bold transition ${
                mode === "login"
                  ? "bg-white text-[#282C3F] shadow-xs"
                  : "text-[#535766]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
              }}
              className={`rounded-md py-1.5 text-xs font-bold transition ${
                mode === "signup"
                  ? "bg-white text-[#282C3F] shadow-xs"
                  : "text-[#535766]"
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs font-semibold text-[#991B1B]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === "signup" && (
            <div>
              <label
                htmlFor={nameId}
                className="block text-xs font-bold uppercase tracking-wide text-[#535766]"
              >
                Full Name
              </label>
              <input
                id={nameId}
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                minLength={2}
                className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2.5 text-sm text-[#282C3F]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor={emailId}
              className="block text-xs font-bold uppercase tracking-wide text-[#535766]"
            >
              Email Address
            </label>
            <input
              id={emailId}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2.5 text-sm text-[#282C3F]"
            />
          </div>

          <div>
            <label
              htmlFor={passwordId}
              className="block text-xs font-bold uppercase tracking-wide text-[#535766]"
            >
              Password
            </label>
            <input
              id={passwordId}
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1.5 w-full rounded-lg border border-[#D4D5D9] px-3 py-2.5 text-sm text-[#282C3F]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#FF3F6C] py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E62E5A] disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>
      )}
    </NativeDialog>
  );
}
