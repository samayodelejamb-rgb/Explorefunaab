"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { apiRequest, unwrapList } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

// Counts of things waiting on an admin, shown as small badges in the admin nav.
export function useAdminBadges() {
  const pathname = usePathname();
  const { session } = useAuth();
  const [applications, setApplications] = useState(0);

  const load = useCallback(async () => {
    if (session?.role !== "admin") return;
    const res = await apiRequest("/admin/college-presidents/?status=pending&page_size=50");
    if (res.ok) {
      setApplications(unwrapList(res.data).length);
    }
  }, [session?.role]);

  useEffect(() => {
    let active = true;
    if (session?.role === "admin") {
      apiRequest("/admin/college-presidents/?status=pending&page_size=50").then((res) => {
        if (active && res.ok) setApplications(unwrapList(res.data).length);
      });
    }
    window.addEventListener("explore-funaab-accounts-changed", load);
    return () => {
      active = false;
      window.removeEventListener("explore-funaab-accounts-changed", load);
    };
  }, [pathname, session?.role, load]);

  return {
    "/admin/college-presidents": applications,
  };
}
