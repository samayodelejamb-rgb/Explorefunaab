"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  ArrowRight,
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
import { ThemeToggle } from "@/components/theme-toggle";
import { apiRequest, unwrapList } from "@/lib/api";
import { mapApiBusiness, mapApiEvent } from "@/lib/media-utils";
import { routeEnabled, FEATURES } from "@/lib/features";

// The "Trending on Marketplace" and "Upcoming Events" teasers are the only
// app listings on this public page. Set to false to hide them so a signed-out
// visitor sees marketing content only.
const SHOW_PREVIEWS = true;

// Same numbers the login screen's brand panel shows — one story, told once.
const HOW_IT_WORKS = [
  {
    step: "1",
    icon: GraduationCap,
    title: "Create your free account",
    blurb: "Sign up with your FUNAAB email in under a minute — no fees, no paperwork.",
  },
  {
    step: "2",
    icon: Compass,
    title: "Explore everything",
    blurb: "Browse events, vendors, past questions and hangout spots — or just search.",
  },
  {
    step: "3",
    icon: Users,
    title: "Connect & join in",
    blurb: "Follow vendors, RSVP to events and never miss a deadline.",
  },
];

const ALL_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Events", href: "/events" },
  { label: "Academics", href: "/academics" },
  { label: "Explore", href: "/explore" },
  { label: "Communities", href: "/communities" },
];
const NAV_LINKS = ALL_NAV_LINKS.filter((l) => l.href === "/" || routeEnabled(l.href));

const ALL_CATEGORIES = [
  { label: "Marketplace", href: "/marketplace", icon: ShoppingBag, blurb: "Buy & sell, shop local" },
  { label: "Events", href: "/events", icon: CalendarDays, blurb: "Happenings, parties, seminars & more" },
  { label: "Academics", href: "/academics", icon: GraduationCap, blurb: "Courses, materials, past questions" },
  { label: "Explore", href: "/explore", icon: Compass, blurb: "Food, hangouts, places & more" },
  { label: "Communities", href: "/communities", icon: Users, blurb: "Join groups, start discussions" },
];
const CATEGORIES = ALL_CATEGORIES.filter((c) => routeEnabled(c.href));

const POPULAR_SEARCHES = ["Suya", "Past questions", "Jollof rice", "Events", "Laptop", "Textbooks"];

const CAMPUS_SPOTS = [
  { label: "Food Spots", icon: UtensilsCrossed, tone: "amber" },
  { label: "Hangouts", icon: Sofa, tone: "violet" },
  { label: "Sport Facilities", icon: Trophy, tone: "brand" },
];

const CARD_TONES = ["brand", "amber", "violet", "rose", "brand"];

