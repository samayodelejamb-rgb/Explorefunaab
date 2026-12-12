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
  const { session, signup, logout, refreshSession } = useAuth();

  const [name, setName] = useState("");
  const [college, setCollege] = useState(colleges[0].id);
  const departments = colleges.find((c) => c.id === college)?.departments ?? [];
  const [department, setDepartment] = useState(departments[0] || "");
  const [level, setLevel] = useState("100L");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [claimingCurrent, setClaimingCurrent] = useState(false);
  const [error, setError] = useState(null);
  const [pendingVerify, setPendingVerify] = useState(null);

  const emailsMismatch = confirmEmail.length > 0 && confirmEmail.toLowerCase() !== email.toLowerCase();

  function handleCollegeChange(nextCollege) {
    setCollege(nextCollege);
    const nextDepts = colleges.find((c) => c.id === nextCollege)?.departments ?? [];
    setDepartment(nextDepts[0] || "");
  }

  async function handleClaimWithCurrentAccount() {
    if (!session || session.role !== "student") return;
    setError(null);
    setClaimingCurrent(true);
    const claimCollege = session.college || college;
    const claimDept = session.department || department;
    const claimLevel = session.level || level;
    const res = await apiRequest("/course-reps/apply/", {
      method: "POST",
      body: {
        full_name: name.trim() || session.name,
        college_id: claimCollege,
        department: claimDept,
        level: claimLevel,
      },
    });
    if (!res.ok) {
      setClaimingCurrent(false);
      setError(res.error || "Could not submit your Course Rep application.");
      return;
    }
    await refreshSession();
    setClaimingCurrent(false);
    router.push("/course-rep");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Ensure any existing browser session is cleared before creating a dedicated Course Rep account
    if (session) {
      await logout();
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
      title={pendingVerify ? "Verify your email" : "Apply as a Course Rep"}
      subtitle={
        pendingVerify
          ? "Enter the 6-digit code we sent to submit your Course Rep application."
          : "Once approved by your College President, you can post live updates, edit your class timetable, and upload past questions."
      }
      cta="Already have an account?"
      ctaHref="/login"
    >
      {pendingVerify ? (
        <EmailVerificationStep
          email={pendingVerify.email}
          onboarding={pendingVerify.onboarding}
          onVerified={() => router.push("/course-rep")}
          onBack={() => setPendingVerify(null)}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {session?.role === "student" && (
            <div className="flex flex-col gap-2 rounded-2xl border border-brand-200 bg-brand-50/60 p-3.5 text-xs text-ink-soft">
              <p>
                Signed in as <strong className="text-ink">{session.email}</strong>
                {session.college && session.department && session.level
                  ? ` (${session.level} ${session.department})`
                  : ""}
                . You can switch your student account directly to Course Rep:
              </p>
              <button
                type="button"
                disabled={claimingCurrent}
                onClick={handleClaimWithCurrentAccount}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-900 disabled:opacity-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {claimingCurrent ? "Submitting..." : "Apply with current account"}
              </button>
            </div>
          )}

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

            {error && <ErrorAlert message={error} />}

            <PrimaryButton loading={loading} loadingLabel="Submitting application..." disabled={emailsMismatch}>
              <span className="flex items-center gap-2">
                Submit Course Rep application <ArrowRight className="h-4 w-4" />
              </span>
            </PrimaryButton>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
