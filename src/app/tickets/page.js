"use client";

import { FEATURES } from "@/lib/features";
import { ComingSoonPage } from "@/components/coming-soon";
import { Ticket, MapPin, CalendarDays } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { useTickets } from "@/lib/tickets-context";

function TicketsPageContent() {
  const { tickets } = useTickets();

  return (
    <AppShell>
      <PageHeader title="My Tickets" subtitle={`${tickets.length} event${tickets.length === 1 ? "" : "s"} secured`} />

      <div className="p-4 lg:p-6">
        {tickets.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <Ticket className="h-8 w-8 text-ink-faint" />
            <p className="text-sm font-medium text-ink">No tickets yet</p>
            <p className="text-sm text-ink-faint">Get a ticket for an event to see it here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tickets.map((t) => (
              <div key={t.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="bg-brand-600 px-4 py-3 text-white">
                  <p className="text-xs font-medium uppercase tracking-wide text-brand-100">Event Ticket</p>
                  <p className="text-sm font-semibold">{t.title}</p>
                </div>

                <div className="relative flex flex-col gap-2 p-4">
                  {/* Perforated-edge look, tying it visually to a real ticket stub */}
                  <div className="absolute -left-2.5 top-0 h-5 w-5 -translate-y-1/2 rounded-full bg-bg" />
                  <div className="absolute -right-2.5 top-0 h-5 w-5 -translate-y-1/2 rounded-full bg-bg" />

                  <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                    <CalendarDays className="h-3.5 w-3.5" /> {t.date}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                    <MapPin className="h-3.5 w-3.5" /> {t.venue}
                  </p>

                  <div className="mt-2 flex items-center justify-between border-t border-dashed border-line pt-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-ink-faint">Ticket Code</p>
                      <p className="font-mono text-sm font-semibold text-ink">{t.code}</p>
                    </div>
                    <span className="text-xs font-semibold text-brand-600">{t.price}</span>
                  </div>
                  <p className="text-[11px] text-ink-faint">Secured {t.issuedAt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function TicketsPage() {
  if (!FEATURES.ticketing) {
    return (
      <ComingSoonPage
        shell={AppShell}
        title="Tickets"
        message="Event ticketing is on the way. Events are listed for now, so you can see what is happening around campus." backHref="/events" backLabel="See events"
      />
    );
  }
  return <TicketsPageContent />;
}
