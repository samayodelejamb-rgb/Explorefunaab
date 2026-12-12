"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/lib/auth-context";

const ROLE_HOME = {
  student: "/",
  business: "/business",
  course_rep: "/course-rep",
  college_president: "/college-president",
  admin: "/admin",
};

const HOME_LABELS = {
  "/business": "Go to Business Portal",
  "/course-rep": "Go to Course Rep Portal",
  "/college-president": "Go to College President Portal",
  "/admin": "Go to Admin Portal",
};

// Friendly screen shown when a signed-in account opens a portal its role
// can't access (e.g. a student navigating to /admin directly, or a business
// account opening student pages).
function WrongPortalScreen({ portalName, homeHref }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-tagred-bg text-tagred-text">
        <ShieldAlert className="h-6 w-6" />
      </span>
      <p className="text-sm font-semibold text-ink">This area is for {portalName}</p>
      <p className="max-w-xs text-sm text-ink-soft">
        You&apos;re signed in with a different account type. Go back to your own portal or switch
        accounts.
      </p>
      <div className="mt-2 flex gap-2">
        <Link
          href={homeHref}
          className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
        >
          {HOME_LABELS[homeHref] ?? "Back to app"}
        </Link>
        <Link
          href="/login"
          className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Switch account
        </Link>
      </div>
    </div>
  );
}

/**
 * Gate that requires a signed-in session, optionally of a specific role.
 *
 *   <RequireAuth>                     any signed-in account
 *   <RequireAuth roles={["admin"]}>   admins only; students/business/… see WrongPortalScreen
 *
 * Signed-out visitors never see page content: they're redirected to
 * /login, carrying the attempted destination through so login returns you
 * exactly where you were: /login?next=%2Fprofile.
 *
 * While the session is still loading (undefined) a branded loader shows —
 * never flash the portal or the redirect.
 */
export function RequireAuth({ children, roles, portalName = "the right account type", homeHref = "/" }) {
  const { session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (session === null) {
      // Carry the attempted destination through login so deep links survive
      // the detour — e.g. opening /profile signed out lands on
      // /login?next=%2Fprofile and login returns you there, not the feed.
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      router.replace(`/login?next=${next}`);
    }
  }, [session, router]);

  if (session === undefined) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-bg">
        <div className="h-10 w-10 animate-pulse">
          <BrandMark size="md" />
        </div>
      </div>
    );
  }

  // Signed out: render nothing while the effect above sends them to login.
  if (session === null) return null;

  if (roles && !roles.includes(session.role)) {
    const targetHome = ROLE_HOME[session.role] ?? homeHref;
    return <WrongPortalScreen portalName={portalName} homeHref={targetHome} />;
  }

  return children;
}
