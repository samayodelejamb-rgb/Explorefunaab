"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authClient } from "@/lib/auth/client";
import { apiRequest, clearAuthTokenCache } from "@/lib/api";

const AuthContext = createContext(null);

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
      return { success: false, error: error.message || "Incorrect email or password." };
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

    // Complete role-specific onboarding in the DRF backend
    if (role === "student") {
      const res = await apiRequest("/me/", {
        method: "PATCH",
        body: { full_name: cleanName, college_id: college, department, level },
      });
      if (!res.ok) return { success: false, error: res.error };
    } else if (role === "college_president") {
      const res = await apiRequest("/college-presidents/apply/", {
        method: "POST",
        body: { full_name: cleanName, college_id: college, position },
      });
      if (!res.ok) return { success: false, error: res.error };
    } else if (role === "business") {
      const res = await apiRequest("/marketplace/businesses/apply/", {
        method: "POST",
        body: { name: cleanName, category, location, phone },
      });
      if (!res.ok) return { success: false, error: res.error };
    }

    const profile = await loadProfile({ allowOfflineFallback: false });
    if (!profile) {
      return { success: false, error: "Account created, but could not load your Explore FUNAAB profile." };
    }
    return { success: true, account: profile };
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
    <AuthContext.Provider value={{ session, login, signup, logout, refreshSession, requestPasswordReset, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
