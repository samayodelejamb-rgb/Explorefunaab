import Link from "next/link";
import { CalendarDays, ClipboardList, PartyPopper, AlertCircle, ArrowRight, MapPin } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";

const BAR_COLORS = ["bg-brand-500", "bg-accent-500", "bg-violet-600"];

function SubCard({ icon: Icon, tint, title, count, children, empty, footer, footerHref }) {
  const isEmpty = Array.isArray(children) ? children.length === 0 : !children;
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-bg/70 p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${tint}`}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
        </span>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {count !== undefined && (
          <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-soft ring-1 ring-line">
            {count}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {isEmpty ? <p className="text-sm text-ink-faint">{empty}</p> : children}
      </div>

      {footer && (
        <Link
          href={footerHref}
          className="group mt-4 flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
        >
          {footer}
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export function YourDayPanel({
  classes = [],
  deadlines = [],
  events = [],
  notice = null,
  loading = false,
  loadingClasses = false,
}) {
  const safeClasses = Array.isArray(classes) ? classes : [];
  const safeDeadlines = Array.isArray(deadlines) ? deadlines : [];
  const safeEvents = Array.isArray(events) ? events : [];
  const noticeText = typeof notice?.text === "string" ? notice.text.trim() : "";

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="rise rise-2 card p-5">
      <SectionHeader
        icon={CalendarDays}
        title="Your Day"
        subtitle={`Here's what's happening today, ${today}`}
        viewAllHref="/academics"
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <SubCard
          icon={CalendarDays}
          tint="bg-brand-100 text-brand-700"
          title="Today's Classes"
          count={safeClasses.length}
          empty={loadingClasses ? "Loading classes…" : "No classes today."}
          footer="View timetable"
          footerHref="/academics"
        >
          {safeClasses.map((c, i) => (
            <div key={c.id} className="flex gap-2.5">
              <span className={`w-1 shrink-0 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-faint">{c.time}</p>
                <p className="text-sm font-semibold text-ink">{c.course}</p>
                <p className="flex items-center gap-1 text-xs text-ink-faint">
                  <MapPin className="h-3 w-3" /> {c.venue}
                </p>
              </div>
            </div>
          ))}
        </SubCard>

        {safeDeadlines.length > 0 && (
          <SubCard
            icon={ClipboardList}
            tint="bg-tagred-bg text-tagred-text"
            title="Upcoming Deadline"
            count={safeDeadlines.length}
            empty="Nothing due soon."
            footer="View details"
            footerHref="/academics"
          >
            {safeDeadlines.map((d) => (
              <div key={d.id} className="flex gap-2.5">
                <span className="w-1 shrink-0 rounded-full bg-red-400" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{d.title}</p>
                  <p className="text-xs text-ink-faint">{d.due}</p>
                </div>
              </div>
            ))}
          </SubCard>
        )}

        <SubCard
          icon={AlertCircle}
          tint="bg-amber-50 text-amber-600"
          title="Important Notice"
          empty={loading ? "Loading notice…" : "No notices yet."}
          footer="View all notices"
          footerHref="/academics"
        >
          {noticeText ? (
            <p className="text-sm leading-relaxed text-ink-soft">{noticeText}</p>
          ) : null}
        </SubCard>

        <SubCard
          icon={PartyPopper}
          tint="bg-violet-50 text-violet-600"
          title="Upcoming Events"
          count={safeEvents.length}
          empty={loading ? "Loading events…" : "No upcoming events."}
          footer="View all events"
          footerHref="/events"
        >
          {safeEvents.map((e) => (
            <div key={e.id} className="flex gap-2.5">
              <span className="w-1 shrink-0 rounded-full bg-violet-500" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{e.title}</p>
                <p className="text-xs text-ink-faint">
                  {e.time}, {e.venue}
                </p>
              </div>
            </div>
          ))}
        </SubCard>
      </div>
    </section>
  );
}
