"use client";

import { useEffect, useState } from "react";
import { Navigation, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { StatusBanner } from "@/components/status-banner";
import { CardSkeletonGrid } from "@/components/card-skeleton-grid";
import { PLACE_CATEGORIES } from "@/lib/mock-data";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { mapApiPlace } from "@/lib/media-utils";
import { placeIcon, placeTone } from "@/lib/place-style";

const REPORT_REASONS = ["A place is missing", "Wrong location or name", "This place has closed", "Other"];

// With real coordinates this opens an exact pin; without them it searches
// Google Maps by name. Either way it's an ordinary link, so no map software
// and no backend are needed.
function directionsUrl(place) {
  if (place.lat != null && place.lng != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, FUNAAB, Abeokuta`)}`;
}

export default function ExplorePage() {
  const [category, setCategory] = useState(null);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetchWithSWR("/places/", {
      ttlMs: 600_000,
      maxStaleMs: 7 * 24 * 60 * 60 * 1000,
      onData: (data) => {
        if (!active) return;
        setPlaces(unwrapList(data).map(mapApiPlace));
        setLoadError("");
        setLoading(false);
      },
    }).then((res) => {
      if (!active) return;
      if (!res.ok) {
        setPlaces((prev) => {
          if (prev.length === 0) setLoadError("Couldn't load campus places right now. Check your connection and try again.");
          return prev;
        });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const q = query.trim().toLowerCase();
  const visible = places.filter(
    (p) =>
      (!category || p.category === category) &&
      (!q || [p.name, p.category, p.note].some((f) => f.toLowerCase().includes(q)))
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Around campus"
        title="Explore"
        subtitle="Find lecture halls, CBT centres, food spots and hangouts around FUNAAB, with directions"
      />

      <div className="flex flex-col gap-5 p-4 lg:p-6">
        {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a hall, centre or spot"
            aria-label="Search places"
            className="w-full rounded-full border border-line bg-surface py-3 pl-11 pr-4 text-sm text-ink shadow-[var(--shadow-card)] transition placeholder:text-ink-faint focus:border-brand-300 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
        </div>

        <div className="scroll-row flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={!category} onClick={() => setCategory(null)}>
            All ({places.length})
          </FilterChip>
          {PLACE_CATEGORIES.map((c) => (
            <FilterChip
              key={c}
              icon={placeIcon(c)}
              active={category === c}
              onClick={() => setCategory(category === c ? null : c)}
            >
              {c} ({places.filter((p) => p.category === c).length})
            </FilterChip>
          ))}
        </div>

        {loading && places.length === 0 ? (
          <CardSkeletonGrid count={6} columns="sm:grid-cols-2 lg:grid-cols-3" imageHeight="h-32" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {visible.map((place, i) => (
              <article key={place.id} className={`rise rise-${Math.min((i % 6) + 1, 4)} card card-lift group flex flex-col overflow-hidden ${i >= 6 ? "cv-card" : ""}`}>
                <div className="relative">
                  <Photo
                    src={place.image}
                    alt={place.name}
                    icon={placeIcon(place.category)}
                    tone={placeTone(place.category)}
                    priority={i < 3}
                    sizes="(min-width: 1024px) 320px, (min-width: 640px) 300px, 340px"
                    className="h-32"
                    imgClassName="transition duration-500 group-hover:scale-105"
                    scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
                    {place.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <h3 className="font-display text-base font-semibold leading-snug text-ink">{place.name}</h3>
                  <p className="text-sm leading-relaxed text-ink-soft">{place.note}</p>
                  <a
                    href={directionsUrl(place)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto flex w-fit items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    <Navigation className="h-3.5 w-3.5" /> Get directions
                  </a>
                </div>
              </article>
            ))}

            {visible.length === 0 && (
              <p className="col-span-full py-12 text-center text-sm text-ink-faint">No places match your search.</p>
            )}
          </div>
        )}

        <div className="card flex flex-wrap items-center justify-between gap-3 !bg-brand-50 px-5 py-4 text-sm text-brand-800">
          <p>This list is being built with students. Is a place missing or wrong?</p>
          <ReportButton target="Places: missing or wrong place" reasons={REPORT_REASONS} />
        </div>
      </div>
    </AppShell>
  );
}
