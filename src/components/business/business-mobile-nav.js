"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Store } from "lucide-react";

const NAV_ITEMS = [
  { href: "/business", label: "Dashboard", icon: LayoutDashboard },
  { href: "/business/products", label: "Products", icon: Package },
  { href: "/business/profile", label: "Profile", icon: Store },
];

export function BusinessMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Business Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-surface/95 px-2 py-2 backdrop-blur lg:hidden"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/business" ? pathname === "/business" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium ${
              active ? "text-brand-700" : "text-ink-faint"
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={2} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
