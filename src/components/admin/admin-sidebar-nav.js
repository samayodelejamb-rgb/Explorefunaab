"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Store,
  Users,
  ShieldAlert,
  Flag,
  BarChart3,
  ScrollText,
  FileClock,
  Crown,
  ArrowLeftRight,
} from "lucide-react";
import { routeEnabled } from "@/lib/features";
import { useAdminBadges } from "@/lib/use-admin-badges";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/businesses", label: "Businesses", icon: Store },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/college-presidents", label: "College Presidents", icon: Crown },
  { href: "/admin/timetable-updates", label: "Timetable Updates", icon: FileClock },
  { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/audit-log", label: "Audit Log", icon: ScrollText },
];

export function AdminSidebarNav() {
  const pathname = usePathname();
  const badges = useAdminBadges();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4 py-5 lg:flex">
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.filter((item) => routeEnabled(item.href)).map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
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
              {badges[href] > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1.5 text-[11px] font-bold text-white">
                  {badges[href]}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/"
        className="mt-auto flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
      >
        <ArrowLeftRight className="h-3.5 w-3.5" /> Back to Explore FUNAAB
      </Link>
    </aside>
  );
}
