"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  SearchX,
  CalendarDays,
  Store,
  ShoppingBag,
  GraduationCap,
  Users,
  FileText,
  Bell,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { searchAll } from "@/lib/search";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import {
  mapApiAnnouncement,
  mapApiBusiness,
  mapApiCatalogProduct,
  mapApiEvent,
  mapApiListing,
  mapApiPlace,
} from "@/lib/media-utils";
import { useMyAcademics } from "@/lib/use-my-academics";
import { useAdminStore } from "@/lib/admin-store";
import { placeIcon } from "@/lib/place-style";

const SECTION_ICONS = {
  events: CalendarDays,
  products: ShoppingBag,
  businesses: Store,
  listings: ShoppingBag,
  courses: GraduationCap,
  groups: Users,
  materials: FileText,
  posts: Bell,
};

const SUGGESTIONS = ["Past questions", "Jollof", "Suya", "Delightsome", "Lecture halls", "Laptop"];

function itemDisplay(sectionKey, item) {
  switch (sectionKey) {
    case "events":
      return { title: item.title, subtitle: `${item.category} · ${item.venue}` };
    case "products":
      return {
        title: item.name,
        subtitle: `${item.price} · ${item.businessName}${item.businessLocation ? ` (${item.businessLocation})` : ""}`,
      };
    case "businesses":
      return {
        title: item.title,
        subtitle: `${item.category} · ${item.productsCount > 0 ? `${item.productsCount} items` : item.status}${item.location ? ` · ${item.location}` : ""}`,
      };
    case "listings":
      return { title: item.title, subtitle: `${item.price} · Sold by ${item.seller}` };
    case "courses":
      return { title: `${item.code} — ${item.title}`, subtitle: item.lecturer };
    case "groups":
      return { title: item.name, subtitle: `${item.category} · ${item.members.toLocaleString()} members` };
    case "places":
      return { title: item.name, subtitle: `${item.category} · ${item.note}` };
    case "materials":
      return { title: item.title, subtitle: `${item.courseCode} · ${item.kind} · ${item.session}` };
    case "posts":
      return { title: item.title, subtitle: `${item.source} · ${item.tag}` };
    default:
      return { title: item.title ?? item.name, subtitle: "" };
  }
}

function itemHref(sectionKey, item, fallbackHref) {
  if (sectionKey === "businesses" && item.id) {
    return `/marketplace?store=${encodeURIComponent(item.id)}`;
  }
  if (sectionKey === "products" && item.businessId) {
    return `/marketplace?store=${encodeURIComponent(item.businessId)}`;
  }
  return fallbackHref;
}

