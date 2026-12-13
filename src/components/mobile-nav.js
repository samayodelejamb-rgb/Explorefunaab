"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Sparkles, GraduationCap, CalendarDays, ShoppingBag, Compass, Users } from "lucide-react";
import { routeEnabled } from "@/lib/features";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/academics", label: "Academics", icon: GraduationCap },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/assistant", label: "AI", icon: Sparkles },
  { href: "/marketplace", label: "Market", icon: ShoppingBag },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/communities", label: "Groups", icon: Users },
];

export function MobileNav() {
  const pathname = usePathname();
  const { session } = useAuth();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {NAV_ITEMS.filter((item) => routeEnabled(item.href)).map(({ href, label, icon: Icon }) => {
          const targetHref = session?.role === "course_rep" && href === "/" ? "/course-rep" : href;
          const active = targetHref === "/" || targetHref === "/course-rep" ? pathname === targetHref : pathname.startsWith(targetHref);
          return (
            <Link
              key={href}
              href={targetHref}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-14 flex-col items-center gap-0.5 text-[10.5px] font-medium transition ${
                active ? "text-brand-700" : "text-ink-faint"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active ? "bg-brand-100" : ""
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 2} />
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
