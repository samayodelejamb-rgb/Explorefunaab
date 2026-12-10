import Link from "next/link";
import { Compass, GraduationCap, Home, Search } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export const metadata = {
  title: "Page Not Found",
  description: "We couldn't find that Explore FUNAAB page.",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-ink">
      <div className="card w-full max-w-md p-7 text-center">
        <div className="mx-auto flex w-fit items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2 shadow-xs">
          <BrandMark size="md" />
          <span className="font-display text-sm font-semibold text-ink">Explore FUNAAB</span>
        </div>

        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-brand-700">404</p>
        <h1 className="font-display mt-1 text-xl font-bold text-ink">That page couldn&apos;t be found</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          The link may have moved or been mistyped. Jump back to your timetable, campus halls, or home page.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/academics"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Schedule
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <Compass className="h-3.5 w-3.5" />
              Halls
            </Link>
            <Link
              href="/search"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
