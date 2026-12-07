"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GraduationCap, Building2, BookOpen, Mail, Phone, CalendarDays, ShoppingBag, Store, Users2, Ticket, ArrowRight, Palette, PlusCircle, CheckCircle2, Pencil, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { SectionHeader } from "@/components/home/section-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { PostStudentListingForm } from "@/components/marketplace/post-student-listing-form";
import { EditProfileForm } from "@/components/profile/edit-profile-dialog";
import { Photo } from "@/components/photo";
import { apiRequest, unwrapList } from "@/lib/api";
import { attachLightDismiss } from "@/lib/dialog-utils";
import { mapApiListing } from "@/lib/media-utils";
import { useTickets } from "@/lib/tickets-context";
import { useAuth } from "@/lib/auth-context";
import { colleges } from "@/lib/mock-data";
import { FEATURES } from "@/lib/features";

const TONES = ["brand", "amber", "violet", "rose"];

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-bg/70 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700">
        <Icon className="h-5 w-5" strokeWidth={1.85} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink-faint">{label}</p>
        <p className="text-sm font-semibold leading-snug text-ink">{value}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { tickets } = useTickets();
  const { session } = useAuth();
  const [myListings, setMyListings] = useState([]);
  const [justPosted, setJustPosted] = useState(null);
  const [profileNotice, setProfileNotice] = useState("");
  const [editDialogKey, setEditDialogKey] = useState(0);
  const editDialogRef = useRef(null);

  useEffect(() => {
    const detach = attachLightDismiss(editDialogRef.current);
    return () => detach();
  }, []);

  function openEditDialog() {
    setProfileNotice("");
    setEditDialogKey((k) => k + 1);
    editDialogRef.current?.showModal();
  }

  useEffect(() => {
    if (!session?.name) return undefined;
    let active = true;
    apiRequest("/marketplace/listings/?page_size=50", { auth: false }).then((res) => {
      if (!active || !res.ok) return;
      const rows = unwrapList(res.data).map(mapApiListing);
      const mine = rows.filter(
        (l) => l.seller && l.seller.toLowerCase() === session.name.trim().toLowerCase()
      );
      setMyListings(mine);
    });
    return () => {
      active = false;
    };
  }, [session?.name]);

  const displayName = session?.name || "Student";
  const displayEmail = session?.email || "Not set";
  const displayPhone = session?.phone || "";
  const displayBio = session?.bio || "";
  const displayLevel = session?.level || "Not set";
  const displayDepartment = session?.department || "Not set";
  const displayCollegeId = session?.college || "";
  const displayCollegeName =
    colleges.find((c) => c.id === displayCollegeId)?.name ?? (displayCollegeId || "Not set");
  const memberSince = session?.createdAt
    ? new Date(session.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : null;

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  return (
    <AppShell>
      {/* Cover: the real FUNAAB gate photo, tinted green */}
      <div className="relative">
        <Photo
          src="/images/funaab-gate.jpg"
          alt=""
          priority
          sizes="100vw"
          className="h-44 sm:h-56"
          imgClassName="scale-125 object-[center_18%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/70 via-brand-800/40 to-brand-700/30" />
      </div>

      <div className="border-b border-line bg-surface px-4 pb-6 lg:px-6">
        <div className="relative z-10 -mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
          <span className="font-display flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-brand-800 text-3xl font-semibold text-white shadow-lg ring-4 ring-surface sm:h-28 sm:w-28">
            {initials}
          </span>
          <div className="min-w-0 flex-1 pb-1 sm:self-start sm:pb-0 sm:pt-[4.25rem]">
            <h1 className="font-display text-2xl font-semibold leading-tight text-ink sm:text-[1.9rem]">{displayName}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{displayLevel}</span>
              <span className="rounded-full bg-bg px-3 py-1 text-xs font-medium text-ink-soft ring-1 ring-line">
                {displayDepartment}
              </span>
            </div>
            {displayBio && (
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{displayBio}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:pb-1">
            <button
              type="button"
              onClick={openEditDialog}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-xs transition hover:border-brand-300 hover:text-brand-700"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit Profile
            </button>

            {FEATURES.ticketing && (
              <Link
                href="/tickets"
                className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-brand-700 hover:border-brand-300"
              >
                <Ticket className="h-4 w-4" /> {tickets.length} {tickets.length === 1 ? "ticket" : "tickets"}
              </Link>
            )}
          </div>
        </div>
      </div>

      {profileNotice && (
        <div className="px-4 pt-4 lg:px-6 lg:pt-6">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-2xl border border-taggreen-text/30 bg-taggreen-bg px-4 py-3 text-sm font-medium text-taggreen-text"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{profileNotice}</span>
          </div>
        </div>
      )}

      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_340px] lg:p-6">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rise card p-5">
            <SectionHeader
              icon={GraduationCap}
              title="Your studies"
              subtitle="Used to show the timetable and materials for your courses"
              action={
                <button
                  type="button"
                  onClick={openEditDialog}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                </button>
              }
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoTile icon={BookOpen} label="Level" value={displayLevel} />
              <InfoTile icon={GraduationCap} label="Department" value={displayDepartment} />
              <div className="sm:col-span-2">
                <InfoTile icon={Building2} label="College" value={displayCollegeName} />
              </div>
            </div>
          </section>

          {FEATURES.communities && (
            <section className="rise rise-1 card p-5">
              <SectionHeader icon={Users2} title="My Communities" viewAllHref="/communities" />
              <p className="py-4 text-sm text-ink-faint">Communities launch soon.</p>
            </section>
          )}

          <section className="rise rise-1 card p-5" aria-labelledby="profile-post-listing-heading">
            <SectionHeader
              id="profile-post-listing-heading"
              icon={PlusCircle}
              title="Post to Student Listings"
              subtitle="Sell textbooks, gadgets, or hostel items directly to fellow FUNAAB students"
              viewAllHref="/marketplace?tab=student"
            />
            {justPosted && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-taggreen-text/30 bg-taggreen-bg px-3.5 py-2.5 text-xs font-medium text-taggreen-text"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Posted <strong>{justPosted.title}</strong> ({justPosted.price}) to Student Listings!
                  </span>
                </span>
                <Link
                  href="/marketplace?tab=student"
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-90"
                >
                  View Student Listings <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
            <PostStudentListingForm
              key={displayPhone || "no-phone"}
              idPrefix="profile-listing"
              defaultPhone={displayPhone}
              submitLabel="Post to Student Listings"
              onCreated={(created) => {
                setMyListings((prev) => [created, ...prev]);
                setJustPosted(created);
              }}
            />
          </section>

          <section className="rise rise-1 card p-5">
            <SectionHeader icon={ShoppingBag} title="My listings" viewAllHref="/marketplace?tab=student" />
            {myListings.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {myListings.map((item, i) => (
                  <div key={item.id} className="flex items-center gap-3 rounded-xl border border-line bg-bg/70 p-3">
                    <Photo
                      src={item.image}
                      alt={item.title}
                      icon={ShoppingBag}
                      tone={TONES[i % TONES.length]}
                      compact
                      className="h-12 w-12 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                      <p className="text-xs font-medium text-brand-700">
                        {item.price} · {item.postedAgo}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-bg/60 px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <p className="text-sm font-semibold text-ink">You haven&apos;t listed anything yet</p>
                <p className="max-w-xs text-sm text-ink-soft">Things you sell to other students will show up here.</p>
                <Link
                  href="/marketplace"
                  className="group mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  Browse the marketplace
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section className="rise card p-5">
            <SectionHeader icon={Palette} title="Appearance" subtitle="Choose Light or Dark Glossy mode" />
            <ThemeToggle variant="segmented" />
          </section>

          <section className="rise card p-5">
            <SectionHeader
              icon={Mail}
              title="Account"
              action={
                <button
                  type="button"
                  onClick={openEditDialog}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                </button>
              }
            />
            <dl className="flex flex-col divide-y divide-line text-sm">
              <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <dt className="text-ink-faint">Email</dt>
                <dd className="truncate font-medium text-ink">{displayEmail}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="flex items-center gap-1.5 text-ink-faint">
                  <Phone className="h-3.5 w-3.5" /> Phone
                </dt>
                <dd className="truncate font-medium text-ink">
                  {displayPhone || (
                    <button
                      type="button"
                      onClick={openEditDialog}
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Add phone
                    </button>
                  )}
                </dd>
              </div>
              {memberSince && (
                <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                  <dt className="flex items-center gap-1.5 text-ink-faint">
                    <CalendarDays className="h-3.5 w-3.5" /> Member since
                  </dt>
                  <dd className="font-medium text-ink">{memberSince}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="rise rise-1 relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white shadow-[var(--shadow-lift)]">
            <div aria-hidden="true" className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-accent-400/25 blur-2xl" />
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Store className="h-5 w-5" />
            </span>
            <p className="font-display relative mt-4 text-base font-semibold">Own a business on campus?</p>
            <p className="relative mt-1 text-sm text-white/80">Apply to be listed on the Explore FUNAAB marketplace.</p>
            <Link
              href="/business/apply"
              className="relative mt-4 flex w-full items-center justify-center rounded-xl bg-white py-2.5 text-sm font-semibold text-[#0F3521] transition hover:bg-[#EDF4EE]"
            >
              Apply for a Business Account
            </Link>
          </section>
        </div>
      </div>

      {/* Edit Profile Modal Dialog */}
      <dialog
        ref={editDialogRef}
        closedby="any"
        aria-labelledby="edit-profile-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h1 id="edit-profile-title" className="font-display text-lg font-semibold text-ink">
              Edit Profile
            </h1>
            <button
              type="button"
              aria-label="Close edit profile dialog"
              onClick={() => editDialogRef.current?.close()}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-bg hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-y-auto p-5">
            <EditProfileForm
              key={editDialogKey}
              session={session}
              onCancel={() => editDialogRef.current?.close()}
              onSaved={() => {
                editDialogRef.current?.close();
                setProfileNotice("Profile updated.");
              }}
            />
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}