// Wrap the matching part of a result in a soft highlight so it's clear why it matched.
function Highlight({ text, query }) {
  const q = query.trim();
  if (!q) return text;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i === -1) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-accent-400/30 px-0.5 text-inherit">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function SearchPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const { registeredCourses } = useMyAcademics();
  const { courseMaterials, ensureMaterialsLoaded } = useAdminStore();

  const [draft, setDraft] = useState(initialQuery);
  const [liveData, setLiveData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureMaterialsLoaded();
  }, [ensureMaterialsLoaded]);

  useEffect(() => {
    let active = true;
    const apply = (key, mapper) => (data) => {
      if (!active) return;
      setLiveData((prev) => ({ ...prev, [key]: unwrapList(data).map(mapper) }));
      setLoading(false);
    };

    Promise.all([
      fetchWithSWR("/events/?page_size=50", { ttlMs: 180_000, onData: apply("events", mapApiEvent) }),
      fetchWithSWR("/marketplace/businesses/?page_size=50", { ttlMs: 180_000, onData: apply("businesses", mapApiBusiness) }),
      fetchWithSWR("/marketplace/products/?page_size=100", { ttlMs: 180_000, onData: apply("products", mapApiCatalogProduct) }),
      fetchWithSWR("/marketplace/listings/?page_size=50", { ttlMs: 120_000, onData: apply("listings", mapApiListing) }),
      fetchWithSWR("/places/", {
        ttlMs: 600_000,
        maxStaleMs: 7 * 24 * 60 * 60 * 1000,
        onData: apply("places", mapApiPlace),
      }),
      fetchWithSWR("/announcements/?page_size=20", { ttlMs: 120_000, onData: apply("posts", mapApiAnnouncement) }),
    ]).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const result = searchAll(initialQuery, {
    ...liveData,
    courses: registeredCourses,
    materials: courseMaterials,
  });
  const sectionsWithResults = result.sections.filter((s) => s.items.length > 0);

  function handleSubmit(e) {
    e.preventDefault();
    const q = draft.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  }

  const suggestions = (
    <div className="flex flex-wrap justify-center gap-2">
      {SUGGESTIONS.map((s) => (
        <Link
          key={s}
          href={`/search?q=${encodeURIComponent(s)}`}
          className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
        >
          {s}
        </Link>
      ))}
    </div>
  );

  return (
    <AppShell>
      <div className="relative overflow-hidden border-b border-line bg-gradient-to-r from-surface via-surface to-brand-50/70 px-4 py-8 lg:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border border-brand-100" />
        <div className="relative mx-auto max-w-xl">
          <p className="eyebrow mb-2 text-center">Search</p>
          <search>
            <form role="search" onSubmit={handleSubmit} className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <input
                type="search"
                name="q"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Search events, courses, vendors, places, documents"
                aria-label="Search"
                className="w-full rounded-full border border-line bg-surface py-3.5 pl-11 pr-4 text-base text-ink shadow-[var(--shadow-card)] transition placeholder:text-ink-faint focus:border-brand-300 focus:outline-none focus:ring-4 focus:ring-brand-100 sm:text-sm"
                autoFocus
              />
            </form>
          </search>
        </div>
      </div>

      <div className="mx-auto max-w-3xl p-4 lg:p-6">
        {!initialQuery ? (
          <div className="flex flex-col items-center gap-4 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Search className="h-6 w-6" />
            </span>
            <p className="text-sm text-ink-soft">Search for events, courses, vendors, listings, or places.</p>
            {suggestions}
          </div>
        ) : loading && result.totalCount === 0 ? (
          <p className="py-14 text-center text-sm text-ink-faint">Searching live campus data…</p>
        ) : result.totalCount === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg text-ink-faint">
              <SearchX className="h-6 w-6" />
            </span>
            <p className="text-sm font-semibold text-ink">No results for &ldquo;{initialQuery}&rdquo;</p>
            <p className="text-sm text-ink-soft">Try a different spelling or a broader term, or start with one of these:</p>
            {suggestions}
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <p className="text-sm text-ink-soft">
              <span className="font-semibold text-ink">{result.totalCount}</span> result
              {result.totalCount === 1 ? "" : "s"} for &ldquo;{initialQuery}&rdquo;
            </p>

            {sectionsWithResults.map((section) => {
              const SectionIcon = SECTION_ICONS[section.key] ?? FileText;
              return (
                <section key={section.key}>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-display flex items-center gap-2 text-base font-semibold text-ink">
                      {section.label}
                      <span className="rounded-full bg-bg px-2 py-0.5 text-xs font-semibold text-ink-soft ring-1 ring-line">
                        {section.items.length}
                      </span>
                    </h2>
                    <Link
                      href={section.href}
                      className="rounded-full px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                    >
                      View all
                    </Link>
                  </div>

                  <div className="card flex flex-col divide-y divide-line overflow-hidden">
                    {section.items.map((item, i) => {
                      const { title, subtitle } = itemDisplay(section.key, item);
                      const Icon = section.key === "places" ? placeIcon(item.category) : SectionIcon;
                      return (
                        <Link
                          key={item.id ?? i}
                          href={itemHref(section.key, item, section.href)}
                          className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-brand-50/60"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700">
                            <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-ink">
                              <Highlight text={title} query={initialQuery} />
                            </span>
                            <span className="block truncate text-xs text-ink-faint">{subtitle}</span>
                          </span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint opacity-0 transition group-hover:opacity-100" />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchPageInner />
    </Suspense>
  );
}
