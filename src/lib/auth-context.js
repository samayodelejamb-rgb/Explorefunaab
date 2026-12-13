"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  apiRequest,
  clearAllApiCaches,
  clearAuthTokenCache,
  getAuthToken,
  invalidateCachedApi,
} from "@/lib/api";

let authClientPromise = null;
async function getAuthClient() {
  if (!authClientPromise) {
    authClientPromise = import("@/lib/auth/client").then((mod) => mod.authClient);
  }
  return await authClientPromise;
}

const AuthContext = createContext(null);

const PROFILE_CACHE_KEY = "ef_profile_v1";
const AUTH_HINT_KEY = "ef_auth_hint_v1";
const PROFILE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function readCachedProfile() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.profile || typeof parsed.savedAt !== "number") return null;
    if (Date.now() - parsed.savedAt > PROFILE_MAX_AGE_MS) {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
      return null;
    }
    return parsed.profile;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile) {
  if (typeof window === "undefined") return;
  try {
    if (profile) {
      window.localStorage.setItem(
        PROFILE_CACHE_KEY,
        JSON.stringify({ profile, savedAt: Date.now() })
      );
      window.localStorage.setItem(AUTH_HINT_KEY, "in");
      document.documentElement.dataset.authHint = "in";
    } else {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

function setAuthHint(value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_HINT_KEY, value);
    if (value === "in") {
      document.documentElement.dataset.authHint = "in";
    } else {
      delete document.documentElement.dataset.authHint;
    }
  } catch {
    // Ignore storage errors cleanly.
  }
}

function readAuthHint() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(AUTH_HINT_KEY) || "";
  } catch {
    return "";
  }
}

function extractAuthError(err, fallback) {
  if (!err) return null;
  const code = err.code ?? err.body?.code ?? err.error?.code ?? null;
  let message =
    (typeof err.message === "string" && err.message) ||
    (typeof err.body?.message === "string" && err.body.message) ||
    (typeof err.error?.message === "string" && err.error.message) ||
    fallback;

  if (
    (code === "INVALID_ORIGIN" || /invalid origin/i.test(message)) &&
    typeof window !== "undefined" &&
    window.location.origin !== "https://explorefunaab.vercel.app"
  ) {
    message =
      "Sign-in isn't enabled on this temporary deployment preview URL. Open https://explorefunaab.vercel.app/login to sign in.";
  }

  return { code, message };
}

