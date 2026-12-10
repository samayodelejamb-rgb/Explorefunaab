"use client";

import { useEffect } from "react";
import { ListChecks } from "lucide-react";
import { CPShell } from "@/components/college-president/cp-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { TimetableUpdateForm } from "@/components/timetable-update-form";
import { PublishedTimetableCard } from "@/components/published-timetable-card";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { colleges } from "@/lib/mock-data";

export default function CollegePresidentTimetablesPage() {
  const { session } = useAuth();
  const { timetableUpdates, publishTimetableUpdate, deleteTimetableUpdate, ensureTimetablesLoaded } = useAdminStore();

  useEffect(() => {
    ensureTimetablesLoaded({ bypassProxy: true });
  }, [ensureTimetablesLoaded]);

  const collegeId = session?.college ?? colleges[0].id;
  const mine = timetableUpdates.filter((u) => u.college === collegeId);

  return (
    <CPShell>
      <PageHeader
        eyebrow="College President"
        title="Timetables & Courses"
        subtitle={`Publish semester courses and lecture schedules directly for ${collegeId}`}
      />

      <div className="p-4 lg:p-6">
        <TimetableUpdateForm
          fixedCollege={collegeId}
          onSubmit={(data) =>
            publishTimetableUpdate(
              { ...data, author: session?.name, authorRole: "College President" },
              session?.name
            )
          }
          title={`Publish an update for ${collegeId}`}
          description="Published changes go live on /academics immediately for students in that department and level."
          submitLabel="Publish — live immediately"
          successMessage={(e) => `Published: ${e.college} — ${e.semesterLabel} · now live on /academics`}
        />

        <div className="mt-8">
          <SectionHeader
            icon={ListChecks}
            title={`Published for ${collegeId}`}
            subtitle="Newest first — /academics shows the latest package for each department and level"
          />
          <div className="mt-3 flex flex-col gap-4">
            {mine.map((u) => (
              <PublishedTimetableCard
                key={u.id}
                update={u}
                onDelete={(id) => deleteTimetableUpdate(id, session?.name)}
              />
            ))}
            {mine.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-faint">
                Nothing published for {collegeId} yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </CPShell>
  );
}
