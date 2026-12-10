"use client";

import Link from "next/link";
import { WifiOff, GraduationCap, Compass, Home, RefreshCw } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 py-12 text-center">
      <div className="card max-w-md p-6 sm:p-8">
        <div className="mx-auto flex items-center justify-center gap-3">
          <BrandMark size="md" />
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <WifiOff className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <h1 className="font-display mt-5 text-xl font-semibold text-ink">
          You&apos;re offline right now
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Campus network signal looks weak or disconnected. You can still open pages you&apos;ve
          already loaded, including your class timetable and campus places.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/academics"
            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Open My Schedule
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/explore"
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Explore Halls
            </Link>
            <Link
              href="/"
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Home
            </Link>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-1 inline-flex min-h-10 items-center justify-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try reconnecting
          </button>
        </div>
      </div>
    </main>
  );
}
