"use client";

import { ShieldAlert, Check, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { useAdminStore } from "@/lib/admin-store";

export default function AdminModerationPage() {
  const { moderation: queue, resolveModerationItem } = useAdminStore();

  return (
    <AdminShell>
      <PageHeader title="Moderation Queue" subtitle="Flagged listings and events awaiting review" />

      <div className="p-4 lg:p-6">
        <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {queue.map((item) => (
            <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-tagyellow-bg text-tagyellow-text">
                  <ShieldAlert className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-medium text-ink-faint">{item.type}</p>
                  <p className="text-sm font-semibold text-ink">{item.title}</p>
                  <p className="text-xs text-ink-soft">{item.reason}</p>
                  <p className="text-xs text-ink-faint">
                    Flagged by {item.reportedBy} · {item.reportedAt}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => resolveModerationItem(item.id, "Dismissed flag on")}
                  className="flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Check className="h-3.5 w-3.5" /> Dismiss Flag
                </button>
                <button
                  onClick={() => resolveModerationItem(item.id, "Removed")}
                  className="flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove Content
                </button>
              </div>
            </div>
          ))}

          {queue.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-faint">Queue is clear — nothing to review.</p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
