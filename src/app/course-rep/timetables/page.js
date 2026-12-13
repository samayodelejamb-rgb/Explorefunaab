"use client";

import { useEffect, useMemo } from "react";
import { ListChecks } from "lucide-react";
import { CourseRepShell } from "@/components/course-rep/course-rep-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { TimetableUpdateForm } from "@/components/timetable-update-form";
import { PublishedTimetableCard } from "@/components/published-timetable-card";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { colleges } from "@/lib/mock-data";

function matchesCohort(row, department, level) {
  const rowDept = (row.department || "").trim().toLowerCase();
  const targetDept = (department || "").trim().toLowerCase();
  if (targetDept && rowDept !== targetDept) return false;

  const rowLvl = (row.level || "").trim().toUpperCase();
  const targetLvl = (level || "").trim().toUpperCase();
  if (targetLvl && rowLvl && rowLvl !== targetLvl) return false;

  return true;
}

export default function CourseRepTimetablesPage() {
  const { session } = useAuth();
  const { timetableUpdates, publishTimetableUpdate, deleteTimetableUpdate, ensureTimetablesLoaded } =
    useAdminStore();

  useEffect(() => {
    ensureTimetablesLoaded({ bypassProxy: true });
  }, [ensureTimetablesLoaded]);

  const collegeId = session?.college ?? colleges[0].id;
  const department = session?.department ?? "";
  const level = session?.level ?? "";
  const scopeLabel = [level, department].filter(Boolean).join(" ") || collegeId;

  const scopedUpdates = useMemo(() => {
    return timetableUpdates
      .filter((u) => u.college === collegeId)
      .map((u) => ({
        ...u,
        courses: (u.courses ?? []).filter((c) => matchesCohort(c, department, level)),
        timetable: (u.timetable ?? []).filter((t) => matchesCohort(t, department, level)),
      }))
      .filter((u) => u.courses.length > 0 || u.timetable.length > 0);
  }, [timetableUpdates, collegeId, department, level]);

  return (
    <CourseRepShell>
      <PageHeader
        eyebrow="Course Rep"
        title="Timetables & Courses"
        subtitle={`Publish semester courses and lecture schedules strictly for ${scopeLabel}`}
      />

      <div className="p-4 lg:p-6">
        <TimetableUpdateForm
          key={`${collegeId}:${department}:${level}`}
          fixedCollege={collegeId}
          fixedDepartment={department || null}
          fixedLevel={level || null}
          onSubmit={(data) =>
            publishTimetableUpdate(
              { ...data, author: session?.name, authorRole: "Course Rep" },
              session?.name
            )
          }
          title={`Publish an update for ${scopeLabel}`}
          description={`Locked to ${collegeId} · ${scopeLabel}. Published changes appear immediately in your class's My Schedule.`}
          submitLabel="Publish timetable"
          successMessage={(e) => `Published ${scopeLabel} — ${e.semesterLabel} for students`}
        />

        <div className="mt-8">
          <SectionHeader
            icon={ListChecks}
            title={`Published for ${scopeLabel}`}
            subtitle="Newest first — students in your department and level see the latest published schedule"
          />
          <div className="mt-3 flex flex-col gap-4">
            {scopedUpdates.map((u) => (
              <PublishedTimetableCard
                key={u.id}
                update={u}
                onDelete={
                  u.authorRole === "Course Rep" && u.author === session?.name
                    ? (id) => deleteTimetableUpdate(id, session?.name)
                    : null
                }
              />
            ))}
            {scopedUpdates.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-faint">
                Nothing published for {scopeLabel} yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </CourseRepShell>
  );
}
