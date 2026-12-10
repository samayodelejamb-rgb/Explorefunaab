"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, CalendarDays, Sparkles } from "lucide-react";
import { Photo } from "@/components/photo";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";

const SHORTCUTS = ["Timetable", "Past questions", "Suya", "Lecture halls"];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HeroBanner() {
  const router = useRouter();
  const { session } = useAuth();
  const [query, setQuery] = useState("");

  const firstName = session?.name ? session.name.split(" ")[0] : "Student";
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  function go(term) {
    const q = term.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <section className="rise relative overflow-hidden rounded-3xl shadow-[var(--shadow-lift)]">
      <div className="relative flex min-h-[19rem] flex-col justify-between gap-8 px-6 py-7 sm:min-h-[22rem] sm:px-9 sm:py-9">
        <Photo
          src="/images/funaab-gate.jpg"
          alt="The FUNAAB main gate"
          priority
          sizes="(min-width: 1024px) 800px, 100vw"
          className="absolute inset-0"
          imgClassName="scale-110 object-[center_30%]"
        />
        {/* dark on the left where the words sit, clear photo on the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-900/90 via-brand-900/55 to-brand-900/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/60 via-transparent to-transparent" />

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-sm">
            <CalendarDays className="h-3.5 w-3.5" /> {today}
          </span>
          <h1 className="font-display mt-4 max-w-md text-3xl font-semibold leading-[1.1] text-white sm:text-[2.5rem]">
            {greeting()},
            <br />
            {firstName}
          </h1>
          <p className="mt-2 text-sm text-white/85">What are you looking for today?</p>
        </div>

        <div className="relative max-w-xl">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              go(query);
            }}
            className="flex items-center gap-2 rounded-full border border-line bg-surface/95 p-1.5 pl-5 shadow-lg backdrop-blur-md"
          >
            <Search className="h-4 w-4 shrink-0 text-ink-faint" />
            <input
              type="search"
              aria-label="Search Explore FUNAAB"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anything on campus"
              className="w-full bg-transparent py-1.5 text-sm text-ink placeholder:text-ink-faint focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition hover:bg-brand-700"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="scroll-row mt-3 flex gap-2 overflow-x-auto">
            {FEATURES.assistant && (
              <Link
                href="/assistant"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-400 px-3 py-1 text-xs font-semibold text-[#0A2717] shadow-sm transition hover:bg-accent-500"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Ask FUNAAB AI
              </Link>
            )}
            {SHORTCUTS.map((t) => (
              <button
                key={t}
                onClick={() => go(t)}
                className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-white/25"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
