"use client";

import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  ShoppingBag,
  Store,
} from "lucide-react";

function renderInlineFormatting(line) {
  const segments = String(line || "").split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return segments.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-bg px-1.5 py-0.5 font-mono text-[0.85em] text-brand-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

/**
 * Pure-React markdown-lite text formatter (bold, inline code, bullet lists,
 * paragraphs) without using dangerouslySetInnerHTML.
 */
export function FormattedAssistantText({ text }) {
  const blocks = String(text || "").split(/\n{2,}/);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-ink">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").filter((l) => l.trim().length > 0);
        const allBullets = lines.length > 0 && lines.every((l) => /^\s*[-*]\s+/.test(l));

        if (allBullets) {
          return (
            <ul key={bIdx} className="space-y-1.5 pl-4">
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="list-disc text-ink-soft marker:text-brand-600">
                  {renderInlineFormatting(line.replace(/^\s*[-*]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        const headerIdx = lines.findIndex((l) => /^\s*[-*]\s+/.test(l));
        if (headerIdx > 0) {
          const intro = lines.slice(0, headerIdx);
          const bullets = lines.slice(headerIdx);
          return (
            <div key={bIdx} className="space-y-1.5">
              {intro.map((l, i) => (
                <p key={i}>{renderInlineFormatting(l)}</p>
              ))}
              <ul className="space-y-1.5 pl-4">
                {bullets.map((l, i) => (
                  <li key={i} className="list-disc text-ink-soft marker:text-brand-600">
                    {renderInlineFormatting(l.replace(/^\s*[-*]\s+/, ""))}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-wrap">
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
}

function TimetableCard({ data }) {
  const slots = data?.slots || [];
  const courses = data?.courses || [];
  const profile = data?.profile || {};
  if (!slots.length && !courses.length) return null;

  return (
    <div className="rounded-2xl border border-line bg-bg/65 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          Timetable{data?.dayFilter ? ` · ${data.dayFilter}` : ""}
          {profile?.department ? ` · ${profile.department}` : ""}
        </span>
        <Link
          href="/academics"
          className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          Open Academics →
        </Link>
      </div>

      {slots.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {slots.slice(0, 6).map((slot, idx) => (
            <div
              key={slot.id || idx}
              className="rounded-xl border border-line bg-surface p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">{slot.course}</span>
                <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700">
                  {slot.day}
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1 text-ink-soft">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                {slot.time}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-ink-faint">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                {slot.venue}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {courses.slice(0, 6).map((c, idx) => (
            <span
              key={c.id || idx}
              className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink-soft"
            >
              <strong className="text-ink">{c.code}</strong> · {c.title}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function MaterialsCard({ data }) {
  const materials = data?.materials || [];
  if (!materials.length) return null;

  return (
    <div className="rounded-2xl border border-line bg-bg/65 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Course Materials & Past Questions ({materials.length})
        </span>
        <Link
          href="/academics/materials"
          className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          Browse Materials →
        </Link>
      </div>
      <div className="space-y-2">
        {materials.slice(0, 4).map((m) => (
          <div key={m.id} className="rounded-xl border border-line bg-surface p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-semibold text-ink">
                {m.course_code} — {m.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700">
                <FileText className="h-3 w-3" aria-hidden="true" />
                {m.kind}
                {m.total_pages ? ` · ${m.total_pages}p PDF` : ""}
              </span>
            </div>
            {m.excerpt && <p className="mt-1.5 line-clamp-3 leading-relaxed text-ink-soft">{m.excerpt}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function PlacesCard({ data }) {
  const places = data?.places || [];
  const roomHints = data?.roomHints || [];
  if (!places.length && !roomHints.length) return null;

  return (
    <div className="rounded-2xl border border-line bg-bg/65 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          Lecture Hall & Campus Navigation{data?.originName ? ` · From ${data.originName}` : ""} ({places.length})
        </span>
        <Link
          href="/explore"
          className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          Open Explore →
        </Link>
      </div>

      {roomHints.length > 0 && (
        <div className="mb-2.5 rounded-xl border border-brand-200 bg-brand-50/70 px-3 py-2 text-xs text-brand-700">
          {roomHints.map((hint, idx) => (
            <p key={idx}>{hint}</p>
          ))}
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {places.slice(0, 4).map((place) => (
          <div key={place.id} className="flex flex-col rounded-xl border border-line bg-surface p-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-ink">{place.name}</p>
                {place.shuttleStop && (
                  <p className="mt-0.5 text-[11px] font-medium text-brand-700">
                    Shuttle: {place.shuttleStop}
                  </p>
                )}
              </div>
              <span className="shrink-0 rounded bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-medium text-brand-700">
                {place.category}
              </span>
            </div>

            {Array.isArray(place.steps) && place.steps.length > 0 ? (
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-ink-soft">
                {place.steps.map((step, sIdx) => (
                  <li key={sIdx}>{step}</li>
                ))}
              </ol>
            ) : (
              place.note && <p className="mt-1.5 text-ink-soft">{place.note}</p>
            )}

            {place.mapsUrl && (
              <a
                href={place.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex w-fit items-center gap-1.5 pt-2.5 font-semibold text-brand-700 hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Get Directions <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MarketplaceCard({ data }) {
  const businesses = data?.businesses || [];
  const products = data?.products || [];
  const listings = data?.listings || [];
  if (!businesses.length && !products.length && !listings.length) return null;

  return (
    <div className="rounded-2xl border border-line bg-bg/65 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
          FUNAAB Marketplace Matches
        </span>
        <Link
          href="/marketplace"
          className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          Open Marketplace →
        </Link>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {products.slice(0, 4).map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-surface p-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-ink">{p.name}</p>
              <span className="shrink-0 font-semibold text-brand-700">{p.price}</span>
            </div>
            <p className="mt-0.5 text-ink-soft">
              {p.businessName} · {p.businessLocation}
            </p>
            {p.businessPhone && (
              <a
                href={`tel:${p.businessPhone}`}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink-faint hover:text-brand-700"
              >
                <Phone className="h-3 w-3" aria-hidden="true" /> {p.businessPhone}
              </a>
            )}
          </div>
        ))}

        {businesses.slice(0, 2).map((b) => (
          <div key={b.id} className="rounded-xl border border-line bg-surface p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1 font-semibold text-ink">
                <Store className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                {b.name}
              </p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                  b.isOpen ? "bg-taggreen-bg text-taggreen-text" : "bg-tagred-bg text-tagred-text"
                }`}
              >
                {b.isOpen ? "Open" : "Closed"}
              </span>
            </div>
            <p className="mt-1 text-ink-soft">
              {b.location} · {b.hours}
            </p>
          </div>
        ))}

        {listings.slice(0, 2).map((l) => (
          <div key={l.id} className="rounded-xl border border-line bg-surface p-2.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-ink">{l.title}</p>
              <span className="font-semibold text-brand-700">{l.price}</span>
            </div>
            <p className="mt-0.5 text-ink-soft">
              Student listing · {l.sellerName} ({l.condition})
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventsCard({ data }) {
  const events = data?.events || [];
  const announcements = data?.announcements || [];
  if (!events.length && !announcements.length) return null;

  return (
    <div className="rounded-2xl border border-line bg-bg/65 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          Campus Events & Announcements
        </span>
        <Link
          href="/events"
          className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline"
        >
          View Events →
        </Link>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {events.slice(0, 4).map((ev) => (
          <div key={ev.id} className="rounded-xl border border-line bg-surface p-2.5 text-xs">
            <p className="font-semibold text-ink">{ev.title}</p>
            <p className="mt-1 text-ink-soft">
              {ev.dateLabel} · {ev.venue}
            </p>
            <span className="mt-1 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-medium text-brand-700">
              {ev.priceLabel}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders structured campus cards emitted by AI SDK tool calls (`tool-<name>` parts).
 */
export function AssistantToolPart({ part }) {
  if (!part || !part.type?.startsWith("tool-")) return null;

  const isRunning = part.state === "input-streaming" || part.state === "input-available";
  if (isRunning) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/80 px-3 py-1 text-xs text-ink-soft">
        <span className="h-2 w-2 animate-pulse rounded-full bg-brand-600" />
        Searching FUNAAB data…
      </div>
    );
  }

  if (part.state === "output-error") {
    return null;
  }

  const output = part.output;
  if (!output) return null;

  switch (part.type) {
    case "tool-getMyTimetableAndCourses":
      return <TimetableCard data={output} />;
    case "tool-searchCourseMaterials":
      return <MaterialsCard data={output} />;
    case "tool-searchCampusPlaces":
      return <PlacesCard data={output} />;
    case "tool-searchMarketplace":
      return <MarketplaceCard data={output} />;
    case "tool-getCampusEventsAndNotices":
      return <EventsCard data={output} />;
    default:
      return null;
  }
}
