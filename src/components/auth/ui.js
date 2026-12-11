"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Check,
  X,
  AlertCircle,
  Eye,
  EyeOff,
  ChevronDown,
  MailCheck,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";

// ---------------------------------------------------------------------------
// AuthShell — split-screen layout shared by /login and /signup. On desktop
// the left half is a full-bleed brand panel; the right half holds the form.
// On mobile the brand panel collapses to a compact header so the form stays
// front and center.
// ---------------------------------------------------------------------------

function BrandPanel({ cta, ctaHref }) {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-10 text-white lg:flex xl:p-14">
      {/* Decorative glow — pure CSS, no extra assets */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-700/60 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl"
      />

      <Link href="/" className="relative flex items-center gap-3">
        <span className="rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/20">
          <BrandMark size="lg" />
        </span>
        <span className="font-display text-lg font-semibold leading-tight">
          Explore
          <br />
          FUNAAB
        </span>
      </Link>

      <div className="relative">
        <p className="font-hand text-3xl text-accent-400">One campus. Everything in it.</p>
        <h2 className="mt-4 max-w-md font-display text-4xl font-semibold leading-tight">
          The student super-app for FUNAAB life.
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">
          Timetables, course materials, events, marketplace and campus places — everything a FUNAAB
          student needs, in one place.
        </p>
      </div>

      {cta && (
        <p className="relative text-sm text-white/60">
          {cta}{" "}
          <Link href={ctaHref} className="font-medium text-accent-400 hover:text-accent-500">
            {cta === "New to Explore FUNAAB?" ? "Create an account" : "Log in"}
          </Link>
        </p>
      )}
    </div>
  );
}

function MobileBrandHeader() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <BrandMark size="lg" />
      <span className="font-display text-sm font-semibold leading-tight text-ink">
        Explore
        <br />
        FUNAAB
      </span>
    </Link>
  );
}

const WARMUP_KEY = "ef_api_warmed_at";
const WARMUP_INTERVAL_MS = 10 * 60 * 1000;

const ALLOWED_VERCEL_HOSTS = new Set([
  "explorefunaab.vercel.app",
  "explorefunaab-samayodelejamb-7710s-projects.vercel.app",
  "explorefunaab-git-main-samayodelejamb-7710s-projects.vercel.app",
]);

export function AuthShell({ title, subtitle, cta, ctaHref, children }) {
  const [previewRedirectHref, setPreviewRedirectHref] = useState(null);

  useEffect(() => {
    try {
      const { hostname, pathname, search } = window.location;
      if (hostname.endsWith(".vercel.app") && !ALLOWED_VERCEL_HOSTS.has(hostname)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreviewRedirectHref(`https://explorefunaab.vercel.app${pathname}${search}`);
      }
    } catch {
      // Ignore location read errors cleanly.
    }
    try {
      const last = Number(sessionStorage.getItem(WARMUP_KEY) || "0");
      if (Date.now() - last < WARMUP_INTERVAL_MS) return;
      sessionStorage.setItem(WARMUP_KEY, String(Date.now()));
    } catch {
      // sessionStorage may be blocked in restricted contexts; still warm gently once per mount
    }
    fetch("/api/warmup", { cache: "no-store" }).catch(() => {});
  }, []);

  return (
    <main className="grid min-h-screen bg-bg lg:grid-cols-2">
      <BrandPanel cta={cta} ctaHref={ctaHref} />

      {/* Form half */}
      <div className="flex min-h-screen flex-col px-5 py-8 sm:px-10 lg:min-h-0 lg:justify-center">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-2">
            <div className="lg:hidden">
              <MobileBrandHeader />
            </div>
            <div className="ml-auto flex items-center gap-3">
              {cta && (
                <p className="text-sm text-ink-faint lg:hidden">
                  {cta}{" "}
                  <Link href={ctaHref} className="font-medium text-brand-600 hover:text-brand-700">
                    {cta === "New to Explore FUNAAB?" ? "Sign up" : "Log in"}
                  </Link>
                </p>
              )}
              <ThemeToggle />
            </div>
          </div>

          <div className="mt-8 lg:mt-0">
            <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
            <p className="mt-1.5 text-sm text-ink-soft">{subtitle}</p>
          </div>

          <div className="mt-6">
            {previewRedirectHref && (
              <div className="mb-4 rounded-xl border border-amber-500/35 bg-tagyellow-bg p-3 text-xs leading-relaxed text-tagyellow-text">
                You&apos;re viewing a temporary Vercel deployment URL where login isn&apos;t allowlisted.{" "}
                <a href={previewRedirectHref} className="font-semibold underline">
                  Open explorefunaab.vercel.app to sign in →
                </a>
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Fields
// ---------------------------------------------------------------------------

const inputBase =
  "w-full rounded-xl border bg-surface py-2.5 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:ring-4 transition";

function fieldStateClasses(error) {
  return error
    ? "border-red-300 focus:border-red-500 focus:ring-red-100"
    : "border-line focus:border-brand-500 focus:ring-brand-100";
}

export function TextField({
  id,
  label,
  hint,
  error,
  icon: Icon,
  trailing,
  className = "",
  inputClassName = "",
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          className={`${inputBase} ${fieldStateClasses(error)} ${Icon ? "pl-10" : "pl-3.5"} ${
            trailing ? "pr-11" : "pr-3.5"
          } ${inputClassName}`}
          {...props}
        />
        {trailing && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">{trailing}</div>
        )}
      </div>
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="text-xs text-ink-faint">{hint}</p>
      )}
    </div>
  );
}

export function SelectField({ id, label, error, hint, className = "", children, ...props }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink-soft">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          className={`${inputBase} ${fieldStateClasses(error)} appearance-none pl-3.5 pr-10`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
      </div>
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="text-xs text-ink-faint">{hint}</p>
      )}
    </div>
  );
}

