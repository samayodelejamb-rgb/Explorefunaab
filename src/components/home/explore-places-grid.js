import Link from "next/link";
import { Compass, ArrowUpRight } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";
import { Photo } from "@/components/photo";
import { placeIcon, placeTone } from "@/lib/place-style";

export function ExplorePlacesGrid({ places, loading = false }) {
  return (
    <section className="rise rise-4">
      <SectionHeader
        icon={Compass}
        title="Explore FUNAAB"
        subtitle="Lecture halls, CBT centres, food spots and hangouts, with directions"
        viewAllHref="/explore"
      />

      {loading && places.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
          Loading campus places…
        </p>
      ) : places.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
          No campus places available yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {places.map((p) => (
            <Link key={p.id} href="/explore" className="card card-lift group relative overflow-hidden">
              <Photo
                src={p.image}
                alt={p.label}
                icon={placeIcon(p.label)}
                tone={placeTone(p.label)}
                sizes="240px"
                className="h-24"
                imgClassName="transition duration-500 group-hover:scale-105"
              />
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{p.label}</p>
                  <p className="truncate text-xs text-ink-faint">{p.count}</p>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-bg text-ink-soft transition group-hover:bg-brand-600 group-hover:text-white">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
