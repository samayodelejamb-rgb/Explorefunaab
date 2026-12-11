"use client";

import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Store,
} from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/media-utils";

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

function TimetableCard({ data, allowSingle = false }) {
  const slots = data?.slots || [];
  if (slots.length < (allowSingle ? 1 : 2)) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {slots.slice(0, 4).map((slot, idx) => (
        <Link
          key={slot.id || `${slot.course}-${slot.day}-${slot.time}-${idx}`}
          href="/academics"
          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs transition hover:border-brand-300"
        >
          <GraduationCap className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
          <span className="font-semibold text-ink">{slot.course}</span>
          <span className="text-ink-soft">
            {slot.day.slice(0, 3)} · {slot.time}
          </span>
          <span className="inline-flex items-center gap-0.5 text-ink-faint">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            {slot.venue}
          </span>
          {slot.venue_meta?.capacity && (
            <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-medium text-brand-700">
              {slot.venue_meta.capacity} cap
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

function MaterialsCard({ data }) {
  const materials = data?.materials || [];
  if (!materials.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {materials.slice(0, 2).map((m) => (
        <Link
          key={m.id}
          href="/academics/materials"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs transition hover:border-brand-300"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
          <span className="font-semibold text-ink">
            {m.course_code} — {m.title}
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-medium text-brand-700">
            <FileText className="h-3 w-3" aria-hidden="true" />
            {m.total_pages ? `${m.total_pages}p PDF` : m.kind}
          </span>
        </Link>
      ))}
    </div>
  );
}

function PlacesCard({ data }) {
  const places = data?.places || [];
  if (!places.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {places.slice(0, 3).map((place) => (
        <div
          key={place.id}
          className="inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Compass className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
            {place.name}
          </span>
          {place.venueMeta?.building && (
            <span className="text-ink-soft">
              · {place.venueMeta.building}
              {place.venueMeta.floor ? ` (${place.venueMeta.floor})` : ""}
              {place.venueMeta.capacity ? ` · ${place.venueMeta.capacity} cap` : ""}
            </span>
          )}
          {place.shuttleStop && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
              {place.shuttleStop}
            </span>
          )}
          {place.mapsUrl && (
            <a
              href={place.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
            >
              Directions <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

function MarketplaceCard({ data }) {
  const products = data?.products || [];
  const businesses = products.length ? [] : data?.businesses || [];
  const listings = products.length || businesses.length ? [] : data?.listings || [];
  if (!products.length && !businesses.length && !listings.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {products.slice(0, 3).map((p) => (
        <div
          key={p.id}
          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs"
        >
          <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
          <span className="font-semibold text-ink">{p.name}</span>
          <span className="font-semibold text-brand-700">{p.price}</span>
          <span className="text-ink-soft">· {p.businessName}</span>
          {p.businessPhone && (
            <a
              href={buildWhatsAppUrl(
                p.businessPhone,
                `Hello ${p.businessName}, I saw ${p.name} (${p.price}) on Explore FUNAAB.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
            >
              <MessageCircle className="h-3 w-3" aria-hidden="true" /> WhatsApp
            </a>
          )}
        </div>
      ))}

      {businesses.slice(0, 2).map((b) => (
        <div
          key={b.id}
          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs"
        >
          <Store className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
          <span className="font-semibold text-ink">{b.name}</span>
          <span className="text-ink-soft">· {b.location}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
              b.isOpen ? "bg-taggreen-bg text-taggreen-text" : "bg-tagred-bg text-tagred-text"
            }`}
          >
            {b.isOpen ? "Open" : "Closed"}
          </span>
        </div>
      ))}

      {listings.slice(0, 2).map((l) => (
        <div
          key={l.id}
          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs"
        >
          <span className="font-semibold text-ink">{l.title}</span>
          <span className="font-semibold text-brand-700">{l.price}</span>
          <span className="text-ink-soft">· {l.sellerName}</span>
        </div>
      ))}
    </div>
  );
}

function EventsCard({ data }) {
  const events = data?.events || [];
  if (!events.length) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {events.slice(0, 2).map((ev) => (
        <Link
          key={ev.id}
          href="/events"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-bg/70 px-3 py-2 text-xs transition hover:border-brand-300"
        >
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
          <span className="font-semibold text-ink">{ev.title}</span>
          <span className="text-ink-soft">
            · {ev.dateLabel} ({ev.venue})
          </span>
        </Link>
      ))}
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
    case "tool-searchMasterTimetable":
      return <TimetableCard data={output} allowSingle />;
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
