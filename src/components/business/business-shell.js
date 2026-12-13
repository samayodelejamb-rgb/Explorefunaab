"use client";

import { useRouter } from "next/navigation";
import { Clock, ShieldX, RefreshCw, LogOut } from "lucide-react";
import { BusinessTopHeader } from "@/components/business/business-top-header";
import { BusinessSidebarNav } from "@/components/business/business-sidebar-nav";
import { BusinessMobileNav } from "@/components/business/business-mobile-nav";
import { ComingSoonCard } from "@/components/coming-soon";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/lib/auth-context";
import { BusinessPortalProvider } from "@/lib/business-portal-context";
import { FEATURES } from "@/lib/features";

function BusinessStatusGate() {
  const router = useRouter();
  const { session, refreshSession, logout } = useAuth();
  const status = session?.status ?? "pending";
  const isSuspended = status === "suspended";

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          isSuspended ? "bg-tagred-bg text-tagred-text" : "bg-amber-50 text-amber-600"
        }`}
      >
        {isSuspended ? <ShieldX className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
      </span>
      <h1 className="font-display text-lg font-semibold text-ink">
        {isSuspended ? "Your business account is suspended" : "Your business application is under review"}
      </h1>
      <p className="text-sm text-ink-soft">
        {isSuspended
          ? "This vendor account has been suspended by an administrator."
          : "We verify every vendor before it goes live on Explore FUNAAB. Use Check status once an admin approves your application."}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {!isSuspended && (
          <button
            type="button"
            onClick={refreshSession}
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Check status
          </button>
        )}
        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
}

function BusinessShellInner({ children }) {
  const { session } = useAuth();

  if (!FEATURES.businessPortal) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <BusinessTopHeader />
        <main className="flex-1">
          <ComingSoonCard
            title="Vendor store management unavailable"
            message="Vendor store management is currently closed. Please check back later."
            backHref="/business"
            backLabel="Refresh"
          />
        </main>
      </div>
    );
  }

  const isApproved = session?.status === "approved" || session?.status === "active";
  if (!isApproved) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <BusinessTopHeader />
        <main className="flex-1">
          <BusinessStatusGate />
        </main>
      </div>
    );
  }

  return (
    <BusinessPortalProvider>
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <BusinessTopHeader />
        <div className="flex flex-1">
          <BusinessSidebarNav />
          <main className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</main>
        </div>
        <BusinessMobileNav />
      </div>
    </BusinessPortalProvider>
  );
}

export function BusinessShell({ children }) {
  return (
    <RequireAuth roles={["business"]} portalName="Business Owners" homeHref="/business">
      <BusinessShellInner>{children}</BusinessShellInner>
    </RequireAuth>
  );
}
