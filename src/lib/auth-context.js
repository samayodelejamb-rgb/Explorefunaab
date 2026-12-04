"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authClient } from "@/lib/auth/client";
import { apiRequest, clearAuthTokenCache, getAuthToken } from "@/lib/api";

const AuthContext = createContext(null);

async function completeOnboarding({
  name,
  role = "student",
  college,
  department,
  level,
  position,
  category,
  location,
  phone,
}) {
  if (role === "student") {
    return await apiRequest("/me/", {
      method: "PATCH",
      body: { full_name: name, college_id: college, department, level },
    });
  }
  if (role === "college_president") {
    return await apiRequest("/college-presidents/apply/", {
      method: "POST",
      body: { full_name: name, college_id: college, position },
    });
  }
  if (role === "business") {
    return await apiRequest("/marketplace/businesses/apply/", {
      method: "POST",
      body: { name, category, location, phone },
    });
  }
  return { ok: true };
}

function normalizeProfile(p) {
  if (!p) return null;
  return {
    id: p.id,
    authUserId: p.auth_user_id,
    name: p.full_name,
    email: p.email,
    role: p.role,
    status: p.status,
    college: p.college_id,
    department: p.department,
    level: p.level,
    position: p.position,
    reviewNote: p.review_note,
    reviewedAt: p.reviewed_at,
    createdAt: p.created_at,
  };
}

export function AuthProvider({ children }) {
  // undefined = still checking Neon Auth session, null = signed out, object = signed in profile
  const [session, setSession] = useState(undefined);

  const loadProfile = useCallback(async ({ allowOfflineFallback = true } = {}) => {
    try {
      clearAuthTokenCache();
      const { data: authSession } = await authClient.getSession();
      if (!authSession?.user) {
        setSession(null);
        return null;
      }

      const res = await apiRequest("/me/");
      if (res.ok && res.data) {
        const normalized = normalizeProfile(res.data);
        setSession(normalized);
        return normalized;
      }

      // Only fall back when the DRF backend is unreachable over the network;
      // never mask 401/403 authentication errors as a fake student profile.
      if (allowOfflineFallback && res.status === 0) {
        const fallback = {
          id: authSession.user.id,
          authUserId: authSession.user.id,
          name: authSession.user.name || authSession.user.email?.split("@")[0] || "FUNAAB User",
          email: authSession.user.email,
          role: "student",
          status: "active",
        };
        setSession(fallback);
        return fallback;
      }

      setSession(null);
      return null;
    } catch {
      setSession(null);
      return null;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfile();
  }, [loadProfile]);

  async function login({ email, password }) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { success: false, error: "Please enter both your email and password." };
    }

    clearAuthTokenCache();
    const { error } = await authClient.signIn.email({
      email: cleanEmail,
      password,
    });

    if (error) {
      const msg = error.message || "Incorrect email or password.";
      if (error.code === "EMAIL_NOT_VERIFIED" || /not verified|verify your email/i.test(msg)) {
        await authClient.emailOtp.sendVerificationOtp({
          email: cleanEmail,
          type: "email-verification",
        });
        return {
          success: false,
          requiresVerification: true,
          email: cleanEmail,
          error: "Please enter the verification code sent to your email.",
        };
      }
      return { success: false, error: msg };
    }

    const profile = await loadProfile({ allowOfflineFallback: false });
    if (!profile) {
      return { success: false, error: "Signed in, but could not load your Explore FUNAAB profile." };
    }

    return { success: true, account: profile };
  }

  async function signup({
    name,
    email,
    confirmEmail,
    password,
    role = "student",
    college,
    department,
    level,
    position,
    category,
    location,
    phone,
  }) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const cleanName = String(name ?? "").trim();

    if (!cleanName || !cleanEmail || !password) {
      return { success: false, error: "Please fill in every required field." };
    }
    if (confirmEmail !== undefined && String(confirmEmail).trim().toLowerCase() !== cleanEmail) {
      return { success: false, error: "Emails don't match." };
    }

    clearAuthTokenCache();
    const { error: signUpError } = await authClient.signUp.email({
      email: cleanEmail,
      password,
      name: cleanName,
    });

    if (signUpError) {
      return { success: false, error: signUpError.message || "Could not create account." };
    }

    clearAuthTokenCache();
    const pendingOnboarding = {
      name: cleanName,
      role,
      college,
      department,
      level,
      position,
      category,
      location,
      phone,
    };

    const token = await getAuthToken({ forceRefresh: true });
    if (!token) {
      return {
        success: true,
        requiresVerification: true,
        email: cleanEmail,
        pendingOnboarding,
      };
    }

    const res = await completeOnboarding(pendingOnboarding);
    if (!res.ok) return { success: false, error: res.error };

    const profile = await loadProfile({ allowOfflineFallback: false });
    if (!profile) {
      return { success: false, error: "Account created, but could not load your Explore FUNAAB profile." };
    }
    return { success: true, account: profile };
  }

  async function verifyEmailOtp({ email, otp, onboarding = null }) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const cleanOtp = String(otp ?? "").trim();
    if (!cleanEmail || !cleanOtp) {
      return { success: false, error: "Enter the verification code from your email." };
    }

    clearAuthTokenCache();
    const { error } = await authClient.emailOtp.verifyEmail({
      email: cleanEmail,
      otp: cleanOtp,
    });
    if (error) {
      return { success: false, error: error.message || "Invalid or expired verification code." };
    }

    clearAuthTokenCache();
    if (onboarding) {
      const res = await completeOnboarding(onboarding);
      if (!res.ok) return { success: false, error: res.error };
    }

    const profile = await loadProfile({ allowOfflineFallback: false });
    if (!profile) {
      return { success: false, error: "Email verified, but could not load your Explore FUNAAB profile." };
    }
    return { success: true, account: profile };
  }

  async function resendVerificationOtp(email) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail) return { success: false, error: "Email address is missing." };
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: cleanEmail,
      type: "email-verification",
    });
    if (error) {
      return { success: false, error: error.message || "Could not resend verification code." };
    }
    return { success: true };
  }

  async function requestPasswordReset(email) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: "Please enter your email address." };
    }
    const { error } = await authClient.requestPasswordReset({
      email: cleanEmail,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      return { success: false, error: error.message || "Could not send reset instructions." };
    }
    return {
      success: true,
      message: "If an account exists with that email, we sent password reset instructions.",
    };
  }

  async function resetPassword({ token, newPassword }) {
    if (!token) {
      return { success: false, error: "Reset link is invalid or missing a token." };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }
    const { error } = await authClient.resetPassword({
      token,
      newPassword,
    });
    if (error) {
      return { success: false, error: error.message || "This reset link is invalid or has expired." };
    }
    clearAuthTokenCache();
    return { success: true };
  }

  async function logout() {
    clearAuthTokenCache();
    try {
      await authClient.signOut();
    } finally {
      clearAuthTokenCache();
      setSession(null);
    }
  }

  async function refreshSession() {
    return await loadProfile();
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        login,
        signup,
        verifyEmailOtp,
        resendVerificationOtp,
        logout,
        refreshSession,
        requestPasswordReset,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
