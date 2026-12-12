"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  ChevronDown,
  UserRound,
  LogOut,
  BookOpen,
  GraduationCap,
  Wallet,
  CalendarCheck,
} from "lucide-react";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { mapApiAnnouncement } from "@/lib/media-utils";
import { useAuth } from "@/lib/auth-context";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { getInitials } from "@/lib/format";

const TAG_ICONS = {
  Academic: BookOpen,
  Important: Wallet,
  Event: CalendarCheck,
  Notice: Bell,
};

function SearchInput({ className = "" }) {
  const router = useRouter();
  const [value, setValue] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const q = value.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form onSubmit={handleSubmit} className={`relative w-full ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search events, courses, vendors, places…"
        className="w-full rounded-full border border-line/80 bg-bg/90 py-2.5 pl-10 pr-4 text-sm text-ink transition placeholder:text-ink-faint focus:border-brand-300 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-100"
      />
    </form>
  );
}

export function TopHeader() {
  const { session, logout } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchWithSWR("/announcements/?page_size=8", {
      ttlMs: 120_000,
      onData: (data) => {
        if (!active) return;
        const rows = unwrapList(data).map(mapApiAnnouncement);
        setNotifications(
          rows.map((a) => ({
            id: a.id,
            title: a.title,
            body: a.body || a.source,
            time: a.postedAt,
            tag: a.tag,
            read: false,
          }))
        );
      },
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    }
    function handleKey(e) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const displayName = session?.name || "Student";
  const displayEmail = session?.email || "";
  const displaySubtitle = session
    ? session.level && session.department
      ? `${session.level}, ${session.department}`
      : session.role === "admin"
        ? "Platform Admin"
        : session.role === "college_president"
          ? `${session.college ? `${session.college} · ` : ""}College President`
          : session.role === "course_rep"
            ? `${session.level || ""} ${session.department || ""} · Course Rep`.trim()
            : session.department || session.college || "FUNAAB Student"
    : "FUNAAB Student";

  const initials = getInitials(displayName);

  const unreadCount = notifications.filter((n) => !n.read).length;

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function markOneRead(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  function handleSignOut() {
    setProfileOpen(false);
    logout();
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <BrandMark size="md" />
          <span className="font-display text-sm font-semibold leading-tight text-ink">
            Explore
            <br />
            FUNAAB
          </span>
        </Link>

        {/* Search sits inline on tablet/desktop; on mobile it drops to its
            own row below so it never has to fight the icons for space. */}
        <SearchInput className="mx-auto hidden max-w-xl md:block" />

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Link
            href="/search"
            aria-label="Search"
            className="rounded-full p-2 text-ink-soft transition hover:bg-bg hover:text-brand-700 md:hidden"
          >
            <Search className="h-5 w-5" />
          </Link>

          <ThemeToggle />

          <div ref={notifRef} className="relative">
            <button
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              className="relative rounded-full p-2 text-ink-soft transition hover:bg-bg hover:text-brand-700"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="pop absolute right-0 top-full mt-2 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-lift)]">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="font-display text-sm font-semibold text-ink">
                    Notifications{unreadCount > 0 && <span className="ml-2 rounded-full bg-accent-500/15 px-2 py-0.5 text-[11px] font-semibold text-accent-600">{unreadCount} new</span>}
                  </p>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs font-medium text-brand-600 hover:text-brand-700"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-ink-faint">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => {
                      const Icon = TAG_ICONS[n.tag] ?? Bell;
                      return (
                        <button
                          key={n.id}
                          onClick={() => markOneRead(n.id)}
                          className={`flex items-start gap-2.5 rounded-xl p-2 text-left transition ${
                            n.read ? "hover:bg-bg" : "bg-brand-50/60 hover:bg-brand-50"
                          }`}
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium leading-snug text-ink">{n.title}</p>
                            <p className="truncate text-xs text-ink-faint">{n.body}</p>
                            <p className="mt-0.5 text-[11px] text-ink-faint">{n.time}</p>
                          </div>
                          {!n.read && (
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-500" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div ref={profileRef} className="relative">
            <button
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="Account menu"
              aria-expanded={profileOpen}
              className="flex items-center gap-2 rounded-full"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white shadow-sm ring-2 ring-surface">
                {initials}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-medium text-ink">{displayName}</span>
                <span className="block text-xs text-ink-faint">{displaySubtitle}</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-ink-faint sm:block" />
            </button>

            {profileOpen && (
              <div className="pop absolute right-0 top-full mt-2 w-[min(15rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lift)]">
                <div className="border-b border-line px-3 py-2.5">
                  <p className="text-sm font-semibold text-ink">{displayName}</p>
                  <p className="truncate text-xs text-ink-faint">{displayEmail}</p>
                </div>

                <Link
                  href="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-bg hover:text-ink"
                >
                  <UserRound className="h-4 w-4" /> View Profile
                </Link>

                {session?.role === "course_rep" && (
                  <Link
                    href="/course-rep"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                  >
                    <GraduationCap className="h-4 w-4" /> Course Rep Portal
                  </Link>
                )}

                <div className="my-1 border-t border-line" />

                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-bg hover:text-ink"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

    </header>
  );
}
