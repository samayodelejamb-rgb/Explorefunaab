"use client";

import { useState } from "react";
import { Flag, CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { useReports } from "@/lib/reports-context";

const FILTERS = ["Open", "Resolved", "All"];

export default function AdminReportsPage() {
  const { reports, resolveReport } = useReports();
  const [filter, setFilter] = useState("Open");

  const visible = filter === "All" ? reports : reports.filter((r) => r.status === filter.toLowerCase());

  return (
    <AdminShell>
      <PageHeader title="Reports" subtitle="User-submitted reports on listings, users, and events" />

      <div className="p-4 lg:p-6">
        <div className="mb-5 flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                filter === f
                  ? "border-brand-800 bg-brand-800 text-white"
                  : "border-line bg-surface text-ink-soft hover:border-brand-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {visible.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-tagred-bg text-tagred-text">
                  <Flag className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">{r.target}</p>
                  <p className="text-xs text-ink-soft">{r.reason}</p>
                  <p className="text-xs text-ink-faint">
                    Reported by {r.reportedBy} · {r.reportedAt}
                  </p>
                </div>
              </div>

              {r.status === "open" ? (
                <button
                  onClick={() => resolveReport(r.id)}
                  className="flex shrink-0 items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                </button>
              ) : (
                <span className="shrink-0 rounded-md bg-taggreen-bg px-2 py-0.5 text-[11px] font-medium text-taggreen-text">
                  Resolved
                </span>
              )}
            </div>
          ))}

          {visible.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-faint">No {filter.toLowerCase()} reports.</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
