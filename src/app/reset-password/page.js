"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  AuthShell,
  PasswordField,
  PasswordStrength,
  PrimaryButton,
  ErrorAlert,
} from "@/components/auth/ui";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();

  const token = searchParams.get("token") || "";
  const linkError = searchParams.get("error");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const mismatch = confirmPassword.length > 0 && confirmPassword !== password;

  async function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }
    setError(null);
    setLoading(true);

    const res = await resetPassword({ token, newPassword: password });
    setLoading(false);

    if (!res.success) {
      setError(res.error);
      return;
    }
    setDone(true);
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter a strong new password for your Explore FUNAAB account."
      cta="Remembered it?"
      ctaHref="/login"
    >
      {done ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-2xl border border-taggreen-bg bg-taggreen-bg/50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-taggreen-text" />
            <div>
              <p className="text-sm font-medium text-ink">Your password has been updated.</p>
              <p className="mt-1 text-xs text-ink-soft">You can now log in with your new password.</p>
            </div>
          </div>

          <Link
            href="/login"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Continue to log in <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : !token || linkError ? (
        <div className="flex flex-col gap-4">
          <ErrorAlert
            message={
              linkError === "INVALID_TOKEN"
                ? "This password reset link is invalid or has expired."
                : "Missing or invalid password reset link. Please request a new one."
            }
          />
          <Link
            href="/forgot-password"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Request a new reset link <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <PasswordField
                id="new-password"
                label="New password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a new password"
              />
              <PasswordStrength value={password} />
            </div>

            <PasswordField
              id="confirm-password"
              label="Confirm new password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your new password"
              error={mismatch ? "Passwords don't match." : undefined}
            />

            <ErrorAlert message={error} />

            <PrimaryButton loading={loading} loadingLabel="Updating password…" className="mt-1">
              <span className="flex items-center gap-2">
                Reset password <ArrowRight className="h-4 w-4" />
              </span>
            </PrimaryButton>
          </form>

          <Link
            href="/login"
            className="mt-4 flex items-center justify-center gap-1.5 text-sm font-medium text-ink-soft hover:text-brand-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to log in
          </Link>
        </>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
