import { Bell, Wallet, CalendarCheck, BookOpen } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";

const TAG_STYLES = {
  Academic: "bg-tagblue-bg text-tagblue-text",
  Important: "bg-tagred-bg text-tagred-text",
  Event: "bg-taggreen-bg text-taggreen-text",
  Notice: "bg-tagyellow-bg text-tagyellow-text",
};

const TAG_ICONS = {
  Academic: BookOpen,
  Important: Wallet,
  Event: CalendarCheck,
  Notice: Bell,
};

export function AnnouncementsFeed({ announcements, loading = false }) {
  return (
    <div className="rise rise-1 card p-5">
      <SectionHeader icon={Bell} title="Announcements" viewAllHref="/academics" />

      {loading && announcements.length === 0 ? (
        <p className="py-4 text-center text-xs text-ink-faint">Loading announcements…</p>
      ) : announcements.length === 0 ? (
        <p className="py-4 text-center text-xs text-ink-faint">No announcements yet.</p>
      ) : (
        <div className="flex flex-col">
          {announcements.map((a, i) => {
            const Icon = TAG_ICONS[a.tag] ?? Bell;
            const style = TAG_STYLES[a.tag] ?? "bg-brand-50 text-brand-600";
            return (
              <div key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                {i < announcements.length - 1 && <span className="absolute left-4 top-9 h-[calc(100%-1.5rem)] w-px bg-line" />}
                <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style}`}>
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm font-semibold leading-snug text-ink">{a.title}</p>
                  <p className="mt-0.5 text-xs text-ink-faint">
                    {a.source} · {a.postedAt}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
