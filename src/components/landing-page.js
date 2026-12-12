"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
  CalendarDays,
  GraduationCap,
  Compass,
  Users,
  Star,
  MapPin,
  Clock,
  BadgeCheck,
  UtensilsCrossed,
  Sofa,
  Trophy,
  Flame,
  Store,
} from "lucide-react";
import { Photo } from "@/components/photo";
import { BrandMark } from "@/components/brand-mark";
import { LandingInstallAction } from "@/components/install-app";
import { ThemeToggle } from "@/components/theme-toggle";
import { fetchWithSWR, unwrapList, writeCachedApi } from "@/lib/api";
import { mapApiBusiness, mapApiEvent } from "@/lib/media-utils";
import { routeEnabled, FEATURES } from "@/lib/features";

// The "Trending on Marketplace" and "Upcoming Events" teasers are the only
// app listings on this public page. Set to false to hide them so a signed-out
// visitor sees marketing content only.
const SHOW_PREVIEWS = true;

// Same numbers the login screen's brand panel shows — one story, told once.
const HOW_IT_WORKS = [
  {
    step: "01",
    icon: GraduationCap,
    title: "Create your account",
    blurb: "Sign up with your FUNAAB details in under a minute.",
  },
  {
    step: "02",
    icon: Compass,
    title: "See your week & halls",
    blurb: "View your department timetable, locate lecture halls, and download course notes.",
  },
  {
    step: "03",
    icon: Users,
    title: "Stay ahead on campus",
    blurb: "Discover campus vendors, student listings, events, and important notices.",
  },
];

const ALL_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Academics", href: "/academics" },
  { label: "Explore", href: "/explore" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Events", href: "/events" },
  { label: "Communities", href: "/communities" },
];
const NAV_LINKS = ALL_NAV_LINKS.filter((l) => l.href === "/" || routeEnabled(l.href));

const ALL_CATEGORIES = [
  { label: "Academics", href: "/academics", icon: GraduationCap, blurb: "Timetables, courses & materials" },
  { label: "Explore", href: "/explore", icon: Compass, blurb: "Lecture halls, CBT, food & spots" },
  { label: "Marketplace", href: "/marketplace", icon: ShoppingBag, blurb: "Campus vendors & student listings" },
  { label: "Events", href: "/events", icon: CalendarDays, blurb: "Seminars, sports & happenings" },
  { label: "Communities", href: "/communities", icon: Users, blurb: "Join groups & discussions" },
];
const CATEGORIES = ALL_CATEGORIES.filter((c) => routeEnabled(c.href));

const POPULAR_SEARCHES = ["Suya", "Past questions", "Jollof rice", "Events", "Laptop", "Textbooks"];

const CAMPUS_SPOTS = [
  { label: "Food Spots", icon: UtensilsCrossed, tone: "amber", image: "/images/categories/food" },
  { label: "Hangouts", icon: Sofa, tone: "violet", image: "/images/categories/hangouts" },
  { label: "Sport Facilities", icon: Trophy, tone: "brand", image: "/images/categories/sports" },
];

const CARD_TONES = ["brand", "amber", "violet", "rose", "brand"];

