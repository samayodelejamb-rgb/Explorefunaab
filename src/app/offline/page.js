"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  WifiOff,
  Wifi,
  GraduationCap,
  Compass,
  Home,
  RefreshCw,
  MapPin,
  Clock,
  CheckCircle2,
  Search,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { readLatestCachedApiMatch } from "@/lib/api";
import { resolveCampusNavigation } from "@/lib/funaab-navigation";

const QUICK_HALLS = ["R 205", "ACAD", "JAO 2", "MP 02", "AUD III", "ELT", "Library"];
const OFFLINE_ROUTES = [
  { href: "/academics", label: "My Schedule", icon: GraduationCap },
  { href: "/explore", label: "Explore Halls", icon: Compass },
  { href: "/campus-guide", label: "Campus Guide", icon: MapPin },
  { href: "/", label: "Home", icon: Home },
];

export default function OfflinePage() {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(false);
  const [checking, setChecking] = useState(false);
  const [probeMessage, setProbeMessage] = useState("");
  const [hallQuery, setHallQuery] = useState("R 205");
  const [cachedRoutes, setCachedRoutes] = useState(() => new Set(["/"]));
  const [cachedSchedule, setCachedSchedule] = useState(null);

  useEffect(() => {
    const syncInitial = () => {
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : false);
      const scheduleEntry = readLatestCachedApiMatch("/academics/timetable");
      if (scheduleEntry?.data) {
        setCachedSchedule(scheduleEntry.data);
      }
    };
    const initTimer = setTimeout(syncInitial, 0);

    async function inspectCachedPages() {
      if (typeof caches === "undefined") return;
      try {
        const matched = new Set();
        await Promise.all(
          OFFLINE_ROUTES.map(async ({ href }) => {
            const hit = await caches.match(href, { ignoreSearch: true });
            if (hit) matched.add(href);
          })
        );
        if (matched.size) setCachedRoutes(matched);
      } catch {
        // Ignore restricted cache environments.
      }
    }
    inspectCachedPages();

    function onOnline() {
      setIsOnline(true);
      setProbeMessage("Signal detected — tap Reconnect to resume.");
    }
    function onOffline() {
      setIsOnline(false);
      setProbeMessage("");
    }
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      clearTimeout(initTimer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const hallNav = useMemo(() => {
    const clean = hallQuery.trim();
    if (!clean) return { places: [], roomHints: [] };
    return resolveCampusNavigation({ query: clean });
  }, [hallQuery]);

  async function checkConnection() {
    setChecking(true);
    setProbeMessage("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch("/api/warmup", { cache: "no-store", signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        setIsOnline(true);
        setProbeMessage("Connected! Reloading...");
        if (window.location.pathname === "/offline") {
          router.replace("/");
        } else {
          window.location.reload();
        }
        return;
      }
      setIsOnline(false);
      setProbeMessage("Server didn't respond yet — offline tools below still work.");
    } catch {
      clearTimeout(timer);
      setIsOnline(false);
      setProbeMessage("Still offline — use the hall finder or saved schedule below.");
    } finally {
      setChecking(false);
    }
  }

  const savedSlots = Array.isArray(cachedSchedule?.timetable) ? cachedSchedule.timetable.slice(0, 5) : [];

  return (
    <main className="min-h-screen bg-bg px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-xl space-y-4">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <BrandMark size="md" />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isOnline ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-700"
              }`}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isOnline ? "Signal back" : "Offline mode"}
            </span>
          </div>

          <h1 className="font-display mt-4 text-xl font-semibold text-ink">
            {isOnline ? "You're back online" : "No network signal right now"}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Campus reception looks weak or disconnected. You can still look up FUNAAB lecture hall
            routes, check saved class slots, and open cached pages below.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={checkConnection}
              disabled={checking}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
              {checking ? "Checking signal..." : isOnline ? "Reconnect now" : "Check connection"}
            </button>
            <a
              href="/academics"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand-300"
            >
              <GraduationCap className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
              Open My Schedule
            </a>
          </div>

          {probeMessage && (
            <p role="status" aria-live="polite" className="mt-3 text-xs font-medium text-brand-700">
              {probeMessage}
            </p>
          )}
        </section>

        {/* Bundled client-side hall & shuttle directions — works with zero network */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-ink">
              Offline Hall & Shuttle Finder
            </h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
              Works offline
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={hallQuery}
              onChange={(e) => setHallQuery(e.target.value)}
              placeholder="Type hall code (e.g. R 205, ACAD, JAO 2, AUD III)..."
              aria-label="Search FUNAAB hall offline"
              className="w-full rounded-xl border border-line bg-bg/70 py-2.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink-faint focus:border-brand-400 focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_HALLS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setHallQuery(code)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  hallQuery.trim().toUpperCase() === code.toUpperCase()
                    ? "border-brand-400 bg-brand-50 text-brand-700"
                    : "border-line bg-surface text-ink-soft hover:border-brand-300"
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2">
            {hallNav.places?.slice(0, 2).map((place) => (
              <div key={place.id || place.name} className="rounded-2xl border border-line bg-bg/60 p-3.5 text-left">
                <p className="text-sm font-semibold text-ink">{place.name}</p>
                <p className="mt-1 text-xs font-medium text-brand-700">
                  Shuttle stop: {place.shuttleStop}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  {place.steps?.length ? place.steps.join(" ") : place.note}
                </p>
              </div>
            ))}
            {hallNav.roomHints?.slice(0, 1).map((hint, idx) => (
              <p key={idx} className="rounded-xl bg-brand-50/70 px-3 py-2 text-xs text-brand-800">
                {hint}
              </p>
            ))}
            {!hallNav.places?.length && !hallNav.roomHints?.length && (
              <p className="text-xs text-ink-faint">
                Try a hall code like ACAD, R 205, JAO 2, MP 02, AUD III, ELT, or Library.
              </p>
            )}
          </div>
        </section>

        {savedSlots.length > 0 && (
          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                Saved Class Timetable
              </h2>
              <Clock className="h-4 w-4 text-brand-700" aria-hidden="true" />
            </div>
            <ul className="mt-3 space-y-2">
              {savedSlots.map((slot, idx) => (
                <li
                  key={`${slot.course}-${slot.day}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg/60 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-ink">{slot.course}</span>
                  <span className="text-ink-soft">
                    {slot.day} · {slot.time} · <strong className="text-brand-700">{slot.venue}</strong>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-sm font-semibold text-ink">Cached pages</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {OFFLINE_ROUTES.map(({ href, label, icon: Icon }) => {
              const saved = cachedRoutes.has(href);
              return (
                <a
                  key={href}
                  href={href}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                    {label}
                  </span>
                  {saved && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-label="Cached offline" />
                  )}
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
