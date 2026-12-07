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
import { apiRequest, unwrapList } from "@/lib/api";
import { useMyAcademics } from "@/lib/use-my-academics";
import {
  mapApiAnnouncement,
  mapApiBusiness,
  mapApiEvent,
  mapApiListing,
  mapApiPlace,
} from "@/lib/media-utils";
import { weather, quickActions, marketplaceCategories } from "@/lib/mock-data";

export function HomeDashboard() {
  const { weeklyTimetable, loadingAcademics } = useMyAcademics();
  const [events, setEvents] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [listings, setListings] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [places, setPlaces] = useState([]);
  const [placesGrid, setPlacesGrid] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const [evRes, annRes, bizRes, listRes, placeRes] = await Promise.all([
      apiRequest("/events/?page_size=12", { auth: false }),
      apiRequest("/announcements/?page_size=8", { auth: false }),
      apiRequest("/marketplace/businesses/?page_size=20", { auth: false }),
      apiRequest("/marketplace/listings/?page_size=12", { auth: false }),
      apiRequest("/places/", { auth: false }),
    ]);

    if (evRes.ok) setEvents(unwrapList(evRes.data).map(mapApiEvent));
    if (annRes.ok) setAnnouncements(unwrapList(annRes.data).map(mapApiAnnouncement));
    if (bizRes.ok) setBusinesses(unwrapList(bizRes.data).map(mapApiBusiness));
    if (listRes.ok) setListings(unwrapList(listRes.data).map(mapApiListing));
    if (placeRes.ok) {
      const placeRows = unwrapList(placeRes.data).map(mapApiPlace);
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
    }

    if (!evRes.ok && !annRes.ok && !bizRes.ok && !listRes.ok && !placeRes.ok) {
      setLoadError("Could not reach the Explore FUNAAB backend server.");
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
    })),
    Vendors: businesses.slice(0, 4).map((b) => ({
      id: b.id,
      title: b.title,
      meta: b.category,
      interested: b.productsCount > 0 ? `${b.productsCount} items` : b.status,
    })),
    Places: places.slice(0, 4).map((p) => ({
      id: p.id,
      title: p.name,
      meta: p.category,
      interested: p.note || "Campus",
    })),
    Listings: listings.slice(0, 4).map((l) => ({
      id: l.id,
      title: l.title,
      meta: l.seller,
      interested: l.price,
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
              onClick={loadDashboard}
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
          <QuickActionsGrid actions={quickActions} />
          <YourDayPanel
            classes={todaysLiveClasses}
            deadlines={[]}
            events={todaysEventsSummary}
            notice={latestNotice}
            loading={loading}
            loadingClasses={loadingAcademics}
          />
          <PopularEventsCarousel events={events} loading={loading} />
          <MarketplacePreview categories={marketplaceCategories} items={businesses} loading={loading} />
          <ExplorePlacesGrid places={placesGrid} loading={loading} />
        </div>

        <div className="flex min-w-0 flex-col gap-8 lg:gap-6">
          <WeatherWidget weather={weather} />
          <AnnouncementsFeed announcements={announcements} loading={loading} />
          <TrendingSidebar trending={liveTrending} loading={loading} />
        </div>
      </div>
    </AppShell>
  );
}
