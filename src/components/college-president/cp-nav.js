"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CalendarClock, FolderUp, ArrowLeftRight } from "lucide-react";

const NAV_ITEMS = [
  { href: "/college-president", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/college-president/timetables", label: "Timetables", short: "Timetables", icon: CalendarClock },
  { href: "/college-president/materials", label: "Course Materials", short: "Materials", icon: FolderUp },
];

function isActive(pathname, href) {
  return href === "/college-president" ? pathname === href : pathname.startsWith(href);
}

export function CPSidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4 py-5 lg:flex">
      <div className="flex flex-col gap-1">
        <p className="eyebrow px-3 text-ink-faint">College President</p>
        <nav className="mt-1 flex flex-col gap-1" aria-label="College President">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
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

export function CPMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="College President"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-surface/95 px-2 py-2 backdrop-blur lg:hidden"
    >
      {NAV_ITEMS.map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex min-w-16 flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium ${
              active ? "text-brand-700" : "text-ink-faint"
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
            {short}
          </Link>
        );
      })}
    </nav>
  );
}