function PreviewSkeletonGrid({ count = 4, cols = "lg:grid-cols-4" }) {
  return (
    <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 ${cols}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card flex flex-col overflow-hidden" aria-hidden="true">
          <div className="h-32 w-full bg-brand-50/70" />
          <div className="flex flex-col gap-2 p-3.5">
            <div className="h-3.5 w-3/4 rounded bg-brand-50" />
            <div className="h-3 w-1/2 rounded bg-line/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LandingPage({ initialBusinesses = null, initialEvents = null }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [businesses, setBusinesses] = useState(() =>
    Array.isArray(initialBusinesses) ? unwrapList(initialBusinesses).map(mapApiBusiness) : []
  );
  const [events, setEvents] = useState(() =>
    Array.isArray(initialEvents) ? unwrapList(initialEvents).map(mapApiEvent) : []
  );
  const [loading, setLoading] = useState(
    () => !(Array.isArray(initialBusinesses) && Array.isArray(initialEvents))
  );

  useEffect(() => {
    let active = true;
    const hasInitialBiz = Array.isArray(initialBusinesses) && initialBusinesses.length > 0;
    const hasInitialEvents = Array.isArray(initialEvents) && initialEvents.length > 0;

    if (hasInitialBiz) {
      writeCachedApi("/marketplace/businesses/?page_size=10", initialBusinesses);
    }
    if (hasInitialEvents) {
      writeCachedApi("/events/?page_size=8", initialEvents);
    }

    // Returning signed-in users immediately transition to HomeDashboard once auth restores.
    if (document.documentElement.dataset.authHint === "in") {
      return undefined;
    }

    if (hasInitialBiz && hasInitialEvents) {
      return undefined;
    }

    Promise.all([
      hasInitialBiz
        ? Promise.resolve(null)
        : fetchWithSWR("/marketplace/businesses/?page_size=10", {
            ttlMs: 180_000,
            onData: (data) => {
              if (!active) return;
              setBusinesses(unwrapList(data).map(mapApiBusiness));
              setLoading(false);
            },
          }),
      hasInitialEvents
        ? Promise.resolve(null)
        : fetchWithSWR("/events/?page_size=8", {
            ttlMs: 180_000,
            onData: (data) => {
              if (!active) return;
              setEvents(unwrapList(data).map(mapApiEvent));
              setLoading(false);
            },
          }),
    ]).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [initialBusinesses, initialEvents]);

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  const trendingItems = businesses.slice(0, 5);
  const upcomingEvents = events.slice(0, 4);

  return (
    <div data-landing-shell className="flex min-h-screen flex-col bg-bg">
      {/* Nav */}
      <header className="sticky top-0 z-30 flex items-center gap-6 border-b border-line bg-surface/85 px-4 py-3 backdrop-blur-xl lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <BrandMark size="md" />
          <span className="font-display text-sm font-semibold leading-tight text-ink">
            Explore
            <br />
            FUNAAB
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1.5 lg:flex">
          {NAV_LINKS.map((l) => {
            const active = l.label === "Home";
            return (
              <Link
                key={l.label}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border border-brand-200/80 bg-brand-50 text-brand-700"
                    : "text-ink-soft hover:bg-bg hover:text-brand-700"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Link
            href="/search"
            aria-label="Search"
            className="hidden rounded-full border border-transparent p-2 text-ink-soft transition hover:border-line hover:bg-bg hover:text-ink sm:block"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-line bg-surface/70 px-4 py-2 text-sm font-medium text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line/70">
        <div className="relative min-h-[470px] sm:h-[520px]">
          <Image
            src="/images/funaab-gate.jpg"
            alt="FUNAAB main gate"
            fill
            preload
            quality={75}
            sizes="100vw"
            className="scale-110 object-cover object-[center_30%]"
          />
          {/* Cinematic directional + vertical gradient scrim keeping gate bright on right */}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/95 from-15% via-brand-900/70 via-50% to-brand-900/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 via-transparent to-brand-900/25" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-accent-400/15 blur-3xl"
          />

          <div className="relative mx-auto flex h-full w-full max-w-5xl items-center px-4 py-12 lg:px-8">
            <div className="flex max-w-xl flex-col gap-5">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-accent-400" aria-hidden="true" />
                <span>FUNAAB Campus Companion · 11 Colleges · 55 Departments</span>
              </div>

              <h1 className="font-display text-3xl font-semibold leading-[1.08] tracking-tight text-white drop-shadow-md sm:text-5xl">
                Everything FUNAAB Students Need,{" "}
                <span className="bg-gradient-to-r from-accent-400 to-[#F7D7A0] bg-clip-text text-transparent">
                  in One Place.
                </span>
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
                Weekly class timetables, lecture hall directions, course materials, campus vendors,
                and events — tailored to your department and level.
              </p>

              <form
                onSubmit={handleSearch}
                className="flex w-full items-center gap-2 rounded-full border border-white/20 bg-surface/95 p-1.5 pl-4 shadow-2xl backdrop-blur-md focus-within:ring-2 focus-within:ring-accent-400/70"
              >
                <Search className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search Explore FUNAAB"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search events, courses, vendors, places…"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  <span className="hidden sm:inline">Search</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-white/75">Popular:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => router.push(`/search?q=${encodeURIComponent(term)}`)}
                    className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm transition hover:border-white/40 hover:bg-white/20 motion-safe:hover:-translate-y-0.5"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="ml-auto hidden self-end rounded-2xl border border-white/20 bg-brand-900/75 px-4 py-3 text-white shadow-2xl backdrop-blur-md md:block">
              <p className="font-hand text-xl text-accent-400">Same campus, clearer days.</p>
              <p className="mt-0.5 text-[11px] text-white/75">
                2026/2027 Session · Timetables, Hall Guides &amp; Marketplace
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Category */}
      <section className="border-b border-line/70 bg-brand-50 px-4 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-7 flex items-end justify-between">
            <div>
              <p className="eyebrow">Campus essentials</p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-ink">
                Explore by Category
              </h2>
              <p className="mt-0.5 text-sm text-ink-soft">
                Quick access to every corner of FUNAAB life
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-2 gap-3.5 sm:grid-cols-3 ${
              CATEGORIES.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"
            }`}
          >
            {CATEGORIES.map(({ label, href, icon: Icon, blurb }, idx) => (
              <Link
                key={label}
                href={href}
                className={`rise rise-${Math.min(idx + 1, 4)} card card-lift group relative flex flex-col items-center gap-2.5 px-4 py-6 text-center`}
              >
                <ArrowUpRight
                  className="absolute right-3.5 top-3.5 h-3.5 w-3.5 text-ink-faint opacity-0 transition group-hover:text-brand-600 group-hover:opacity-100 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-200/70 bg-brand-50 text-brand-600 transition group-hover:border-brand-300">
                  <Icon className="h-5 w-5" strokeWidth={1.85} />
                </span>
                <span className="font-display text-sm font-semibold text-ink">{label}</span>
                <span className="text-xs leading-snug text-ink-faint">{blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Explore Campus */}
      <section className="border-b border-line/70 px-4 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[260px_1fr]">
          <div>
            <p className="eyebrow">Campus map &amp; guides</p>
            <h2 className="font-display mt-1 flex items-center gap-2 text-2xl font-semibold text-ink">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-brand-200/70 bg-brand-100 text-brand-700">
                <MapPin className="h-4 w-4" />
              </span>
              Explore Campus
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              From lecture theatres and CBT centres to food spots and study hangouts, find your way
              around FUNAAB fast.
            </p>
            <Link
              href="/explore"
              className="group mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Explore now
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-3">
            {CAMPUS_SPOTS.map((spot) => (
              <Link
                key={spot.label}
                href="/explore"
                className="card card-lift group relative h-36 overflow-hidden sm:h-40"
              >
                <Photo
                  src={spot.image}
                  alt={spot.label}
                  icon={spot.icon}
                  tone={spot.tone}
                  sizes="(min-width: 640px) 320px, 100vw"
                  className="h-full w-full"
                  imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-900/85 via-brand-900/20 to-transparent" />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-white">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-semibold backdrop-blur-md">
                    <spot.icon className="h-3.5 w-3.5" />
                    {spot.label}
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 text-white/80 transition group-hover:text-white"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {SHOW_PREVIEWS && (
        <>
          {/* Trending on Marketplace */}
          <section className="px-4 py-14 lg:px-8 lg:py-16">
            <div className="mx-auto max-w-5xl">
              <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Campus commerce</p>
                  <h2 className="font-display mt-1 flex items-center gap-2.5 text-2xl font-semibold text-ink">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-accent-500/30 bg-accent-500/15 text-accent-600">
                      <Flame className="h-4 w-4" />
                    </span>
                    Trending on Marketplace
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Popular student businesses and services around campus
                  </p>
                </div>
                <Link
                  href="/marketplace"
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-brand-700 shadow-xs transition hover:border-brand-300"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </div>

              {loading && trendingItems.length === 0 ? (
                <PreviewSkeletonGrid count={5} cols="lg:grid-cols-5" />
              ) : trendingItems.length === 0 ? (
                <p className="card py-10 text-center text-sm text-ink-faint">No vendors listed yet.</p>
              ) : (
                <div className="scroll-row -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-5">
                  {trendingItems.map((item, i) => (
                    <Link
                      key={item.id}
                      href={`/marketplace?store=${encodeURIComponent(item.id)}`}
                      className="card card-lift group flex w-56 shrink-0 flex-col overflow-hidden sm:w-auto"
                    >
                      <div className="relative overflow-hidden">
                        <Photo
                          src={item.image}
                          alt={item.title}
                          icon={ShoppingBag}
                          tone={CARD_TONES[i % CARD_TONES.length]}
                          sizes="220px"
                          className="h-32 w-full"
                          imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                          scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                        />
                        {item.verified && (
                          <span
                            title="Verified merchant"
                            className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface/90 shadow-sm backdrop-blur-md"
                          >
                            <BadgeCheck className="h-4 w-4 text-brand-600" />
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                        <p className="truncate font-display text-sm font-semibold text-ink">{item.title}</p>
                        <p className="text-xs text-ink-faint">
                          {item.category}
                          {item.productsCount > 0 ? ` · ${item.productsCount} items` : ""}
                          {item.minPrice ? ` · From ${item.minPrice}` : ""}
                        </p>
                        {item.previewProducts?.length > 0 && (
                          <p className="truncate text-[11px] text-ink-soft">
                            {item.previewProducts
                              .slice(0, 2)
                              .map((p) => p.name)
                              .join(" · ")}
                          </p>
                        )}
                        {FEATURES.ratings && (
                          <p className="flex items-center gap-1 text-xs text-ink-soft">
                            <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" /> {item.rating} (
                            {item.ratingCount})
                          </p>
                        )}
                        <span
                          className={`mt-auto inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            item.status === "Open"
                              ? "bg-taggreen-bg text-taggreen-text"
                              : "bg-tagred-bg text-tagred-text"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.status === "Open" ? "bg-emerald-500" : "bg-rose-400"
                            }`}
                            aria-hidden="true"
                          />
                          {item.status} · {item.hours}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Upcoming Events */}
          <section className="px-4 pb-14 lg:px-8 lg:pb-16">
            <div className="mx-auto max-w-5xl">
              <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Campus calendar</p>
                  <h2 className="font-display mt-1 flex items-center gap-2.5 text-2xl font-semibold text-ink">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-brand-200/70 bg-brand-50 text-brand-600">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                    Upcoming Events
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Don&apos;t miss out on what&apos;s happening around campus
                  </p>
                </div>
                <Link
                  href="/events"
                  className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-brand-700 shadow-xs transition hover:border-brand-300"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:translate-x-0.5" />
                </Link>
              </div>

              {loading && upcomingEvents.length === 0 ? (
                <PreviewSkeletonGrid count={4} cols="lg:grid-cols-4" />
              ) : upcomingEvents.length === 0 ? (
                <p className="card py-10 text-center text-sm text-ink-faint">No upcoming events posted yet.</p>
              ) : (
                <div className="scroll-row -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
                  {upcomingEvents.map((e, i) => (
                    <Link
                      key={e.id}
                      href="/events"
                      className="card card-lift group flex w-56 shrink-0 flex-col overflow-hidden sm:w-auto"
                    >
                      <div className="relative overflow-hidden">
                        <Photo
                          src={e.image}
                          alt={e.title}
                          icon={CalendarDays}
                          tone={CARD_TONES[i % CARD_TONES.length]}
                          sizes="240px"
                          className="h-32 w-full"
                          imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                          scrim="bg-gradient-to-t from-black/40 via-transparent to-black/10"
                        />
                        <div className="absolute left-3 top-3 flex w-11 flex-col items-center rounded-xl border border-line bg-surface/95 px-1.5 py-1 shadow-sm backdrop-blur-md">
                          <span className="font-display text-sm font-bold leading-none text-ink">{e.day}</span>
                          <span className="mt-0.5 text-[10px] font-semibold uppercase text-brand-600">{e.month}</span>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                        <p className="truncate font-display text-sm font-semibold text-ink">{e.title}</p>
                        <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-ink-faint" />
                          <span className="truncate">{e.date}</span>
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{e.venue}</span>
                        </p>
                        <span className="mt-auto w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                          {e.category}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* How it works */}
      <section className="border-t border-line/70 px-4 py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <p className="eyebrow">Getting started</p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-ink sm:text-3xl">
              How it works
            </h2>
            <p className="mt-1.5 text-sm text-ink-soft">Three quick steps and you&apos;re set for the semester.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, blurb }) => (
              <div
                key={step}
                className="card relative flex flex-col gap-3.5 p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-200/70 bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" strokeWidth={1.85} />
                  </span>
                  <span className="font-display rounded-full border border-line bg-bg px-2.5 py-0.5 text-xs font-semibold text-ink-faint">
                    {step}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{blurb}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Get started free
              <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              Browse marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* Own a business? */}
      <section className="border-t border-line/70 bg-brand-50 px-4 py-12 lg:px-8">
        <div className="card relative mx-auto flex max-w-5xl flex-col items-start gap-6 overflow-hidden p-6 sm:flex-row sm:items-center sm:justify-between lg:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-accent-500/15 blur-2xl"
          />
          <div className="relative flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent-500/30 bg-accent-500/15 text-accent-600">
              <Store className="h-5 w-5" strokeWidth={1.85} />
            </span>
            <div>
              <p className="eyebrow">For campus merchants</p>
              <h2 className="font-display mt-0.5 text-lg font-semibold text-ink sm:text-xl">
                Own a business around campus?
              </h2>
              <p className="mt-1 max-w-lg text-sm text-ink-soft">
                List your menu or products, manage your storefront, and reach FUNAAB students directly —
                free to apply.
              </p>
            </div>
          </div>
          <Link
            href="/business/apply"
            className="group relative flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Apply as a business
            <ArrowRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* Join Community banner */}
      <section className="px-4 py-12 lg:px-8">
        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 overflow-hidden rounded-3xl border border-brand-700/50 bg-gradient-to-br from-brand-800 via-brand-900 to-[#06180E] px-6 py-9 text-center text-white shadow-[var(--shadow-lift)] sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent-400/20 blur-3xl"
          />
          <div className="relative flex flex-col items-center gap-4 sm:flex-row">
            <span className="rounded-2xl bg-white/10 p-2 ring-1 ring-white/20 backdrop-blur-sm">
              <BrandMark size="lg" />
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-white sm:text-xl">
                Ready to join your campus hub?
              </p>
              <p className="mt-1 max-w-md text-sm text-white/75">
                Sign in or create your student account to unlock your weekly class timetable, course
                materials, and campus marketplace.
              </p>
              <LandingInstallAction />
            </div>
          </div>
          <div className="relative flex shrink-0 gap-2.5">
            <Link
              href="/login"
              className="rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0F3521] transition hover:bg-[#EDF4EE]"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 bg-brand-900 px-4 py-12 text-white lg:px-8">
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="font-display text-sm font-semibold leading-tight">
                Explore
                <br />
                FUNAAB
              </span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-white/65">
              The student super-app for academics, campus events, local merchants, and campus life at
              FUNAAB.
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">Quick Links</p>
            <ul className="flex flex-col gap-2 text-sm text-white/80">
              <li><Link href="/" className="transition hover:text-white">Home</Link></li>
              <li><Link href="/timetable-guide" className="transition hover:text-white">Timetable Guide</Link></li>
              <li><Link href="/campus-guide" className="transition hover:text-white">Campus Halls Guide</Link></li>
              <li><Link href="/campus-market" className="transition hover:text-white">Campus Vendors</Link></li>
              <li><Link href="/events" className="transition hover:text-white">Events</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">More</p>
            <ul className="flex flex-col gap-2 text-sm text-white/80">
              {routeEnabled("/communities") && (
                <li><Link href="/communities" className="transition hover:text-white">Communities</Link></li>
              )}
              <li><Link href="/login" className="transition hover:text-white">Log in</Link></li>
              <li><Link href="/signup" className="transition hover:text-white">Create account</Link></li>
              <li><Link href="/business/apply" className="transition hover:text-white">Own a business?</Link></li>
              <li><Link href="/college-president/apply" className="transition hover:text-white">College President?</Link></li>
              <li><Link href="/contact" className="transition hover:text-white">Contact &amp; Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-5xl flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row">
          <p>Explore FUNAAB · Independent student platform for FUNAAB</p>
          <div className="flex flex-wrap items-center gap-4 text-white/75">
            <Link href="/privacy" className="transition hover:text-white">Privacy</Link>
            <Link href="/terms" className="transition hover:text-white">Terms</Link>
            <Link href="/contact" className="transition hover:text-white">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
