"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Send,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { mapApiAnnouncement } from "@/lib/media-utils";
import { useAuth } from "@/lib/auth-context";
import { getHallDirectionsUrl } from "@/lib/funaab-navigation";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPushStatus,
  sendTestPushNotification,
} from "@/lib/push-notifications";

const TAG_ICONS = {
  Academic: BookOpen,
  Important: Wallet,
  Event: CalendarCheck,
  Notice: Bell,
};

export default function NotificationsPage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState("all"); // all | class | campus
  const [classAlerts, setClassAlerts] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState({});
  const [pushState, setPushState] = useState({ subscribed: false, supported: true, iosNeedsInstall: false });
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState("");

  useEffect(() => {
    getPushStatus().then((st) => setPushState(st));
  }, []);

  useEffect(() => {
    let active = true;
    const noticePromise = fetchWithSWR("/announcements/?page_size=20", { ttlMs: 120_000 });
    const hasCohort = Boolean(session?.college && session?.department && session?.level);
    const updatesPromise = hasCohort
      ? fetchWithSWR(
          `/academics/class-updates/?college=${encodeURIComponent(session.college)}&department=${encodeURIComponent(session.department)}&level=${encodeURIComponent(session.level)}`,
          { ttlMs: 15_000 }
        )
      : Promise.resolve(null);

    Promise.all([noticePromise, updatesPromise]).then(([noticeRes, updatesRes]) => {
      if (!active) return;
      if (Array.isArray(updatesRes?.data)) {
        setClassAlerts(
          updatesRes.data.map((u) => ({
            id: `cu-${u.id}`,
            kind: "class",
            title: `${u.course_code || "Class Alert"} · ${u.status_type}`,
            body: [u.new_venue, u.new_time, u.note].filter(Boolean).join(" · "),
            meta: u.posted_by_name ? `Updated by ${u.posted_by_name} · ${u.level} ${u.department} Rep` : "Live class update",
            tag: "Academic",
            href: "/academics",
            venue: u.new_venue,
            venueInfo: u.venue_info,
          }))
        );
      } else {
        setClassAlerts([]);
      }

      setAnnouncements(
        unwrapList(noticeRes?.data).map(mapApiAnnouncement).map((a) => ({
          id: `ann-${a.id}`,
          kind: "campus",
          title: a.title,
          body: a.body || a.source,
          meta: [a.source, a.postedAt].filter(Boolean).join(" · "),
          tag: a.tag,
          href: "/academics",
        }))
      );
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [session?.college, session?.department, session?.level]);

  async function handleEnablePush() {
    setPushBusy(true);
    setPushFeedback("");
    const res = await enablePushNotifications();
    const next = await getPushStatus();
    setPushState(next);
    setPushBusy(false);
    setPushFeedback(res.ok ? "Phone alerts are active!" : res.error || "Could not enable alerts.");
  }

  async function handleDisablePush() {
    setPushBusy(true);
    setPushFeedback("");
    await disablePushNotifications();
    const next = await getPushStatus();
    setPushState(next);
    setPushBusy(false);
  }

  async function handleTestPush() {
    setPushBusy(true);
    setPushFeedback("");
    const res = await sendTestPushNotification();
    setPushBusy(false);
    setPushFeedback(res.ok ? "Test notification sent to this device!" : res.error || "Could not send test.");
  }

  const allItems = [...classAlerts, ...announcements];
  const visibleItems =
    filter === "class" ? classAlerts : filter === "campus" ? announcements : allItems;
  const unreadCount = allItems.filter((item) => !readIds[item.id]).length;

  function markAllRead() {
    const next = {};
    for (const item of allItems) next[item.id] = true;
    setReadIds(next);
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        subtitle="Live Course Rep class alerts, past question drops, and campus notices"
      >
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-brand-700 hover:border-brand-300"
          >
            Mark all as read ({unreadCount})
          </button>
        )}
      </PageHeader>

      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 lg:p-6">
        {session && (
          <section className="rounded-2xl border border-brand-200 bg-surface p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-ink">
                  Real-Time Phone Push Alerts
                </h2>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {pushState.subscribed
                    ? "You'll receive instant phone alerts whenever your Course Rep changes a venue, cancels class, or uploads past questions."
                    : "Get notified on your phone immediately when your Course Rep posts a venue change or new past questions."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {pushState.subscribed ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-700" /> Active
                    </span>
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={handleTestPush}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-900 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" /> Send Test
                    </button>
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={handleDisablePush}
                      className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:text-ink"
                    >
                      Mute
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleEnablePush}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-900 disabled:opacity-50"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    {pushBusy ? "Enabling..." : "Enable Phone Alerts"}
                  </button>
                )}
              </div>
            </div>
            {pushFeedback && (
              <p className="mt-2 text-xs font-medium text-brand-700">{pushFeedback}</p>
            )}
          </section>
        )}

        <div className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1 sm:inline-flex sm:w-fit sm:rounded-full">
          {[
            { id: "all", label: `All (${allItems.length})` },
            { id: "class", label: `Class (${classAlerts.length})` },
            { id: "campus", label: `Campus (${announcements.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`truncate rounded-xl px-2.5 py-1.5 text-center text-xs font-semibold transition sm:rounded-full sm:px-3.5 ${
                filter === t.id ? "bg-brand-800 text-white" : "text-ink-soft hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <section className="card divide-y divide-line">
          {loading ? (
            <p className="p-6 text-center text-sm text-ink-faint">Loading notifications...</p>
          ) : visibleItems.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-ink">All caught up</p>
              <p className="mt-1 text-xs text-ink-faint">
                No notifications in this category right now.
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const Icon = TAG_ICONS[item.tag] ?? Bell;
              const isRead = Boolean(readIds[item.id]);
              return (
                <div
                  key={item.id}
                  onClick={() => setReadIds((prev) => ({ ...prev, [item.id]: true }))}
                  className={`flex flex-col gap-3 p-4 transition sm:flex-row sm:items-start sm:justify-between ${
                    isRead ? "bg-surface" : "bg-brand-50/40"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{item.title}</p>
                        {!isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-accent-500" />}
                      </div>
                      {item.body && <p className="mt-0.5 text-xs text-ink-soft">{item.body}</p>}
                      {item.meta && <p className="mt-1 text-[11px] text-ink-faint">{item.meta}</p>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.venue && (
                      <a
                        href={getHallDirectionsUrl(item.venue, item.venueInfo)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-line bg-bg px-2.5 py-1 text-xs font-semibold text-brand-700 hover:border-brand-300"
                      >
                        <Compass className="h-3.5 w-3.5" /> Map
                      </a>
                    )}
                    <Link
                      href={item.href}
                      className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </AppShell>
  );
}
