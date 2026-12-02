"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Store } from "lucide-react";

const NAV_ITEMS = [
  { href: "/business", label: "Dashboard", icon: LayoutDashboard },
  { href: "/business/products", label: "Products", icon: Package },
  { href: "/business/profile", label: "Store Profile", icon: Store },
];

export function BusinessSidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4 py-5 lg:flex">
      <nav aria-label="Business Portal Navigation" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/business" ? pathname === "/business" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-600 text-white"
                  : "text-ink-soft hover:bg-brand-50 hover:text-brand-700"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
