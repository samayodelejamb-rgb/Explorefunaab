"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowRight, ArrowLeft, MailCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { AuthShell, TextField, PrimaryButton, ErrorAlert } from "@/components/auth/ui";

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // { message } once the mock reset "sends"
  const [result, setResult] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    requestPasswordReset(email).then((res) => {
      setLoading(false);
      if (!res.success) {
        setError(res.error);
        return;
      }
      setResult(res);
    });
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email and we'll send reset instructions."
      cta="Remembered it?"
      ctaHref="/login"
    >
      {result ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-2xl border border-taggreen-bg bg-taggreen-bg/50 p-4">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-taggreen-text" />
            <div>
              <p className="text-sm font-medium text-ink">{result.message}</p>
              <p className="mt-1 text-xs text-ink-soft">
                Didn&apos;t get it? Check your spam folder, or try again in a few minutes.
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Back to log in <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <TextField
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@funaab.edu.ng"
            />

            <ErrorAlert message={error} />

            <PrimaryButton loading={loading} loadingLabel="Sending…" className="mt-1">
              <span className="flex items-center gap-2">
                Send reset instructions <ArrowRight className="h-4 w-4" />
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
