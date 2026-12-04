"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, Mail, MailCheck, Crown, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { colleges } from "@/lib/mock-data";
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

export default function CollegePresidentApplyPage() {
  const router = useRouter();
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [college, setCollege] = useState(colleges[0].id);
  const [position, setPosition] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingVerify, setPendingVerify] = useState(null);

  const emailsMismatch = confirmEmail.length > 0 && confirmEmail.toLowerCase() !== email.toLowerCase();

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    signup({
      name,
      email,
      confirmEmail,
      password,
      role: "college_president",
      college,
      position,
    }).then((result) => {
      setLoading(false);
      if (!result.success) {
        setError(result.error);
        return;
      }
      if (result.requiresVerification) {
        setPendingVerify({ email: result.email, onboarding: result.pendingOnboarding });
        return;
      }
      router.push("/college-president");
    });
  }

  return (
    <AuthShell
      title={pendingVerify ? "Verify your email" : "Apply as a College President"}
      subtitle={
        pendingVerify
          ? "Enter the 6-digit code we sent to submit your application."
          : "Once approved by an admin, you can publish timetables and course materials for your college."
      }
      cta="Already have an account?"
      ctaHref="/login"
    >
      {pendingVerify ? (
        <EmailVerificationStep
          email={pendingVerify.email}
          onboarding={pendingVerify.onboarding}
          onVerified={() => router.push("/college-president")}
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
          placeholder="Tunde Bakare"
        />

        <SelectField
          id="college"
          label="College"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          hint="You will only be able to publish timetables and materials for this college."
        >
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.id} — {c.name}
            </option>
          ))}
        </SelectField>

        <TextField
          id="position"
          label="Position held"
          required
          icon={Crown}
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          placeholder="e.g. President, COLAMRUD Students' Association"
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
          error={emailsMismatch ? "Emails do not match." : undefined}
          value={confirmEmail}
          onChange={(e) => setConfirmEmail(e.target.value)}
          placeholder="Repeat your email"
        />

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

        <ErrorAlert message={error} />

        <PrimaryButton loading={loading} loadingLabel="Submitting application…" className="mt-1">
          <span className="flex items-center gap-2">
            Submit application <ArrowRight className="h-4 w-4" />
          </span>
        </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
