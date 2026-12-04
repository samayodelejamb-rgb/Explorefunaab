"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Store, ShieldCheck, Clock, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useBusinessPortalOptional } from "@/lib/business-portal-context";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

const STATUS_STYLES = {
  approved: { label: "Verified Business", icon: ShieldCheck, className: "bg-brand-50 text-brand-700" },
  active: { label: "Verified Business", icon: ShieldCheck, className: "bg-brand-50 text-brand-700" },
  pending: { label: "Pending Approval", icon: Clock, className: "bg-amber-50 text-amber-600" },
  suspended: { label: "Suspended", icon: Clock, className: "bg-tagred-bg text-tagred-text" },
};

export function BusinessTopHeader() {
  const router = useRouter();
  const { session, logout } = useAuth();
  const portal = useBusinessPortalOptional();
  const activeStatus = portal?.business?.status ?? session?.status ?? "pending";
  const status = STATUS_STYLES[activeStatus] ?? STATUS_STYLES.pending;
  const StatusIcon = status.icon;

  const displayName = portal?.business?.name || session?.name || "Business Portal";
  const displaySubtitle = portal?.business?.category || session?.email || "";

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 lg:px-6">
      <Link href="/business" className="flex shrink-0 items-center gap-2">
        <BrandMark size="md" />
        <span className="font-display text-sm font-semibold leading-tight text-ink">
          Explore FUNAAB
          <span className="block text-[11px] font-medium text-ink-faint">Business Portal</span>
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        <span
          className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:flex ${status.className}`}
        >
          <StatusIcon className="h-3.5 w-3.5" /> {status.label}
        </span>

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Store className="h-4 w-4" />
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-medium text-ink">{displayName}</span>
            <span className="block text-xs text-ink-faint">{displaySubtitle}</span>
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
