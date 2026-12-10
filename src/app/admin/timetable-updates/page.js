"use client";

import { useEffect } from "react";
import { ListChecks } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { TimetableUpdateForm } from "@/components/timetable-update-form";
import { PublishedTimetableCard } from "@/components/published-timetable-card";
import { useAdminStore } from "@/lib/admin-store";

export default function AdminTimetableUpdatesPage() {
  const { timetableUpdates, publishTimetableUpdate, deleteTimetableUpdate, ensureTimetablesLoaded } = useAdminStore();

  useEffect(() => {
    ensureTimetablesLoaded({ bypassProxy: true });
  }, [ensureTimetablesLoaded]);

  return (
    <AdminShell>
      <PageHeader title="Timetable Updates" subtitle="Publish semester-level course & timetable packages" />

      <div className="p-4 lg:p-6">
        <TimetableUpdateForm
          onSubmit={publishTimetableUpdate}
          title="Publish an update"
          description="Semester-level courses & timetable by department and level. Published changes go live on /academics immediately."
          submitLabel="Publish — live immediately"
          successMessage={(e) => `Published: ${e.college} — ${e.semesterLabel} · now live on /academics`}
        />

        <div className="mt-8">
          <SectionHeader icon={ListChecks} title="Published" subtitle="Newest first — /academics matches each student's department and level" />
          <div className="mt-3 flex flex-col gap-4">
            {timetableUpdates.map((u) => (
              <PublishedTimetableCard key={u.id} update={u} onDelete={deleteTimetableUpdate} />
            ))}
            {timetableUpdates.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-faint">Nothing published yet.</p>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
