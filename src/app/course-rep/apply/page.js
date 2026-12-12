"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { apiRequest } from "@/lib/api";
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

export default function CourseRepApplyPage() {
  const router = useRouter();
  const { session, signup, logout, refreshProfile } = useAuth();

  const [name, setName] = useState(session?.name || "");
  const [college, setCollege] = useState(session?.college || colleges[0].id);
  const departments = colleges.find((c) => c.id === college)?.departments ?? [];
  const [department, setDepartment] = useState(session?.department || departments[0] || "");
  const [level, setLevel] = useState(session?.level || "100L");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingVerify, setPendingVerify] = useState(null);

  const isSignedIn = Boolean(session);
  const emailsMismatch = !isSignedIn && confirmEmail.length > 0 && confirmEmail.toLowerCase() !== email.toLowerCase();

  function handleCollegeChange(nextCollege) {
    setCollege(nextCollege);
    const nextDepts = colleges.find((c) => c.id === nextCollege)?.departments ?? [];
    setDepartment(nextDepts[0] || "");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (isSignedIn) {
      const res = await apiRequest("/course-reps/apply/", {
        method: "POST",
        body: {
          full_name: name.trim() || session.name,
          college_id: college,
          department,
          level,
        },
      });
      if (!res.ok) {
        setLoading(false);
        setError(res.error || "Could not submit your Course Rep application.");
        return;
      }
      await refreshProfile();
      setLoading(false);
      router.push("/course-rep");
      return;
    }

    const result = await signup({
      name,
      email,
      confirmEmail,
      password,
      role: "course_rep",
      college,
      department,
      level,
    });
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    if (result.requiresVerification) {
      setPendingVerify({ email: result.email, onboarding: result.pendingOnboarding });
      return;
    }
    router.push("/course-rep");
  }

  return (
    <AuthShell
      title={pendingVerify ? "Verify your email" : "Claim your Course Rep seat"}
      subtitle={
        pendingVerify
          ? "Enter the 6-digit code we sent to submit your Course Rep request."
          : "1 Main Course Rep per Department & Level. Once approved by your College President, you can post live updates, edit your class timetable, and upload past questions."
      }
      cta={isSignedIn ? "Back to Academics" : "Already have an account?"}
      ctaHref={isSignedIn ? "/academics" : "/login"}
    >
      {pendingVerify ? (
        <EmailVerificationStep
          email={pendingVerify.email}
          onboarding={pendingVerify.onboarding}
          onVerified={() => router.push("/course-rep")}
          onBack={() => setPendingVerify(null)}
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="name"
            label="Full name"
            required
            icon={UserRound}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Adebayo Tunde"
          />

          <SelectField
            id="college"
            label="College"
            value={college}
            onChange={(e) => handleCollegeChange(e.target.value)}
          >
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} — {c.name}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="department"
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="level"
            label="Level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            hint="Strictly 1 Main Course Rep per Department & Level. Your College President approves this request."
          >
            {levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </SelectField>

          {isSignedIn ? (
            <div className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-xs text-ink-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Applying as <strong className="text-ink">{session.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="font-semibold text-brand-700 hover:underline"
                >
                  Use another email
                </button>
              </div>
              {["admin", "business", "college_president"].includes(session.role) && (
                <p className="mt-1.5 text-[11px] font-medium text-tagred-text">
                  You&apos;re currently signed in as a {session.role.replace("_", " ")}. Click &ldquo;Use another email&rdquo; to apply as a Course Rep.
                </p>
              )}
            </div>
          ) : (
            <>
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
                icon={Mail}
                autoComplete="email"
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder="you@funaab.edu.ng"
                error={emailsMismatch ? "Email addresses do not match." : undefined}
              />
              <div className="flex flex-col gap-2">
                <PasswordField
                  id="password"
                  label="Password"
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <PasswordStrength value={password} />
              </div>
            </>
          )}

          {error && <ErrorAlert message={error} />}

          <PrimaryButton loading={loading} disabled={emailsMismatch}>
            <ShieldCheck className="h-4 w-4" />
            {loading ? "Submitting..." : "Submit Course Rep request"}
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