export function PasswordField({ id, label, error, hint, value, onChange, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      id={id}
      label={label}
      error={error}
      hint={hint}
      type={show ? "text" : "password"}
      value={value}
      onChange={onChange}
      trailing={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="rounded-md p-1 text-ink-faint transition hover:bg-bg hover:text-ink-soft focus:outline-none"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// PasswordStrength — live checklist matching backend password rules.
// ---------------------------------------------------------------------------

const STRENGTH_RULES = [
  { key: "len", label: "6+ characters", test: (v) => v.length >= 6 },
  { key: "notnum", label: "Not all numbers", test: (v) => v.length > 0 && !/^\d+$/.test(v) },
  {
    key: "uncommon",
    label: "Not a common password",
    test: (v) =>
      v.length > 0 &&
      !["password", "123456", "12345678", "qwerty", "letmein", "abc123", "iloveyou"].includes(
        v.toLowerCase()
      ),
  },
];

export function PasswordStrength({ value }) {
  const results = STRENGTH_RULES.map((r) => ({ ...r, pass: r.test(value) }));
  const passedCount = results.filter((r) => r.pass).length;
  const barColor = passedCount <= 1 ? "bg-red-400" : passedCount === 2 ? "bg-amber-400" : "bg-brand-500";

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i < passedCount ? barColor : "bg-line"
            }`}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-1">
        {results.map((r) => (
          <li key={r.key} className="flex items-center gap-1.5 text-xs">
            {r.pass ? (
              <Check className="h-3.5 w-3.5 text-brand-600" />
            ) : (
              <X className="h-3.5 w-3.5 text-ink-faint" />
            )}
            <span className={r.pass ? "text-ink-soft" : "text-ink-faint"}>{r.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Buttons & feedback
// ---------------------------------------------------------------------------

export function PrimaryButton({ loading, loadingLabel, children, className = "", ...props }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={`relative flex items-center justify-center rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      <span className={loading ? "opacity-0" : "opacity-100"}>{children}</span>
      {loading && (
        <span
          aria-label={loadingLabel}
          className="absolute inset-0 flex items-center justify-center gap-2"
        >
          <Spinner /> {loadingLabel}
        </span>
      )}
    </button>
  );
}

export function Spinner({ className = "h-4 w-4" }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path
        d="M22 12a10 10 0 0 0-10-10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-tagred-bg bg-tagred-bg/60 p-3"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-tagred-text" />
      <p className="text-sm text-tagred-text">{message}</p>
    </div>
  );
}

export function EmailVerificationStep({ email, onboarding = null, onVerified, onBack }) {
  const { verifyEmailOtp, resendVerificationOtp } = useAuth();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setNotice("");
    setLoading(true);
    const res = await verifyEmailOtp({ email, otp, onboarding });
    setLoading(false);
    if (!res.success) {
      setError(res.error);
      return;
    }
    onVerified?.(res.account);
  }

  async function handleResend() {
    setError(null);
    setNotice("");
    setResending(true);
    const res = await resendVerificationOtp(email);
    setResending(false);
    if (!res.success) {
      setError(res.error || "Could not resend verification code.");
      return;
    }
    setNotice(`A new verification code was sent to ${email}.`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <div className="text-sm">
          <p className="font-semibold text-ink">Check your email for a 6-digit code</p>
          <p className="mt-0.5 text-xs text-ink-soft">
            We sent a verification code to <span className="font-medium text-ink">{email}</span>.
          </p>
        </div>
      </div>

      <TextField
        id="verification-otp"
        label="Verification code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required
        autoFocus
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder="123456"
      />

      {notice && (
        <p className="rounded-xl border border-taggreen-bg bg-taggreen-bg/60 px-3 py-2 text-xs font-medium text-taggreen-text">
          {notice}
        </p>
      )}

      <ErrorAlert message={error} />

      <PrimaryButton loading={loading} loadingLabel="Verifying…">
        <span className="flex items-center gap-2">
          Verify & Continue <ArrowRight className="h-4 w-4" />
        </span>
      </PrimaryButton>

      <div className="flex items-center justify-between pt-1 text-xs">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="font-semibold text-brand-700 hover:underline disabled:opacity-50"
        >
          {resending ? "Sending…" : "Resend code"}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 font-medium text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Change email
          </button>
        )}
      </div>
    </form>
  );
}
