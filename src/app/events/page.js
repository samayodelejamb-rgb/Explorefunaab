"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Users, Check, Ticket, CalendarDays, Clock, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { StatusBanner } from "@/components/status-banner";
import { CardSkeletonGrid } from "@/components/card-skeleton-grid";
import { useTickets } from "@/lib/tickets-context";
import { eventCategories } from "@/lib/mock-data";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { buildEventTicketWhatsAppUrl, mapApiEvent } from "@/lib/media-utils";
import { FEATURES } from "@/lib/features";

const TONES = ["brand", "amber", "violet", "rose"];

const EVENT_REPORT_REASONS = [
  "Misleading or fake event",
  "Wrong date, time or venue",
  "Inappropriate content",
  "Duplicate or spam",
  "Other",
];

function monthLabel(m) {
  return m.charAt(0) + m.slice(1).toLowerCase();
}

function DateBadge({ e }) {
  return (
    <div className="absolute left-3 top-3 flex w-12 flex-col items-center rounded-xl border border-line bg-surface/95 px-1.5 py-1.5 shadow-md backdrop-blur-md">
      <span className="font-display text-base font-semibold leading-none text-ink">{e.day}</span>
      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600">{monthLabel(e.month)}</span>
    </div>
  );
}

function TicketButton({ e, large = false }) {
  const { getTicket, hasTicket } = useTickets();
  const whatsappUrl = buildEventTicketWhatsAppUrl(e);
  if (whatsappUrl) {
    return (
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 rounded-full bg-brand-600 font-semibold text-white transition hover:bg-brand-700 ${
          large ? "px-6 py-2.5 text-sm" : "px-4 py-2 text-xs"
        }`}
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        {String(e.price || "").trim().toLowerCase() === "free" ? "RSVP on WhatsApp" : "Get Ticket"}
      </a>
    );
  }
  if (!FEATURES.ticketing) return null;
  const owned = hasTicket(e.id);
  return (
    <button
      onClick={() => !owned && getTicket(e)}
      disabled={owned}
      className={`flex items-center gap-1.5 rounded-full font-semibold transition ${
        large ? "px-6 py-2.5 text-sm" : "px-4 py-2 text-xs"
      } ${owned ? "bg-taggreen-bg text-taggreen-text" : "bg-brand-600 text-white hover:bg-brand-700"}`}
    >
      {owned ? (
        <>
          <Check className="h-3.5 w-3.5" /> Ticket Secured
        </>
      ) : (
        "Get Ticket"
      )}
    </button>
  );
}

function FeaturedEvent({ e }) {
  return (
    <article className="rise card group grid overflow-hidden lg:grid-cols-[1.15fr_1fr]">
      <div className="relative">
        <Photo
          src={e.image}
          alt={e.title}
          icon={CalendarDays}
          tone="brand"
          priority
          sizes="(min-width: 1024px) 520px, 380px"
          className="h-64 lg:h-full lg:min-h-[22rem]"
          imgClassName="transition duration-700 group-hover:scale-105"
          scrim="bg-gradient-to-t from-black/40 via-transparent to-transparent"
        />
        <DateBadge e={e} />
        <span className="absolute bottom-4 left-4 rounded-full bg-accent-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
          Next up
        </span>
      </div>

      <div className="flex flex-col gap-3 p-6 lg:p-8">
        <p className="eyebrow">{e.category}</p>
        <h2 className="font-display text-2xl font-semibold leading-tight text-ink lg:text-[1.9rem]">{e.title}</h2>
        <p className="text-sm leading-relaxed text-ink-soft">{e.description}</p>

        <dl className="mt-1 flex flex-col gap-2 text-sm text-ink-soft">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-brand-600" /> {e.date}
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 text-brand-600" /> {e.venue}
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 text-brand-600" /> {e.interested} interested
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <span className="font-display text-2xl font-semibold text-ink">{e.price}</span>
          <div className="flex items-center gap-3">
            <ReportButton target={`Event: ${e.title}`} reasons={EVENT_REPORT_REASONS} />
            <TicketButton e={e} large />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function EventsPage() {
  const [category, setCategory] = useState("All");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetchWithSWR("/events/?page_size=50", {
      ttlMs: 180_000,
      maxStaleMs: 24 * 60 * 60 * 1000,
      onData: (data) => {
        if (!active) return;
        setEvents(unwrapList(data).map(mapApiEvent));
        setLoadError("");
        setLoading(false);
      },
    }).then((res) => {
      if (!active) return;
      if (!res.ok) {
        setEvents((prev) => {
          if (prev.length === 0) setLoadError("Couldn't load campus events right now. Check your connection and try again.");
          return prev;
        });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const visible = category === "All" ? events : events.filter((e) => e.category === category);
  const [featured, ...rest] = visible;

  return (
    <AppShell>
      <PageHeader eyebrow="What's on" title="Events" subtitle="Everything happening around FUNAAB, in one place">
        {FEATURES.ticketing && (
          <Link
            href="/tickets"
            className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-brand-700 hover:border-brand-300"
          >
            <Ticket className="h-4 w-4" /> My Tickets
          </Link>
        )}
      </PageHeader>

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

        <div className="scroll-row flex gap-2 overflow-x-auto pb-1">
          {eventCategories.map((c) => (
            <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
              {c}
            </FilterChip>
          ))}
        </div>

        {loading && events.length === 0 ? (
          <CardSkeletonGrid count={6} columns="sm:grid-cols-2 lg:grid-cols-3" imageHeight="h-40" />
        ) : (
          <>
            {featured && <FeaturedEvent e={featured} />}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((e, i) => (
                <article key={e.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden ${i >= 6 ? "cv-card" : ""}`}>
                  <div className="relative">
                    <Photo
                      src={e.image}
                      alt={e.title}
                      icon={CalendarDays}
                      tone={TONES[(i + 1) % TONES.length]}
                      priority={i < 3}
                      sizes="(min-width: 1024px) 320px, (min-width: 640px) 300px, 360px"
                      className="h-40"
                      imgClassName="transition duration-500 group-hover:scale-105"
                      scrim="bg-gradient-to-t from-black/40 via-transparent to-black/10"
                    />
                    <DateBadge e={e} />
                    <span className="absolute bottom-3 left-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-xs font-bold text-ink shadow-sm backdrop-blur-md">
                      {e.price}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <p className="eyebrow">{e.category}</p>
                    <h3 className="font-display text-lg font-semibold leading-snug text-ink">{e.title}</h3>
                    <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">{e.description}</p>
                    <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-faint" /> {e.venue}, {e.date}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                      <Users className="h-3.5 w-3.5 shrink-0" /> {e.interested} interested
                    </p>

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <ReportButton target={`Event: ${e.title}`} reasons={EVENT_REPORT_REASONS} />
                      <TicketButton e={e} />
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {visible.length === 0 && (
              <p className="py-12 text-center text-sm text-ink-faint">
                {category === "All" ? "No upcoming events right now." : `No ${category} events right now.`}
              </p>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
