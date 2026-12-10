"use client";

import { useEffect } from "react";
import { InstallAppBanner } from "@/components/install-app";

export function PwaRegister() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Non-fatal on restricted webviews or private browsing.
    });
  }, []);

  return <InstallAppBanner />;
}
