"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw, WifiOff, X } from "lucide-react";
import { InstallAppBanner } from "@/components/install-app";

const UPDATE_CHECK_INTERVAL_MS = 10 * 60 * 1000;

export function PwaRegister() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [dismissOfflineBar, setDismissOfflineBar] = useState(false);
  const hadControllerRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    function handleOnline() {
      setIsOffline(false);
      setDismissOfflineBar(false);
    }
    function handleOffline() {
      setIsOffline(true);
      setDismissOfflineBar(false);
    }
    const initTimer = setTimeout(() => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setIsOffline(true);
      }
    }, 0);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return () => {
        clearTimeout(initTimer);
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }

    hadControllerRef.current = Boolean(navigator.serviceWorker.controller);
    let registrationRef = null;
    let lastCheckedAt = Date.now();

    function onControllerChange() {
      if (hadControllerRef.current) {
        setUpdateAvailable(true);
      }
      hadControllerRef.current = true;
    }

    function checkForUpdate() {
      if (document.visibilityState !== "visible" || !registrationRef) return;
      if (Date.now() - lastCheckedAt < UPDATE_CHECK_INTERVAL_MS) return;
      lastCheckedAt = Date.now();
      registrationRef.update().catch(() => {});
    }

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", checkForUpdate);

    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registrationRef = reg;
        reg.update().catch(() => {});
      })
      .catch(() => {
        // Non-fatal on restricted webviews or private browsing.
      });

    return () => {
      clearTimeout(initTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
  }, []);

  return (
    <>
      <InstallAppBanner />
      {isOffline && !dismissOfflineBar && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-amber-400/50 bg-amber-950 px-3.5 py-2.5 text-xs text-white shadow-[var(--shadow-lift)]"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
            Offline — cached data active
          </span>
          <div className="flex items-center gap-1.5">
            <a
              href="/offline"
              className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 transition hover:bg-amber-50"
            >
              Hall Finder
            </a>
            <button
              type="button"
              aria-label="Dismiss offline notice"
              onClick={() => setDismissOfflineBar(true)}
              className="rounded-full p-1 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      {updateAvailable && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-brand-500/40 bg-brand-900 px-4 py-2.5 text-xs text-white shadow-[var(--shadow-lift)]"
        >
          <span className="font-medium">Explore FUNAAB updated</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-semibold text-[#0F3521] transition hover:bg-brand-50"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
            <button
              type="button"
              aria-label="Dismiss update notice"
              onClick={() => setUpdateAvailable(false)}
              className="rounded-full p-1 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
