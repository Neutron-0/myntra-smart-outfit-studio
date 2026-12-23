"use client";

import React, { useId, useState } from "react";
import { AlertCircle, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
        const errMsg =
          typeof data?.error === "string"
            ? data.error
            : data?.error?.message;
        setErrorMsg(errMsg || "Authentication failed.");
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
    <Dialog open={isAuthModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogContent className="w-full max-w-md sm:max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <DialogHeader className="border-b border-[#EAEAEC] pb-4 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#FF3F6C]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold text-[#282C3F]">
                {user
                  ? "Account Profile"
                  : !authConfigured
                  ? "Guest Demo Mode"
                  : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#686B78]">
                Sync your fit profile, saved outfits &amp; orders
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {!authConfigured ? (
          <div className="mt-2 space-y-4">
            <div className="rounded-sm border border-[#EAEAEC] bg-[#FAFAFB] p-4 text-xs text-[#282C3F] space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-[#282C3F]">
                <User className="h-4 w-4 shrink-0 text-[#FF3F6C]" />
                <span>Guest Demo Mode Active</span>
              </div>
              <p className="text-[#535766] leading-relaxed">
                No sign-in is required for this hackathon demonstration. Your
                Fit Profile, Lookbook outfits, Shopping Bag, Mock Orders, Fit
                Feedback, and Store Insights are saved locally in this browser.
              </p>
              <p className="text-[11px] text-[#686B78]">
                Cloud account sync requires Supabase credentials in{" "}
                <code className="font-mono">.env.local</code>, which are
                optional.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  setFitModalOpen(true);
                }}
                className="flex-1 rounded-xs bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
              >
                Open Fit Profile
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAuthModalOpen(false)}
                className="flex-1 rounded-xs border-[#D4D5D9] text-xs font-extrabold uppercase tracking-wider text-[#282C3F]"
              >
                Continue Browsing
              </Button>
            </div>
          </div>
        ) : user ? (
          <div className="mt-2 space-y-4">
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
            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              disabled={loading}
              className="w-full border-[#D4D5D9] text-xs font-extrabold uppercase tracking-wider text-[#282C3F]"
            >
              <LogOut className="h-4 w-4" />
              {loading ? "Signing out..." : "Sign Out"}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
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
                <Label
                  htmlFor={nameId}
                  className="text-xs font-bold uppercase tracking-wide text-[#535766]"
                >
                  Full Name
                </Label>
                <Input
                  id={nameId}
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  minLength={2}
                  className="mt-1.5"
                />
              </div>
            )}

            <div>
              <Label
                htmlFor={emailId}
                className="text-xs font-bold uppercase tracking-wide text-[#535766]"
              >
                Email
              </Label>
              <Input
                id={emailId}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1.5"
              />
            </div>

            <div>
              <Label
                htmlFor={passwordId}
                className="text-xs font-bold uppercase tracking-wide text-[#535766]"
              >
                Password
              </Label>
              <Input
                id={passwordId}
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="mt-1.5"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FF3F6C] text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E62E5A]"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : "Create Account"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
