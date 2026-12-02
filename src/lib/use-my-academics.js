"use client";

import { rowMatchesScope } from "@/lib/academics-utils";
import { useAdminStore } from "@/lib/admin-store";
import { useAuth } from "@/lib/auth-context";

// The signed-in student's own academic data: their department and level's
// courses and timetable from live published updates.
export function useMyAcademics() {
  const { timetableUpdates, loadingAcademics } = useAdminStore();
  const { session } = useAuth();

  const college = session?.college || "";
  const department = session?.department || "";
  const level = session?.level || "";

  const publishedUpdate = timetableUpdates.find(
    (u) =>
      u.college === college &&
      ((u.courses ?? []).some((c) => rowMatchesScope(c, department, level)) ||
        (u.timetable ?? []).some((t) => rowMatchesScope(t, department, level)))
  );

  const weeklyTimetable = publishedUpdate
    ? (publishedUpdate.timetable ?? []).filter((t) => rowMatchesScope(t, department, level))
    : [];
  const registeredCourses = publishedUpdate
    ? (publishedUpdate.courses ?? []).filter((c) => rowMatchesScope(c, department, level))
    : [];

  return {
    college,
    department,
    level,
    loadingAcademics,
    publishedUpdate,
    hasPublishedCourses: Boolean(publishedUpdate) && registeredCourses.length > 0,
    weeklyTimetable,
    registeredCourses,
  };
}
