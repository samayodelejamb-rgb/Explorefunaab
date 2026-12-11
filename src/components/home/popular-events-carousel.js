"use client";

import { Flame, MapPin, Users, Check, CalendarDays, MessageCircle } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";
import { Photo } from "@/components/photo";
import { useTickets } from "@/lib/tickets-context";
import { FEATURES } from "@/lib/features";
import { buildEventTicketWhatsAppUrl } from "@/lib/media-utils";

const TONES = ["brand", "amber", "violet", "rose"];

function monthLabel(m) {
  return m.charAt(0) + m.slice(1).toLowerCase();
}

export function PopularEventsCarousel({ events, loading = false }) {
  const { getTicket, hasTicket } = useTickets();

  return (
    <section className="rise rise-3">
      <SectionHeader
        icon={Flame}
        iconClassName="bg-gradient-to-br from-amber-50 to-[#F1DCB6] text-[#8A5A1E]"
        title="Popular Events"
        subtitle="Don't miss out on what's happening around campus"
        viewAllHref="/events"
      />

      {loading && events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
          Loading campus events…
        </p>
      ) : events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
          No upcoming events posted yet.
        </p>
      ) : (
        <div className="scroll-row -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 pt-1">
        {events.map((e, i) => {
          const owned = hasTicket(e.id);
          const whatsappUrl = buildEventTicketWhatsAppUrl(e);
          return (
            <article key={e.id} className="card card-lift group flex w-72 shrink-0 snap-start flex-col overflow-hidden">
              <div className="relative">
                <Photo
                  src={e.image}
                  alt={e.title}
                  icon={CalendarDays}
                  tone={TONES[i % TONES.length]}
                  sizes="288px"
                  className="h-40"
                  imgClassName="transition duration-500 group-hover:scale-105"
                  scrim="bg-gradient-to-t from-black/45 via-transparent to-black/10"
                />
                <div className="absolute left-3 top-3 flex w-12 flex-col items-center rounded-xl border border-line bg-surface/95 px-1.5 py-1.5 shadow-md backdrop-blur-md">
                  <span className="font-display text-base font-semibold leading-none text-ink">{e.day}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600">
                    {monthLabel(e.month)}
                  </span>
                </div>
                <span className="absolute bottom-3 left-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-xs font-bold text-ink shadow-sm backdrop-blur-md">
                  {e.price}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <p className="eyebrow">{e.category}</p>
                  <h3 className="font-display mt-1 text-[0.95rem] font-semibold leading-snug text-ink">{e.title}</h3>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-faint" /> {e.venue}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-ink-faint">
                  <Users className="h-3.5 w-3.5 shrink-0" /> {e.interested} interested
                </p>

                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto flex items-center justify-center gap-1.5 rounded-full bg-brand-600 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {String(e.price || "").trim().toLowerCase() === "free" ? "RSVP on WhatsApp" : "Get Ticket"}
                  </a>
                ) : FEATURES.ticketing && (
                  <button
                    onClick={() => !owned && getTicket(e)}
                    disabled={owned}
                    className={`mt-auto flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                      owned ? "bg-taggreen-bg text-taggreen-text" : "bg-brand-600 text-white hover:bg-brand-700"
                    }`}
                  >
                    {owned ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Ticket Secured
                      </>
                    ) : (
                      "Get Ticket"
                    )}
                  </button>
                )}
              </div>
            </article>
          );
        })}
        </div>
      )}
    </section>
  );
}
