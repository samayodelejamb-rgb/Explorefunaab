"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Store, Users, ShieldAlert, Flag, BarChart3, ScrollText, FileClock, Crown } from "lucide-react";
import { routeEnabled } from "@/lib/features";
import { useAdminBadges } from "@/lib/use-admin-badges";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/businesses", label: "Business", icon: Store },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/college-presidents", label: "Presidents", icon: Crown },
  { href: "/admin/timetable-updates", label: "Timetables", icon: FileClock },
  { href: "/admin/moderation", label: "Moderate", icon: ShieldAlert },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/audit-log", label: "Log", icon: ScrollText },
];

export function AdminMobileNav() {
  const pathname = usePathname();
  const badges = useAdminBadges();

  return (
    <nav className="scroll-row fixed inset-x-0 bottom-0 z-20 flex gap-1 overflow-x-auto border-t border-line bg-surface/95 px-2 py-2 backdrop-blur lg:hidden">
      {NAV_ITEMS.filter((item) => routeEnabled(item.href)).map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex min-w-16 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium ${
              active ? "text-brand-700" : "text-ink-faint"
            }`}
          >
            <span className="relative">
              <Icon className="h-5 w-5" strokeWidth={2} />
              {badges[href] > 0 && (
                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                  {badges[href]}
                </span>
              )}
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