export function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/marketplace/businesses/?page_size=10", { auth: false }),
      apiRequest("/events/?page_size=8", { auth: false }),
    ]).then(([bizRes, evRes]) => {
      if (!active) return;
      if (bizRes.ok) {
        setBusinesses(unwrapList(bizRes.data).map(mapApiBusiness));
      }
      if (evRes.ok) {
        setEvents(unwrapList(evRes.data).map(mapApiEvent));
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  const trendingItems = businesses.slice(0, 5);
  const upcomingEvents = events.slice(0, 4);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      {/* Nav */}
      <header className="sticky top-0 z-30 flex items-center gap-6 border-b border-line bg-surface px-4 py-3 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <BrandMark size="md" />
          <span className="font-display text-sm font-semibold leading-tight text-ink">
            Explore
            <br />
            FUNAAB
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className={`border-b-2 pb-1 text-sm font-medium ${
                l.label === "Home"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-ink-soft hover:text-brand-700"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Link
            href="/search"
            aria-label="Search"
            className="hidden rounded-full p-2 text-ink-soft hover:bg-bg sm:block"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="relative h-[420px] sm:h-[440px]">
          <Image
            src="/images/funaab-gate.jpg"
            alt="FUNAAB main gate"
            fill
            priority
            sizes="100vw"
            className="scale-110 object-cover object-[center_30%]"
          />
          {/* Smooth fade, not a boxed panel — dark enough on the left for
              the text, fully clear photo by ~65% across. */}
          <div className="absolute inset-0 bg-gradient-to-r from-brand-900/90 from-15% via-brand-900/55 via-40% to-transparent to-70%" />

          <span className="font-hand absolute bottom-6 right-6 hidden rounded-lg bg-brand-900/60 px-3 py-1.5 text-xl text-white sm:block">
            Same campus, more possibilities.
          </span>

          <div className="relative mx-auto flex h-full w-full max-w-5xl items-center px-4 lg:px-8">
            <div className="flex max-w-lg flex-col gap-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">
                Your campus. Your community.
              </p>
              <h1 className="font-display text-3xl font-semibold leading-tight text-white drop-shadow-md sm:text-4xl">
                Everything FUNAAB Students Need,
                <br />
                <span className="text-accent-400">in One Place.</span>
              </h1>
              <p className="text-sm text-white drop-shadow-sm">
                Discover events, buy and sell, find academic resources, explore campus
                life, and connect with your community — all on Explore FUNAAB.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-2 flex w-full items-center gap-2 rounded-full border border-line bg-surface/95 p-1.5 pl-4 shadow-lg backdrop-blur-md"
              >
                <Search className="h-4 w-4 shrink-0 text-ink-faint" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for products, events, courses, places…"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-white drop-shadow-sm">Popular searches:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    onClick={() => router.push(`/search?q=${encodeURIComponent(term)}`)}
                    className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white hover:bg-white/30"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore by Category */}
      <section className="bg-brand-50 px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">Explore by Category</h2>
              <p className="text-sm text-ink-soft">Quick access to what you need</p>
            </div>
          </div>

          <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${CATEGORIES.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
            {CATEGORIES.map(({ label, href, icon: Icon, blurb }) => (
              <Link
                key={label}
                href={href}
                className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-5 text-center transition hover:border-brand-300"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="text-sm font-semibold text-ink">{label}</span>
                <span className="text-[11px] leading-tight text-ink-faint">{blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {SHOW_PREVIEWS && (
      <>
      {/* Trending on Marketplace */}
      <section className="px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500/15 text-accent-600">
                  <Flame className="h-4 w-4" />
                </span>
                Trending on Marketplace
              </h2>
              <p className="text-sm text-ink-soft">Popular products and services around campus</p>
            </div>
            <Link href="/marketplace" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading && trendingItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-faint">Loading marketplace vendors…</p>
          ) : trendingItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-faint">No vendors listed yet.</p>
          ) : (
            <div className="scroll-row -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-5">
              {trendingItems.map((item, i) => (
                <Link
                  key={item.id}
                  href="/marketplace"
                  className="flex w-44 shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:w-auto"
                >
                  <div className="relative">
                    <Photo
                      src={item.image}
                      alt={item.title}
                      icon={ShoppingBag}
                      tone={CARD_TONES[i % CARD_TONES.length]}
                      sizes="220px"
                      className="h-28 w-full"
                    />
                    {item.verified && (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-surface shadow-sm">
                        <BadgeCheck className="h-4 w-4 text-brand-600" />
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 p-3">
                    <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                    <p className="text-xs text-ink-faint">{item.category}</p>
                    {FEATURES.ratings && (
                      <p className="flex items-center gap-1 text-xs text-ink-soft">
                        <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" /> {item.rating} ({item.ratingCount})
                      </p>
                    )}
                    <span
                      className={`w-fit rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        item.status === "Open" ? "bg-taggreen-bg text-taggreen-text" : "bg-tagred-bg text-tagred-text"
                      }`}
                    >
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
      <section className="px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-ink">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <CalendarDays className="h-4 w-4" />
                </span>
                Upcoming Events
              </h2>
              <p className="text-sm text-ink-soft">Don&apos;t miss out on what&apos;s happening around campus</p>
            </div>
            <Link href="/events" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading && upcomingEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-faint">Loading upcoming events…</p>
          ) : upcomingEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-faint">No upcoming events posted yet.</p>
          ) : (
            <div className="scroll-row -mx-1 flex gap-4 overflow-x-auto px-1 pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
              {upcomingEvents.map((e, i) => (
                <Link
                  key={e.id}
                  href="/events"
                  className="flex w-52 shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:w-auto"
                >
                  <div className="relative">
                    <Photo
                      src={e.image}
                      alt={e.title}
                      icon={CalendarDays}
                      tone={CARD_TONES[i % CARD_TONES.length]}
                      sizes="240px"
                      className="h-28 w-full"
                    />
                    <div className="absolute left-3 top-3 flex w-11 flex-col items-center rounded-lg bg-surface px-1.5 py-1 shadow-sm">
                      <span className="text-sm font-bold leading-none text-ink">{e.day}</span>
                      <span className="text-[10px] font-medium uppercase text-ink-faint">{e.month}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 p-3">
                    <p className="truncate text-sm font-semibold text-ink">{e.title}</p>
                    <p className="flex items-center gap-1 text-xs text-ink-faint">
                      <Clock className="h-3.5 w-3.5" /> {e.date} · <MapPin className="h-3.5 w-3.5" /> {e.venue}
                    </p>
                    <span className="w-fit rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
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

      {/* Explore Campus */}
      <section className="bg-brand-50 px-4 py-12 lg:px-8">
        <div className="mx-auto grid max-w-5xl items-center gap-6 lg:grid-cols-[240px_1fr]">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-semibold text-ink">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                <MapPin className="h-4 w-4" />
              </span>
              Explore Campus
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              From the best food spots to hangout places, find out what makes FUNAAB special.
            </p>
            <Link
              href="/explore"
              className="mt-4 flex w-fit items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Explore now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {CAMPUS_SPOTS.map((spot) => (
              <div key={spot.label} className="relative h-28 overflow-hidden rounded-2xl sm:h-32">
                <Photo alt={spot.label} icon={spot.icon} tone={spot.tone} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-900/70 to-transparent" />
                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 text-white">
                  <spot.icon className="h-3.5 w-3.5" />
                  <span className="text-xs font-semibold">{spot.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-12 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8 text-center">
            <h2 className="font-display text-xl font-semibold text-ink sm:text-2xl">How it works</h2>
            <p className="mt-1 text-sm text-ink-soft">Three steps and you&apos;re in.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, blurb }) => (
              <div
                key={step}
                className="relative flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="font-hand absolute right-4 top-4 text-xl text-ink-faint/70">
                  step {step}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft sm:text-sm">{blurb}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <Link
              href="/signup"
              className="flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Get started free <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Own a business? */}
      <section className="bg-brand-50 px-4 py-12 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-2xl border border-brand-100 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between lg:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-500/15 text-accent-600">
              <Store className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                Own a business around campus?
              </h2>
              <p className="mt-1 max-w-lg text-sm text-ink-soft">
                List your products, take orders, reply to reviews and reach thousands of FUNAAB
                students — free to apply, verified by the platform.
              </p>
            </div>
          </div>
          <Link
            href="/business/apply"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Apply as a business <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Join Community banner */}
      <section className="px-4 py-12 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 rounded-2xl bg-brand-50 px-6 py-8 text-center sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <BrandMark size="lg" />
            <div>
              <p className="text-sm font-semibold text-ink">Join the FUNAAB Community</p>
              <p className="text-sm text-ink-soft">
                Get personalized recommendations, save your favorite items, and stay updated.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href="/login"
              className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-brand-900 px-4 py-10 text-white lg:px-8">
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <BrandMark size="sm" />
              <span className="font-display text-sm font-semibold">
                Explore
                <br />
                FUNAAB
              </span>
            </div>
            <p className="mt-3 text-xs text-white/50">Connect · Discover · Grow</p>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">Quick Links</p>
            <ul className="flex flex-col gap-2 text-sm text-white/80">
              <li><Link href="/" className="hover:text-white">Home</Link></li>
              <li><Link href="/marketplace" className="hover:text-white">Marketplace</Link></li>
              <li><Link href="/events" className="hover:text-white">Events</Link></li>
              <li><Link href="/academics" className="hover:text-white">Academics</Link></li>
              <li><Link href="/explore" className="hover:text-white">Explore Campus</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">More</p>
            <ul className="flex flex-col gap-2 text-sm text-white/80">
              {routeEnabled("/communities") && (
                <li><Link href="/communities" className="hover:text-white">Communities</Link></li>
              )}
              <li><Link href="/login" className="hover:text-white">Log in</Link></li>
              <li><Link href="/signup" className="hover:text-white">Create account</Link></li>
              <li><Link href="/business/apply" className="hover:text-white">Own a business?</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-8 flex max-w-5xl flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row">
          <p>Federal University of Agriculture, Abeokuta (FUNAAB)</p>
          <p>Connect · Discover · Grow</p>
        </div>
      </footer>
    </div>
  );
}
