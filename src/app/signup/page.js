"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserRound,
  Mail,
  MailCheck,
  ArrowRight,
  Store,
  Crown,
  GraduationCap,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";
import { colleges, levels } from "@/lib/mock-data";
import {
  AuthShell,
  TextField,
  SelectField,
  PasswordField,
  PasswordStrength,
  PrimaryButton,
  ErrorAlert,
  EmailVerificationStep,
} from "@/components/auth/ui";

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [college, setCollege] = useState(colleges[0].id);
  const [department, setDepartment] = useState(colleges[0].departments[0]);
  const [level, setLevel] = useState(levels[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingVerify, setPendingVerify] = useState(null);

  const selectedCollege = colleges.find((c) => c.id === college);
  const emailsMismatch = confirmEmail.length > 0 && confirmEmail !== email;

  function handleCollegeChange(id) {
    setCollege(id);
    const next = colleges.find((c) => c.id === id);
    setDepartment(next?.departments[0] ?? "");
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    signup({ name, email, confirmEmail, password, role: "student", college, department, level }).then(
      (result) => {
        setLoading(false);
        if (!result.success) {
          setError(result.error);
          return;
        }
        if (result.requiresVerification) {
          setPendingVerify({ email: result.email, onboarding: result.pendingOnboarding });
          return;
        }
        router.push("/");
      }
    );
  }

  return (
    <AuthShell
      title={pendingVerify ? "Verify your email" : "Create your account"}
      subtitle={
        pendingVerify
          ? "Enter the 6-digit code we sent to finish setting up your account."
          : "Join FUNAAB's student super-app — it takes under a minute."
      }
      cta="Already have an account?"
      ctaHref="/login"
    >
      {pendingVerify ? (
        <EmailVerificationStep
          email={pendingVerify.email}
          onboarding={pendingVerify.onboarding}
          onVerified={() => router.push("/")}
          onBack={() => setPendingVerify(null)}
        />
      ) : (
        <>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* --- Account details --- */}
        <section className="flex flex-col gap-4">
          <TextField
            id="name"
            label="Full name"
            required
            icon={UserRound}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Kehinde Adewale"
          />

          <TextField
            id="email"
            label="Email"
            type="email"
            required
            icon={Mail}
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@funaab.edu.ng"
          />

          <TextField
            id="confirmEmail"
            label="Confirm email"
            type="email"
            required
            icon={MailCheck}
            autoComplete="email"
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder="you@funaab.edu.ng"
            error={emailsMismatch ? "Emails don't match." : undefined}
          />
        </section>

        {/* --- School details --- */}
        <fieldset className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">
            School details
          </legend>

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              id="college"
              label="College"
              value={college}
              onChange={(e) => handleCollegeChange(e.target.value)}
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </SelectField>

            <SelectField
              id="level"
              label="Level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </SelectField>
          </div>

          <SelectField
            id="department"
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            hint={selectedCollege?.name}
          >
            {selectedCollege?.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </SelectField>
        </fieldset>

        {/* --- Security --- */}
        <section className="flex flex-col gap-3">
          <PasswordField
            id="password"
            label="Password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
          />
          <PasswordStrength value={password} />
        </section>

        <ErrorAlert message={error} />

        <PrimaryButton loading={loading} loadingLabel="Creating account…" className="mt-1">
          <span className="flex items-center gap-2">
            Create account <ArrowRight className="h-4 w-4" />
          </span>
        </PrimaryButton>
        <p className="text-center text-xs text-ink-faint">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-medium text-brand-700 hover:underline">
            Terms of Use
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-medium text-brand-700 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </form>

      <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-dashed border-line p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">
          Own a business?
        </p>
        <a
          href="/business/apply"
          className="flex items-center justify-between rounded-xl px-1 py-1.5 text-sm text-ink-soft transition hover:text-brand-700"
        >
          <span className="flex items-center gap-2.5">
            <Store className="h-4 w-4 text-ink-faint" /> Apply as a vendor
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </a>
        {FEATURES.collegePresidents && (
          <>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">Student leader?</p>
            <a
              href="/course-rep/apply"
              className="flex items-center justify-between rounded-xl px-1 py-1.5 text-sm text-ink-soft transition hover:text-brand-700"
            >
              <span className="flex items-center gap-2.5">
                <GraduationCap className="h-4 w-4 text-ink-faint" /> Apply as a Course Rep
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="/college-president/apply"
              className="flex items-center justify-between rounded-xl px-1 py-1.5 text-sm text-ink-soft transition hover:text-brand-700"
            >
              <span className="flex items-center gap-2.5">
                <Crown className="h-4 w-4 text-ink-faint" /> Apply as a College President
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </>
        )}
      </div>
        </>
      )}
    </AuthShell>
  );
}
