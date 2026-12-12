"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  AuthShell,
  TextField,
  PasswordField,
  PrimaryButton,
  ErrorAlert,
  EmailVerificationStep,
} from "@/components/auth/ui";

const ROLE_HOME = {
  student: "/",
  business: "/business",
  course_rep: "/course-rep",
  college_president: "/college-president",
  admin: "/admin",
};

// The ?next= handling lives in its own component because useSearchParams()
// forces the page dynamic during static prerendering — a Suspense boundary
// is the documented fix (nextjs.org/docs/messages/use-search-params-suspense).
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  // Where to go after a successful login: the ?next= destination set by
  // the auth gate (so a redirect-interrupted deep link is not lost),
  // falling back to the role's home. Only same-origin paths are honored —
  // an absolute URL here would be an open redirect.
  const next = searchParams.get("next");
  const nextDestination = next?.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    login({ email, password })
      .then((result) => {
        setLoading(false);

        if (!result.success) {
          if (result.requiresVerification) {
            setPendingVerifyEmail(result.email);
            return;
          }
          setError(result.error);
          return;
        }

        router.push(nextDestination ?? ROLE_HOME[result.account.role] ?? "/");
      })
      .catch((err) => {
        setLoading(false);
        setError(err?.message || "Could not log in. Please try again.");
      });
  }

  return (
    <AuthShell
      title={pendingVerifyEmail ? "Verify your email" : "Welcome back"}
      subtitle={
        pendingVerifyEmail
          ? "Enter the 6-digit code sent to your inbox to finish signing in."
          : "Log in to your Explore FUNAAB account"
      }
      cta="New to Explore FUNAAB?"
      ctaHref="/signup"
    >
      {pendingVerifyEmail ? (
        <EmailVerificationStep
          email={pendingVerifyEmail}
          onVerified={(account) => router.push(nextDestination ?? ROLE_HOME[account.role] ?? "/")}
          onBack={() => setPendingVerifyEmail(null)}
        />
      ) : (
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

        <div className="flex flex-col gap-1">
          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Link
            href="/forgot-password"
            className="self-end text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            Forgot password?
          </Link>
        </div>

        <ErrorAlert message={error} />

        <PrimaryButton loading={loading} loadingLabel="Logging in…" className="mt-1">
          <span className="flex items-center gap-2">
            Log in <ArrowRight className="h-4 w-4" />
          </span>
        </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
