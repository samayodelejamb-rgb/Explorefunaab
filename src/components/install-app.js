"use client";

import { useEffect, useState } from "react";
import { Download, Share, PlusSquare, Smartphone, X, CheckCircle2 } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

const DISMISS_KEY = "ef_install_dismissed_v1";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let sharedDeferredPrompt = null;
const promptListeners = new Set();

let sharedApkRelease = null;
let releaseFetchPromise = null;

function notifyPromptListeners() {
  for (const fn of promptListeners) {
    fn(sharedDeferredPrompt);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    sharedDeferredPrompt = event;
    notifyPromptListeners();
  });

  window.addEventListener("appinstalled", () => {
    sharedDeferredPrompt = null;
    notifyPromptListeners();
  });
}

async function loadApkRelease() {
  if (sharedApkRelease) return sharedApkRelease;
  if (!releaseFetchPromise) {
    releaseFetchPromise = fetch("/api/app-release")
      .then((res) => (res.ok ? res.json() : { available: false }))
      .catch(() => ({ available: false }))
      .then((data) => {
        sharedApkRelease = data?.available ? data : { available: false };
        return sharedApkRelease;
      });
  }
  return await releaseFetchPromise;
}

function formatApkSize(bytes) {
  if (!bytes || bytes < 1024) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function useInstallApp() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [env, setEnv] = useState({
    ready: false,
    isInstalled: false,
    isIos: false,
    isAndroid: false,
  });
  const [apkRelease, setApkRelease] = useState({ available: false });

  useEffect(() => {
    let active = true;
    const ua = window.navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/i.test(ua) && !window.MSStream;
    const isAndroid = /Android/i.test(ua);
    const isInstalled =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator.standalone === true;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnv({ ready: true, isInstalled, isIos, isAndroid });
    setDeferredPrompt(sharedDeferredPrompt);

    const listener = (nextPrompt) => {
      if (active) setDeferredPrompt(nextPrompt);
    };
    promptListeners.add(listener);

    if (isAndroid && !isInstalled) {
      loadApkRelease().then((release) => {
        if (active) setApkRelease(release);
      });
    }

    return () => {
      active = false;
      promptListeners.delete(listener);
    };
  }, []);

  async function triggerInstall() {
    if (!sharedDeferredPrompt) return false;
    sharedDeferredPrompt.prompt();
    const choice = await sharedDeferredPrompt.userChoice.catch(() => null);
    sharedDeferredPrompt = null;
    notifyPromptListeners();
    return choice?.outcome === "accepted";
  }

  return {
    ...env,
    canNativeInstall: Boolean(deferredPrompt),
    apkRelease,
    triggerInstall,
  };
}

