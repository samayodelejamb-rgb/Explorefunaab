"use client";

import { useEffect, useState } from "react";
import { fetchWithSWR, readCachedApi } from "@/lib/api";
import { useAdminStore } from "@/lib/admin-store";
import { useAuth } from "@/lib/auth-context";

function buildScopePath(college, department, level) {
  const params = new URLSearchParams();
  params.set("college", college);
  if (department) params.set("department", department);
  if (level) params.set("level", level);
  return `/academics/timetable/?${params.toString()}`;
}

// The signed-in student's own academic data: fetches only their scoped
// department + level timetable (~3 KB) with offline-safe local SWR caching.
export function useMyAcademics() {
  const { session } = useAuth();
  const { timetableRevision } = useAdminStore();

  const college = session?.college || "";
  const department = session?.department || "";
  const level = session?.level || "";
  const path = college ? buildScopePath(college, department, level) : "";

  const [payload, setPayload] = useState(null);
  const [fetching, setFetching] = useState(Boolean(path));

  useEffect(() => {
    let active = true;

    async function syncTimetable() {
      if (!path) {
        setPayload(null);
        setFetching(false);
        return;
      }

      const cached = readCachedApi(path, { maxStaleMs: 7 * 24 * 60 * 60 * 1000 });
      if (cached) {
        setPayload(cached.data);
        setFetching(false);
      } else {
        setFetching(true);
      }

      await fetchWithSWR(path, {
        ttlMs: 120_000,
        maxStaleMs: 7 * 24 * 60 * 60 * 1000,
        force: timetableRevision > 0,
        bypassProxy: timetableRevision > 0,
        onData: (data) => {
          if (!active) return;
          setPayload(data);
          setFetching(false);
        },
      });
      if (active) setFetching(false);
    }

    syncTimetable();

    return () => {
      active = false;
    };
  }, [path, timetableRevision]);

  const rawPkg = payload?.package || null;
  const publishedUpdate = rawPkg
    ? {
        id: rawPkg.id,
        college: rawPkg.college_id ?? college,
        semesterLabel: rawPkg.semester_label ?? "",
        note: rawPkg.note ?? "",
        author: rawPkg.author_name ?? "",
        authorRole: rawPkg.author_role ?? "",
      }
    : null;

  const weeklyTimetable = Array.isArray(payload?.timetable) ? payload.timetable : [];
  const registeredCourses = Array.isArray(payload?.courses) ? payload.courses : [];
  const loadingAcademics = session === undefined || (Boolean(path) && !payload && fetching);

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
