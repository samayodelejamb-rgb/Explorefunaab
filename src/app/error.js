"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Home, RefreshCw, AlertTriangle } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function Error({ error, retry, reset }) {
  useEffect(() => {
    if (error) {
      console.error("Explore FUNAAB boundary error:", error);
    }
  }, [error]);

  function handleRetry() {
    if (typeof retry === "function") {
      retry();
    } else if (typeof reset === "function") {
      reset();
    } else if (typeof window !== "undefined") {
      window.location.reload();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-12 text-ink">
      <div className="card w-full max-w-md p-7 text-center">
        <div className="mx-auto flex items-center justify-center gap-3">
          <BrandMark size="md" />
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/15 text-amber-500">
            <AlertTriangle className="h-5 w-5" />
          </span>
        </div>

        <h1 className="font-display mt-5 text-xl font-bold text-ink">Something interrupted this page</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Your network connection may have dipped or a request timed out. Try reloading this view or head back home.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            <RefreshCw className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
