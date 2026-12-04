"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

export function AdminTopHeader({ admin }) {
  const router = useRouter();
  const { session, logout } = useAuth();

  // Show the signed-in admin's real identity when available (signup/login
  // stores it); the mock persona is just the fallback for safety.
  const displayName = session?.name || admin.name;
  const displayRole = session?.role === "admin" ? "Platform Admin" : admin.role;

  function handleSignOut() {
    logout();
    router.push("/login");
  }
  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-brand-900 bg-brand-900 px-4 py-3 lg:px-6">
      <Link href="/admin" className="flex shrink-0 items-center gap-2">
        <BrandMark size="md" />
        <span className="font-display text-sm font-semibold leading-tight text-white">
          Explore FUNAAB
          <span className="block text-[11px] font-medium text-white/60">Admin Platform</span>
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle tone="dark-header" />
        <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white sm:flex">
          <ShieldCheck className="h-3.5 w-3.5" /> Restricted Access
        </span>

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-medium text-white">{displayName}</span>
            <span className="block text-xs text-white/60">{displayRole}</span>
          </span>
        </div>

        <button
          onClick={handleSignOut}
          aria-label="Sign out"
          className="rounded-full p-1.5 text-white/70 hover:bg-white/10"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