export function InstallAppBanner() {
  const { ready, isInstalled, isIos, isAndroid, canNativeInstall, apkRelease, triggerInstall } =
    useInstallApp();
  const [dismissed, setDismissed] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DISMISS_KEY);
      if (raw && Date.now() - Number(raw) < DISMISS_TTL_MS) {
        return;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(false);
    } catch {
      setDismissed(false);
    }
  }, []);

  function dismiss() {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors cleanly.
    }
  }

  const shouldShowMobilePrompt =
    ready && !isInstalled && !dismissed && (canNativeInstall || isIos || (isAndroid && apkRelease.available));

  if (!shouldShowMobilePrompt) return null;

  return (
    <aside
      aria-label="Install Explore FUNAAB mobile app"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-md rounded-2xl border border-line bg-surface/95 p-3.5 shadow-[var(--shadow-lift)] backdrop-blur-md lg:bottom-5 lg:left-auto lg:right-5"
    >
      <div className="flex items-start gap-3">
        <BrandMark size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold text-ink">Get the Explore FUNAAB app</p>
          <p className="mt-0.5 text-xs leading-snug text-ink-soft">
            {isIos
              ? "Add to your Home Screen for full-screen access and offline lecture hall schedules."
              : "Install once for fast offline timetables and campus directions."}
          </p>

          {showIosGuide && (
            <ol className="mt-2.5 flex flex-col gap-1.5 rounded-xl border border-line bg-bg px-3 py-2 text-xs text-ink-soft">
              <li className="flex items-center gap-1.5">
                <Share className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  1. Tap the <strong>Share</strong> button in Safari
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <PlusSquare className="h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>
                </span>
              </li>
            </ol>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {canNativeInstall && (
              <button
                type="button"
                onClick={triggerInstall}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Install App
              </button>
            )}
            {isIos && !showIosGuide && (
              <button
                type="button"
                onClick={() => setShowIosGuide(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                How to install
              </button>
            )}
            {isAndroid && apkRelease.available && (
              <a
                href={apkRelease.downloadUrl}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-bg px-3.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Android APK {formatApkSize(apkRelease.sizeBytes)}
              </a>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install banner"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-bg hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}

export function InstallAppCard() {
  const { isInstalled, isIos, canNativeInstall, apkRelease, triggerInstall } = useInstallApp();
  const [showInstructions, setShowInstructions] = useState(false);

  return (
    <section className="rise card p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Smartphone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-semibold text-ink">Mobile App</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
            Open Explore FUNAAB straight from your phone&apos;s home screen with offline timetable access.
          </p>
        </div>
      </div>

      {isInstalled ? (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-taggreen-bg px-3 py-1.5 text-xs font-semibold text-taggreen-text">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Installed on this device
        </p>
      ) : (
        <div className="mt-4 flex flex-col gap-2.5">
          {canNativeInstall ? (
            <button
              type="button"
              onClick={triggerInstall}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Install Explore FUNAAB App
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowInstructions((v) => !v)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              {showInstructions ? "Hide install steps" : "Add to Home Screen"}
            </button>
          )}

          {showInstructions && !canNativeInstall && (
            <div className="rounded-xl border border-line bg-bg p-3 text-xs leading-relaxed text-ink-soft">
              {isIos ? (
                <p>
                  In Safari, tap the <strong>Share</strong> icon at the bottom of your screen, then choose{" "}
                  <strong>Add to Home Screen</strong>.
                </p>
              ) : (
                <p>
                  Open your browser menu (<strong>⋮</strong> or <strong>⋯</strong>) and tap{" "}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              )}
            </div>
          )}

          {apkRelease.available && (
            <a
              href={apkRelease.downloadUrl}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:border-brand-300 hover:text-brand-700"
            >
              <Download className="h-4 w-4 text-brand-700" aria-hidden="true" />
              Download Android APK ({apkRelease.version}
              {apkRelease.sizeBytes ? ` · ${formatApkSize(apkRelease.sizeBytes)}` : ""})
            </a>
          )}
        </div>
      )}
    </section>
  );
}

export function LandingInstallAction() {
  const { ready, isInstalled, isIos, canNativeInstall, apkRelease, triggerInstall } = useInstallApp();
  const [showTip, setShowTip] = useState(false);

  if (!ready || isInstalled) return null;

  return (
    <div className="mt-3 flex flex-col items-center gap-2 sm:items-start">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        {canNativeInstall ? (
          <button
            type="button"
            onClick={triggerInstall}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Install Mobile App
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowTip((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            Get on Mobile
          </button>
        )}

        {apkRelease.available && (
          <a
            href={apkRelease.downloadUrl}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Android APK {formatApkSize(apkRelease.sizeBytes)}
          </a>
        )}
      </div>

      {showTip && !canNativeInstall && (
        <p className="max-w-sm rounded-xl border border-white/20 bg-brand-900/90 px-3 py-2 text-xs text-white/85">
          {isIos
            ? "On iPhone/iPad Safari: tap Share, then tap Add to Home Screen."
            : "In Chrome/Edge: open your browser menu (⋮) and tap Install app or Add to Home screen."}
        </p>
      )}
    </div>
  );
}
