"use client";

import { useState } from "react";
import { Globe, Trash2, ChevronDown, Clock, MapPin } from "lucide-react";
import { colleges } from "@/lib/mock-data";
import { plural } from "@/lib/plural";
import { formatScopeLabel } from "@/lib/academics-utils";

function groupByDepartmentLevel(items = []) {
  const groups = new Map();
  for (const item of items) {
    const label = formatScopeLabel(item.department || "Unspecified", item.level);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(item);
  }
  return Array.from(groups.entries());
}

export function PublishedTimetableCard({ update, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  const courseGroups = groupByDepartmentLevel(update.courses);
  const slotGroups = groupByDepartmentLevel(update.timetable);
  const allScopeKeys = Array.from(
    new Set([...courseGroups.map(([k]) => k), ...slotGroups.map(([k]) => k)])
  );
  const courseMap = new Map(courseGroups);
  const slotMap = new Map(slotGroups);

  const collegeName = colleges.find((c) => c.id === update.college)?.name ?? update.college;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Globe className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">{collegeName}</p>
            <p className="text-xs text-ink-faint">
              {update.semesterLabel} · Published {update.publishedAt} · {plural(update.courses.length, "course")},{" "}
              {plural(update.timetable.length, "slot")}
              {update.author ? ` · Published by ${update.author}` : ""}
            </p>
            {allScopeKeys.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(expanded ? allScopeKeys : allScopeKeys.slice(0, 6)).map((scope) => (
                  <span
                    key={scope}
                    className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700"
                  >
                    {scope}
                  </span>
                ))}
                {!expanded && allScopeKeys.length > 6 && (
                  <span className="rounded-full bg-bg px-2.5 py-0.5 text-[11px] font-medium text-ink-faint ring-1 ring-line">
                    +{allScopeKeys.length - 6} more
                  </span>
                )}
              </div>
            )}
            {update.note && <p className="mt-1.5 text-sm text-ink-soft">{update.note}</p>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-brand-300"
          >
            Details <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? "rotate-180" : ""}`} />
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(update.id)}
              className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-line bg-bg p-4">
          {allScopeKeys.map((scope) => {
            const courses = courseMap.get(scope) ?? [];
            const slots = slotMap.get(scope) ?? [];
            return (
              <div key={scope} className="mb-4 last:mb-0">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-700">{scope}</p>
                {courses.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    {courses.map((c) => (
                      <p key={c.id} className="text-sm text-ink-soft">
                        <span className="font-medium text-ink">{c.code}</span> — {c.title} · {c.units} units
                        {c.lecturer ? ` · ${c.lecturer}` : ""}
                      </p>
                    ))}
                  </div>
                )}
                {slots.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1 border-t border-line/60 pt-2">
                    {slots.map((s) => (
                      <p key={s.id} className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                        <span className="font-semibold text-ink">{s.day}</span>
                        <span className="inline-flex items-center gap-1 text-ink-faint">
                          <Clock className="h-3 w-3" /> {s.time}
                        </span>
                        <span className="font-medium text-brand-700">{s.course}</span>
                        <span className="inline-flex items-center gap-1 text-ink-faint">
                          <MapPin className="h-3 w-3" /> {s.venue}
                        </span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {allScopeKeys.length === 0 && (
            <p className="text-xs text-ink-faint">No courses or slots attached to this package.</p>
          )}
        </div>
      )}
    </div>
  );
}
