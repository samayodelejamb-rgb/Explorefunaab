"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { HeroBanner } from "@/components/home/hero-banner";
import { QuickActionsGrid } from "@/components/home/quick-actions-grid";
import { YourDayPanel } from "@/components/home/your-day-panel";
import { PopularEventsCarousel } from "@/components/home/popular-events-carousel";
import { MarketplacePreview } from "@/components/home/marketplace-preview";
import { ExplorePlacesGrid } from "@/components/home/explore-places-grid";
import { WeatherWidget } from "@/components/home/weather-widget";
import { AnnouncementsFeed } from "@/components/home/announcements-feed";
import { TrendingSidebar } from "@/components/home/trending-sidebar";
import { StatusBanner } from "@/components/status-banner";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { useMyAcademics } from "@/lib/use-my-academics";
import {
  mapApiAnnouncement,
  mapApiBusiness,
  mapApiEvent,
  mapApiListing,
  mapApiPlace,
} from "@/lib/media-utils";
import { weather, quickActions, marketplaceCategories } from "@/lib/mock-data";

export function HomeDashboard({ initialBusinesses = null, initialEvents = null }) {
  const { weeklyTimetable, loadingAcademics } = useMyAcademics();
  const [events, setEvents] = useState(() =>
    Array.isArray(initialEvents) ? unwrapList(initialEvents).map(mapApiEvent) : []
  );
  const [businesses, setBusinesses] = useState(() =>
    Array.isArray(initialBusinesses) ? unwrapList(initialBusinesses).map(mapApiBusiness) : []
  );
  const [listings, setListings] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [places, setPlaces] = useState([]);
  const [placesGrid, setPlacesGrid] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadDashboard = useCallback(async ({ force = false } = {}) => {
    setLoadError("");
    const applyPlaces = (data) => {
      const placeRows = unwrapList(data).map(mapApiPlace);
      setPlaces(placeRows);
      const grouped = new Map();
      for (const p of placeRows) {
        if (!grouped.has(p.category)) {
          grouped.set(p.category, {
            id: p.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            label: p.category,
            count: 0,
            image: p.image,
          });
        }
        grouped.get(p.category).count += 1;
      }
      setPlacesGrid(
        Array.from(grouped.values()).map((g) => ({
          ...g,
          count: `${g.count} ${g.count === 1 ? "place" : "places"}`,
        }))
      );
      setLoading(false);
    };

    const [evRes, annRes, bizRes, listRes, placeRes] = await Promise.all([
      fetchWithSWR("/events/?page_size=12", {
        ttlMs: 180_000,
        force,
        onData: (data) => {
          setEvents(unwrapList(data).map(mapApiEvent));
          setLoading(false);
        },
      }),
      fetchWithSWR("/announcements/?page_size=8", {
        ttlMs: 120_000,
        force,
        onData: (data) => {
          setAnnouncements(unwrapList(data).map(mapApiAnnouncement));
          setLoading(false);
        },
      }),
      fetchWithSWR("/marketplace/businesses/?page_size=20", {
        ttlMs: 180_000,
        force,
        onData: (data) => {
          setBusinesses(unwrapList(data).map(mapApiBusiness));
          setLoading(false);
        },
      }),
      fetchWithSWR("/marketplace/listings/?page_size=12", {
        ttlMs: 120_000,
        force,
        onData: (data) => {
          setListings(unwrapList(data).map(mapApiListing));
          setLoading(false);
        },
      }),
      fetchWithSWR("/places/", {
        ttlMs: 600_000,
        maxStaleMs: 7 * 24 * 60 * 60 * 1000,
        force,
        onData: applyPlaces,
      }),
    ]);

    if (!evRes.ok && !annRes.ok && !bizRes.ok && !listRes.ok && !placeRes.ok) {
      setLoadError("Unable to refresh your feed right now. Check your connection and try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
  }, [loadDashboard]);

  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todaysLiveClasses = weeklyTimetable.filter((c) => c.day === todayName);
  const todaysEventsSummary = events.slice(0, 2).map((e) => ({
    id: e.id,
    title: e.title,
    venue: e.venue,
    time: e.date,
  }));
  const latestNotice = announcements[0]
    ? {
        id: announcements[0].id,
        text: announcements[0].body || announcements[0].title,
        source: announcements[0].source,
        verified: announcements[0].verified ?? true,
        postedAt: announcements[0].postedAt,
      }
    : null;

  const liveTrending = {
    Events: events.slice(0, 4).map((e) => ({
      id: e.id,
      title: e.title,
      meta: `${e.venue} · ${e.date}`,
      interested: e.interested,
      image: e.image,
    })),
    Vendors: businesses.slice(0, 4).map((b) => ({
      id: b.id,
      title: b.title,
      meta: b.category,
      interested: b.productsCount > 0 ? `${b.productsCount} items` : b.status,
      image: b.image,
    })),
    Places: places.slice(0, 4).map((p) => ({
      id: p.id,
      title: p.name,
      meta: p.category,
      interested: p.note || "Campus",
      image: p.image,
    })),
    Listings: listings.slice(0, 4).map((l) => ({
      id: l.id,
      title: l.title,
      meta: l.seller,
      interested: l.price,
      image: l.image,
    })),
  };

  return (
    <AppShell>
      {loadError && (
        <StatusBanner
          tone="error"
          className="mx-4 mt-4 lg:mx-6"
          action={
            <button
              type="button"
              onClick={() => loadDashboard({ force: true })}
              className="rounded-lg border border-tagred-text/35 bg-surface px-3 py-1.5 text-xs font-semibold text-tagred-text transition hover:bg-bg"
            >
              Retry
            </button>
          }
        >
          {loadError}
        </StatusBanner>
      )}

      <div className="grid gap-8 p-4 lg:grid-cols-[1fr_320px] lg:gap-6 lg:p-6">
        <div className="flex min-w-0 flex-col gap-8 lg:gap-6">
          <HeroBanner />
          <YourDayPanel
            classes={todaysLiveClasses}
            deadlines={[]}
            events={todaysEventsSummary}
            notice={latestNotice}
            loading={loading}
            loadingClasses={loadingAcademics}
          />
          <QuickActionsGrid actions={quickActions} />
          <ExplorePlacesGrid places={placesGrid} loading={loading} />
          <MarketplacePreview categories={marketplaceCategories} items={businesses} loading={loading} />
          <PopularEventsCarousel events={events} loading={loading} />
        </div>

        <div className="flex min-w-0 flex-col gap-8 lg:gap-6">
          <AnnouncementsFeed announcements={announcements} loading={loading} />
          <TrendingSidebar trending={liveTrending} loading={loading} />
          <WeatherWidget weather={weather} />
        </div>
      </div>
    </AppShell>
  );
}
