"use client";

import { useState } from "react";
import { TrendingUp, Users } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";
import { Photo } from "@/components/photo";

const TABS = ["Events", "Vendors", "Places", "Listings"];
const TONES = ["brand", "amber", "violet", "rose"];

export function TrendingSidebar({ trending, loading = false }) {
  const [tab, setTab] = useState("Events");
  const rows = trending?.[tab] ?? [];

  return (
    <div className="rise rise-2 card p-5">
      <SectionHeader icon={TrendingUp} title="Trending" viewAllHref="/explore" />

      <div role="tablist" className="mb-4 flex gap-1 rounded-full bg-bg p-1">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-full px-2 py-1.5 text-xs font-semibold transition ${
              tab === t ? "bg-surface text-brand-700 shadow-sm ring-1 ring-line" : "text-ink-faint hover:text-ink-soft"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading && rows.length === 0 ? (
        <p className="py-4 text-center text-xs text-ink-faint">Loading trending…</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-xs text-ink-faint">No {tab.toLowerCase()} available yet.</p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {rows.map((item, i) => (
            <div key={item.id} className="flex items-center gap-3">
              <span className="relative">
                <Photo
                  src={item.image}
                  alt={item.title}
                  icon={TrendingUp}
                  tone={TONES[i % TONES.length]}
                  compact
                  className="h-12 w-12 shrink-0 rounded-xl"
                />
                <span className="font-display absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-white ring-2 ring-surface">
                  {i + 1}
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                <p className="truncate text-xs text-ink-faint">{item.meta}</p>
              </div>
              <p className="flex shrink-0 items-center gap-1 text-xs font-medium text-ink-soft">
                <Users className="h-3.5 w-3.5 text-ink-faint" /> {item.interested}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
