"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, Clock, ShieldX, RefreshCw, LogOut } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { RequireAuth } from "@/components/require-auth";
import { ComingSoonCard } from "@/components/coming-soon";
import { CPSidebarNav, CPMobileNav } from "@/components/college-president/cp-nav";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";
import { colleges } from "@/lib/mock-data";

function CPTopHeader() {
  const router = useRouter();
  const { session, logout } = useAuth();
  const collegeName = colleges.find((c) => c.id === session?.college)?.id ?? session?.college;

  function handleSignOut() {
    logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 lg:px-6">
      <Link href="/college-president" className="flex shrink-0 items-center gap-2">
        <BrandMark size="md" />
        <span className="font-display text-sm font-semibold leading-tight text-ink">
          Explore FUNAAB
          <span className="block text-[11px] font-medium text-ink-faint">College President</span>
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        {collegeName && (
          <span className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:flex">
            <Crown className="h-3.5 w-3.5" /> {collegeName}
          </span>
        )}

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Crown className="h-4 w-4" />
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-medium text-ink">{session?.name}</span>
            <span className="block text-xs text-ink-faint">{session?.position || "College President"}</span>
          </span>
        </div>

        <button
          onClick={handleSignOut}
          aria-label="Sign out"
          className="rounded-full p-1.5 text-ink-soft hover:bg-bg"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

function StatusGate({ status, reviewNote, onRefresh, onSignOut }) {
  const isRejected = status === "rejected";
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          isRejected ? "bg-tagred-bg text-tagred-text" : "bg-amber-50 text-amber-600"
        }`}
      >
        {isRejected ? <ShieldX className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
      </span>
      <h1 className="font-display text-lg font-semibold text-ink">
        {isRejected ? "Application not approved" : "Your application is under review"}
      </h1>
      <p className="text-sm text-ink-soft">
        {isRejected
          ? reviewNote || "An administrator declined or revoked access for this College President account."
          : "An admin needs to approve your College President account before you can publish timetables and course materials."}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {!isRejected && (
          <button
            type="button"
            onClick={onRefresh}
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Check status
          </button>
        )}
        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
}

function CPShellInner({ children }) {
  const router = useRouter();
  const { session, refreshSession, logout } = useAuth();

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  if (!FEATURES.collegePresidents) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <CPTopHeader />
        <main className="flex-1">
          <ComingSoonCard
            title="Not open just yet"
            message="College President publishing tools are not open right now."
            backHref="/college-president"
            backLabel="Refresh"
          />
        </main>
      </div>
    );
  }

  if (session?.status !== "approved") {
    return (
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <CPTopHeader />
        <main className="flex-1">
          <StatusGate
            status={session?.status}
            reviewNote={session?.reviewNote}
            onRefresh={refreshSession}
            onSignOut={handleSignOut}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg">
      <CPTopHeader />
      <div className="flex flex-1">
        <CPSidebarNav />
        <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
      </div>
      <CPMobileNav />
    </div>
  );
}

export function CPShell({ children }) {
  return (
    <RequireAuth roles={["college_president"]} portalName="College Presidents" homeHref="/college-president">
      <CPShellInner>{children}</CPShellInner>
    </RequireAuth>
  );
}