async function runAuthCall(fn, fallbackMessage) {
  try {
    const client = await getAuthClient();
    const result = await fn(client);
    if (result?.error) {
      return { data: null, error: extractAuthError(result.error, fallbackMessage) };
    }
    return { data: result?.data ?? result ?? null, error: null };
  } catch (err) {
    return { data: null, error: extractAuthError(err, fallbackMessage) };
  }
}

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
  if (role === "course_rep") {
    return await apiRequest("/course-reps/apply/", {
      method: "POST",
      body: { full_name: name, college_id: college, department, level },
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
    phone: p.phone || "",
    bio: p.bio || "",
    position: p.position,
    reviewNote: p.review_note,
    reviewedAt: p.reviewed_at,
    createdAt: p.created_at,
  };
}

export function AuthProvider({ children }) {
  // undefined = still checking Neon Auth session, null = signed out, object = signed in profile
  const [session, setSession] = useState(undefined);

  const loadProfile = useCallback(async ({ allowOfflineFallback = true, useCachedPreview = false } = {}) => {
    const cached = useCachedPreview ? readCachedProfile() : null;
    const hadSignedInState = Boolean(cached || readAuthHint() === "in");
    if (useCachedPreview) {
      if (cached) {
        setSession(cached);
      } else if (readAuthHint() === "out") {
        setSession(null);
      }
    }

    if (allowOfflineFallback && cached && typeof navigator !== "undefined" && !navigator.onLine) {
      setSession(cached);
      return cached;
    }

    try {
      let token = await getAuthToken({ forceRefresh: !useCachedPreview });
      let authSession = null;

      if (!useCachedPreview || (!token && hadSignedInState)) {
        if (!useCachedPreview) {
          const client = await getAuthClient();
          const sessionResult = await client.getSession().catch(() => ({ data: null }));
          authSession = sessionResult?.data ?? null;
          if (!token && authSession?.user) {
            token = await getAuthToken({ forceRefresh: true });
          }
        } else {
          const sessionRes = await fetch("/api/auth/get-session", {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          }).catch(() => null);
          const sessionJson = sessionRes?.ok ? await sessionRes.json().catch(() => null) : null;
          authSession = sessionJson?.data ?? sessionJson ?? null;
        }
      }

      if (!authSession?.user && !token) {
        writeCachedProfile(null);
        setAuthHint("out");
        if (hadSignedInState) {
          clearAllApiCaches();
        }
        setSession(null);
        return null;
      }

      const res = await apiRequest("/me/");
      if (res.ok && res.data) {
        const normalized = normalizeProfile(res.data);
        writeCachedProfile(normalized);
        setSession(normalized);
        return normalized;
      }

      // Only keep cached/offline profile when backend or network is temporarily unreachable;
      // never mask 401/403 authentication errors as a valid session.
      if (allowOfflineFallback && res.status === 0) {
        if (cached) {
          setSession(cached);
          return cached;
        }
      }

      writeCachedProfile(null);
      setAuthHint("out");
      if (hadSignedInState) {
        clearAllApiCaches();
      }
      setSession(null);
      return null;
    } catch {
      if (allowOfflineFallback && cached) {
        setSession(cached);
        return cached;
      }
      setSession(null);
      return null;
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProfile({ useCachedPreview: true });
  }, [loadProfile]);

  async function login({ email, password }) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { success: false, error: "Please enter both your email and password." };
    }

    clearAuthTokenCache();
    writeCachedProfile(null);
    const { error } = await runAuthCall(
      (client) => client.signIn.email({ email: cleanEmail, password }),
      "Incorrect email or password."
    );

    if (error) {
      if (error.code === "EMAIL_NOT_VERIFIED" || /not verified|verify your email/i.test(error.message)) {
        const { error: otpError } = await runAuthCall(
          (client) =>
            client.emailOtp.sendVerificationOtp({
              email: cleanEmail,
              type: "email-verification",
            }),
          "Could not send verification code."
        );
        if (otpError) {
          return { success: false, error: otpError.message };
        }
        return {
          success: false,
          requiresVerification: true,
          email: cleanEmail,
          error: "Please enter the verification code sent to your email.",
        };
      }
      return { success: false, error: error.message };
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
    const { error: signUpError } = await runAuthCall(
      (client) =>
        client.signUp.email({
          email: cleanEmail,
          password,
          name: cleanName,
        }),
      "Could not create account."
    );

    if (signUpError) {
      return { success: false, error: signUpError.message };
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
    writeCachedProfile(null);
    const { error } = await runAuthCall(
      (client) =>
        client.emailOtp.verifyEmail({
          email: cleanEmail,
          otp: cleanOtp,
        }),
      "Invalid or expired verification code."
    );
    if (error) {
      return { success: false, error: error.message };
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
    const { error } = await runAuthCall(
      (client) =>
        client.emailOtp.sendVerificationOtp({
          email: cleanEmail,
          type: "email-verification",
        }),
      "Could not resend verification code."
    );
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  }

  async function requestPasswordReset(email) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: "Please enter your email address." };
    }
    const { error } = await runAuthCall(
      (client) =>
        client.requestPasswordReset({
          email: cleanEmail,
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      "Could not send reset instructions."
    );
    if (error) {
      return { success: false, error: error.message };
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
    const { error } = await runAuthCall(
      (client) =>
        client.resetPassword({
          token,
          newPassword,
        }),
      "This reset link is invalid or has expired."
    );
    if (error) {
      return { success: false, error: error.message };
    }
    clearAuthTokenCache();
    return { success: true };
  }

  async function logout() {
    clearAuthTokenCache();
    writeCachedProfile(null);
    setAuthHint("out");
    clearAllApiCaches();
    try {
      const client = await getAuthClient();
      await client.signOut();
    } finally {
      clearAuthTokenCache();
      setSession(null);
    }
  }

  async function refreshSession() {
    return await loadProfile();
  }

  async function updateProfile(updates) {
    const res = await apiRequest("/me/", {
      method: "PATCH",
      body: updates,
    });
    if (!res.ok || !res.data) {
      return { success: false, error: res.error || "Could not update your profile." };
    }
    const normalized = normalizeProfile(res.data);
    writeCachedProfile(normalized);
    invalidateCachedApi("/academics/timetable");
    setSession(normalized);
    if (updates?.full_name) {
      try {
        const client = await getAuthClient();
        if (typeof client.updateUser === "function") {
          await client.updateUser({ name: normalized.name });
        }
      } catch {
        // Explore FUNAAB UserProfile is authoritative; ignore secondary name sync errors.
      }
    }
    return { success: true, account: normalized };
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
        updateProfile,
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
