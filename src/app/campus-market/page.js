import Link from "next/link";
import { MapPin, ShoppingBag, Store } from "lucide-react";
import { InfoPageShell } from "@/components/info-page-shell";
import { fetchPublicJson } from "@/lib/public-server";

export const revalidate = 1800;

export const metadata = {
  title: "FUNAAB Campus Marketplace & Student Vendors",
  description:
    "Browse restaurants, food spots, bookshops, tech repairs, fashion stores, and verified student businesses around FUNAAB Alabata & Camp Gate.",
  alternates: {
    canonical: "/campus-market",
  },
};

const FALLBACK_VENDORS = [
  { name: "Delightsome Foodville & More", category: "Food", location: "Camp Gate / Alabata Road", hours: "Closes 9:30 PM" },
  { name: "FUNAAB Bakery & Agro-Mart", category: "Food", location: "3rd Gate / FUNAAB Enterprises", hours: "Closes 5:30 PM" },
  { name: "Mama T's Kitchen", category: "Food", location: "Camp Gate, FUNAAB", hours: "Open daily" },
  { name: "FUNAAB Bookshop", category: "Services", location: "Main Campus Academic Core", hours: "Closes 4:00 PM" },
  { name: "CampusPrint Hub", category: "Services", location: "Harmony Estate / Alabata", hours: "Open daily" },
  { name: "FUNAAB Tech Hub", category: "Tech", location: "Alabata Campus", hours: "Open daily" },
];

export default async function CampusMarketPage() {
  const apiBusinesses = await fetchPublicJson("/marketplace/businesses/?page_size=50", { revalidate: 1800 });
  const vendors = Array.isArray(apiBusinesses) && apiBusinesses.length > 0 ? apiBusinesses : FALLBACK_VENDORS;

  return (
    <InfoPageShell
      eyebrow="FUNAAB student commerce"
      title="FUNAAB Campus Vendors & Marketplace Directory"
      subtitle="Explore verified businesses, menus, prices, and student services around FUNAAB Camp Gate, Alabata Road, and Harmony Estate."
    >
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-sm text-ink-soft">
          Sign in to browse full product catalogs, or apply free to list your business on Explore FUNAAB.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Open Full Marketplace
          </Link>
          <Link
            href="/business/apply"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            <Store className="h-3.5 w-3.5" />
            Apply as a Business
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((v, idx) => (
          <article key={v.id || idx} className="card flex flex-col justify-between gap-2.5 p-5">
            <div>
              <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                {v.category || "Campus Store"}
              </span>
              <h2 className="font-display mt-2 text-base font-semibold text-ink">{v.name}</h2>
              {v.location && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                  {v.location}
                </p>
              )}
            </div>
            <p className="text-xs text-ink-faint">
              {v.hours || "Campus hours"}
              {v.products_count > 0 ? ` · ${v.products_count} items listed` : ""}
            </p>
          </article>
        ))}
      </div>
    </InfoPageShell>
  );
}
