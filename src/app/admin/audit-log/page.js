"use client";

import { FEATURES } from "@/lib/features";
import { ComingSoonPage } from "@/components/coming-soon";
import { ScrollText } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { useAdminStore } from "@/lib/admin-store";

function AdminAuditLogPageContent() {
  const { auditLog } = useAdminStore();

  return (
    <AdminShell>
      <PageHeader title="Audit Log" subtitle="Every action taken across the Admin Platform, in order" />

      <div className="p-4 lg:p-6">
        <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {auditLog.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 p-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <ScrollText className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink">
                  <span className="font-semibold">{entry.actor}</span> {entry.action.toLowerCase()}{" "}
                  <span className="font-medium">{entry.target}</span>
                </p>
                <p className="text-xs text-ink-faint">{entry.at}</p>
              </div>
            </div>
          ))}

          {auditLog.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-faint">
              No actions yet — approve a business, suspend a user, or resolve a report to see it show up here.
            </p>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

export default function AdminAuditLogPage() {
  if (!FEATURES.adminAnalytics) {
    return (
      <ComingSoonPage
        shell={AdminShell}
        title="Audit log"
        message="The audit log page will switch on with the backend. Activity is still recorded." backHref="/admin" backLabel="Back to dashboard"
      />
    );
  }
  return <AdminAuditLogPageContent />;
}
