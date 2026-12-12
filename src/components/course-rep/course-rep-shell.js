"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  Clock,
  ShieldX,
  RefreshCw,
  LogOut,
  LayoutDashboard,
  CalendarDays,
  FolderOpen,
  ArrowLeftRight,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { href: "/course-rep", label: "Workspace", short: "Home", icon: LayoutDashboard },
  { href: "/academics", label: "Student Schedule", short: "Schedule", icon: CalendarDays },
  { href: "/academics/materials", label: "Materials", short: "Materials", icon: FolderOpen },
];

function CourseRepTopHeader() {
  const router = useRouter();
  const { session, logout } = useAuth();
  const cohort = [session?.level, session?.department].filter(Boolean).join(" ") || session?.college;

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 lg:px-6">
      <Link href="/course-rep" className="flex shrink-0 items-center gap-2">
        <BrandMark size="md" />
        <span className="font-display text-sm font-semibold leading-tight text-ink">
          Explore FUNAAB
          <span className="block text-[11px] font-medium text-ink-faint">Course Rep</span>
        </span>
      </Link>

      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        {cohort && (
          <span className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:flex">
            <GraduationCap className="h-3.5 w-3.5" /> {cohort}
          </span>
        )}

        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-medium text-ink">{session?.name}</span>
            <span className="block text-xs text-ink-faint">
              {session?.position || "Course Rep"}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="rounded-full p-1.5 text-ink-soft hover:bg-bg"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

function CourseRepSidebarNav() {
  const pathname = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4 py-5 lg:flex">
      <div className="flex flex-col gap-1">
        <p className="eyebrow px-3 text-ink-faint">Course Rep</p>
        <nav className="mt-1 flex flex-col gap-1" aria-label="Course Rep">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/course-rep" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-brand-800 text-white"
                    : "text-ink-soft hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <Link
        href="/"
        className="mt-auto flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
      >
        <ArrowLeftRight className="h-3.5 w-3.5" /> Back to Explore FUNAAB
      </Link>
    </aside>
  );
}

function CourseRepMobileNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Course Rep"
      className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-line bg-surface/95 py-2 backdrop-blur-md lg:hidden"
    >
      {NAV_ITEMS.map(({ href, short, icon: Icon }) => {
        const active = href === "/course-rep" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
              active ? "text-brand-700" : "text-ink-faint"
            }`}
          >
            <Icon className="h-4 w-4" />
            {short}
          </Link>
        );
      })}
    </nav>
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
        {isRejected ? "Course Rep request not approved" : "Waiting for College President approval"}
      </h1>
      <p className="text-sm text-ink-soft">
        {isRejected
          ? reviewNote || "Your College President declined or replaced this Course Rep seat."
          : "Your College President needs to approve your Course Rep request before you can post live updates, edit your class schedule, or upload materials."}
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
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}

function CourseRepShellInner({ children }) {
  const router = useRouter();
  const { session, refreshSession, logout } = useAuth();

  async function handleSignOut() {
    await logout();
    router.push("/login");
  }

  if (session?.status !== "approved") {
    return (
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <CourseRepTopHeader />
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
      <CourseRepTopHeader />
      <div className="flex flex-1">
        <CourseRepSidebarNav />
        <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
      </div>
      <CourseRepMobileNav />
    </div>
  );
}

export function CourseRepShell({ children }) {
  return (
    <RequireAuth roles={["course_rep"]} portalName="Course Reps" homeHref="/">
      <CourseRepShellInner>{children}</CourseRepShellInner>
    </RequireAuth>
  );
}
