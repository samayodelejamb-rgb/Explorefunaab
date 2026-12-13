"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, GraduationCap, CalendarDays, ShoppingBag, Compass, Users } from "lucide-react";
import { Photo } from "@/components/photo";
import { routeEnabled } from "@/lib/features";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/academics", label: "Academics", icon: GraduationCap },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/assistant", label: "FUNAAB AI", icon: Sparkles },
  { href: "/marketplace", label: "Marketplace", icon: ShoppingBag },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/communities", label: "Communities", icon: Users },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { session } = useAuth();

  return (
    <aside className="sticky top-[65px] hidden h-[calc(100vh-65px)] w-64 shrink-0 flex-col gap-5 self-start overflow-y-auto border-r border-line bg-surface px-3.5 py-5 lg:flex">
      <p className="eyebrow px-2 !text-ink-faint">Menu</p>

      <nav className="-mt-3 flex flex-col gap-1">
        {NAV_ITEMS.filter((item) => routeEnabled(item.href)).map(({ href, label, icon: Icon }) => {
          const targetHref = session?.role === "course_rep" && href === "/" ? "/course-rep" : href;
          const active = targetHref === "/" || targetHref === "/course-rep" ? pathname === targetHref : pathname.startsWith(targetHref);
          return (
            <Link
              key={href}
              href={targetHref}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition ${
                active
                  ? "border border-brand-200 bg-brand-50 text-brand-700 shadow-xs"
                  : "border border-transparent text-ink-soft hover:bg-bg hover:text-ink"
              }`}
            >
              {active && <span className="absolute -left-3.5 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-600" />}
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "bg-bg text-ink-soft group-hover:bg-brand-50 group-hover:text-brand-700"
                }`}
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={2} />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>

      {/* The real FUNAAB gate photo, as a small campus postcard */}
      <div className="relative mt-auto overflow-hidden rounded-2xl shadow-[var(--shadow-card)]">
        <Photo
          src="/images/funaab-gate.jpg"
          alt="The FUNAAB main gate"
          sizes="240px"
          className="h-44"
          imgClassName="scale-[1.35] object-[center_32%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p className="font-display text-sm font-semibold leading-snug">
            More than a university, it&apos;s a community.
          </p>
          <p className="mt-1 text-[11px] text-white/70">Federal University of Agriculture, Abeokuta</p>
        </div>
      </div>
    </aside>
  );
}
