"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Star,
  Clock,
  BadgeCheck,
  Store,
  Users,
  X,
  MapPin,
  Phone,
  Globe,
  Package,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { marketplaceCategories } from "@/lib/mock-data";
import { apiRequest, unwrapList } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";
import { formatNaira } from "@/lib/business-portal-context";
import { mapApiBusiness, mapApiListing, resolveMediaImage } from "@/lib/media-utils";

const TONES = ["brand", "amber", "violet", "rose"];
const BUSINESS_CATEGORIES = ["All", ...marketplaceCategories.filter((c) => c !== "Student to Student")];
const LISTING_CONDITIONS = ["New", "Like New", "Used"];
const EMPTY_LISTING_FORM = {
  title: "",
  priceNaira: "",
  condition: "Used",
  location: "",
  phone: "",
};

function initials(name) {
  return String(name || "ST")
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function attachLightDismiss(dialog) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return () => {};

  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}

export default function MarketplacePage() {
  const { session } = useAuth();
  const [mode, setMode] = useState("business");
  const [category, setCategory] = useState(BUSINESS_CATEGORIES[0]);
  const [businesses, setBusinesses] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [contactOpenId, setContactOpenId] = useState(null);

  const dialogRef = useRef(null);
  const [activeBusiness, setActiveBusiness] = useState(null);
  const [storeDetail, setStoreDetail] = useState(null);
  const [loadingStore, setLoadingStore] = useState(false);

  const postDialogRef = useRef(null);
  const [listingForm, setListingForm] = useState(EMPTY_LISTING_FORM);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/marketplace/businesses/?page_size=50", { auth: false }),
      apiRequest("/marketplace/listings/?page_size=50", { auth: false }),
    ]).then(([bizRes, listRes]) => {
      if (!active) return;
      if (bizRes.ok) {
        setBusinesses(unwrapList(bizRes.data).map(mapApiBusiness));
      }
      if (listRes.ok) {
        setListings(unwrapList(listRes.data).map(mapApiListing));
      }
      if (!bizRes.ok && !listRes.ok) {
        setLoadError("Could not reach the Explore FUNAAB API server.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Progressive fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const detachStore = attachLightDismiss(dialogRef.current);
    const detachPost = attachLightDismiss(postDialogRef.current);
    return () => {
      detachStore();
      detachPost();
    };
  }, []);

  async function openStoreDialog(item) {
    setActiveBusiness(item);
    setStoreDetail(null);
    setLoadingStore(true);
    dialogRef.current?.showModal();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(item.id));
    if (!isUuid) {
      setLoadingStore(false);
      return;
    }

    const res = await apiRequest(`/marketplace/businesses/${item.id}/`, { auth: false });
    if (res.ok && res.data) {
      setStoreDetail(res.data);
    }
    setLoadingStore(false);
  }

  function openPostDialog() {
    setListingForm(EMPTY_LISTING_FORM);
    setPostError("");
    postDialogRef.current?.showModal();
  }

  async function handleCreateListing(e) {
    e.preventDefault();
    const title = listingForm.title.trim();
    const priceNaira = Number(listingForm.priceNaira);

    if (!title) {
      setPostError("Enter a title for your item.");
      return;
    }
    if (!Number.isFinite(priceNaira) || priceNaira < 0) {
      setPostError("Enter a valid price in Naira.");
      return;
    }

    setPosting(true);
    setPostError("");
    const res = await apiRequest("/marketplace/listings/", {
      method: "POST",
      body: {
        title,
        category: "Student to Student",
        price_kobo: Math.round(priceNaira * 100),
        condition: listingForm.condition,
        location: listingForm.location.trim(),
        phone: listingForm.phone.trim(),
      },
    });
    setPosting(false);

    if (!res.ok || !res.data) {
      setPostError(res.error || "Could not publish listing. Please try again.");
      return;
    }

    setListings((prev) => [mapApiListing(res.data), ...prev]);
    postDialogRef.current?.close();
  }

  const visibleBusinesses = category === "All" ? businesses : businesses.filter((i) => i.category === category);
  const shownName = storeDetail?.name || activeBusiness?.title || "";
  const shownCategory = storeDetail?.category || activeBusiness?.category || "";
  const shownDesc = storeDetail?.description || activeBusiness?.description || "";
  const shownLocation = storeDetail?.location || activeBusiness?.location || "";
  const shownPhone = storeDetail?.phone || activeBusiness?.phone || "";
  const shownHours = storeDetail?.hours || activeBusiness?.hours || "";
  const shownWebsite = storeDetail?.website || activeBusiness?.website || "";
  const shownOpen = storeDetail ? storeDetail.is_open : activeBusiness?.status === "Open";
  const shownImage = resolveMediaImage(storeDetail?.image_url, storeDetail?.image_key, "vendors", shownName) || activeBusiness?.image;
  const shownProducts = storeDetail?.products ?? [];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Buy and sell"
        title="Marketplace"
        subtitle="Food, fashion, electronics, services, and listings from students around you"
      >
        <div role="tablist" className="flex gap-1 rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-card)]">
          {[
            { id: "business", label: "Businesses", icon: Store },
            { id: "student", label: "Student listings", icon: Users },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === m.id ? "bg-brand-600 text-white shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              <m.icon className="h-4 w-4" /> {m.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        {loadError && (
          <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {loadError}
          </p>
        )}

        {mode === "business" ? (
          <>
            <div className="scroll-row flex gap-2 overflow-x-auto pb-1">
              {BUSINESS_CATEGORIES.map((c) => (
                <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                  {c}
                </FilterChip>
              ))}
            </div>

            {loading && businesses.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-faint">Loading marketplace businesses…</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5 xl:grid-cols-4">
              {visibleBusinesses.map((item, i) => (
                <article key={item.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden`}>
                  <div className="relative">
                    <Photo
                      src={item.image}
                      alt={item.title}
                      icon={ShoppingBag}
                      tone={TONES[i % TONES.length]}
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="h-36"
                      imgClassName="transition duration-500 group-hover:scale-105"
                      scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                    />
                    {item.verified && (
                      <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2 py-1 text-[10px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
                        <BadgeCheck className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div>
                      <h3 className="font-display text-[0.95rem] font-semibold leading-snug text-ink">{item.title}</h3>
                      <p className="mt-0.5 text-xs text-ink-faint">{item.category}</p>
                    </div>

                    {FEATURES.ratings && (
                      <p className="flex items-center gap-1 text-xs text-ink-soft">
                        <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" />
                        {item.rating} ({item.ratingCount})
                      </p>
                    )}

                    <p className="flex flex-wrap items-center gap-x-1.5 text-xs font-medium text-brand-700">
                      <span className={`h-1.5 w-1.5 rounded-full ${item.status === "Open" ? "bg-emerald-500" : "bg-ink-faint"}`} />
                      {item.status}
                      <span className="font-normal text-ink-faint">{item.hours}</span>
                    </p>

                    <button
                      type="button"
                      onClick={() => openStoreDialog(item)}
                      className="mt-auto min-h-10 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                    >
                      {item.cta}
                    </button>
                    <ReportButton target={`Business: ${item.title}`} className="self-end" />
                  </div>
                </article>
              ))}

              {visibleBusinesses.length === 0 && (
                <p className="col-span-full py-12 text-center text-sm text-ink-faint">Nothing listed under {category} yet.</p>
              )}
            </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">
                {listings.length} item{listings.length === 1 ? "" : "s"} listed by students around campus
              </p>
              <button
                type="button"
                onClick={openPostDialog}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" /> Post Item
              </button>
            </div>

            {loading && listings.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-faint">Loading student listings…</p>
            ) : listings.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                No student listings yet. Be the first to post an item!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5 xl:grid-cols-4">
              {listings.map((item, i) => {
                const contactOpen = contactOpenId === item.id;
                return (
                  <article key={item.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden`}>
                    <div className="relative">
                      <Photo
                        src={item.image}
                        alt={item.title}
                        icon={ShoppingBag}
                        tone={TONES[i % TONES.length]}
                        sizes="(min-width: 1024px) 25vw, 50vw"
                        className="h-36"
                        imgClassName="transition duration-500 group-hover:scale-105"
                        scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                      />
                      <span className="absolute bottom-3 left-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-sm font-bold text-ink shadow-sm backdrop-blur-md">
                        {item.price}
                      </span>
                      {item.condition && (
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow-sm">
                          {item.condition}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-2.5 p-4">
                      <h3 className="text-sm font-semibold leading-snug text-ink">{item.title}</h3>
                      <div className="flex items-center gap-2 text-xs text-ink-soft">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">
                          {initials(item.seller)}
                        </span>
                        {item.seller}
                      </div>
                      <p className="flex items-center gap-1 text-xs text-ink-faint">
                        <Clock className="h-3.5 w-3.5" /> Listed {item.postedAgo}
                      </p>

                      {contactOpen && (
                        <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-bg/80 p-3 text-xs text-ink-soft">
                          {item.location && (
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                              {item.location}
                            </p>
                          )}
                          {item.phone ? (
                            <p className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                              <a
                                href={`tel:${item.phone.replace(/\s+/g, "")}`}
                                className="font-semibold text-brand-700 hover:underline"
                              >
                                {item.phone}
                              </a>
                            </p>
                          ) : (
                            <p className="text-ink-faint">No phone contact added for this listing.</p>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        aria-expanded={contactOpen}
                        onClick={() => setContactOpenId(contactOpen ? null : item.id)}
                        className="mt-auto min-h-10 w-full rounded-xl border border-brand-600 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                      >
                        {contactOpen ? "Hide Contact" : "Message Seller"}
                      </button>
                      <ReportButton target={`Listing: ${item.title}`} className="self-end" />
                    </div>
                  </article>
                );
              })}
            </div>
            )}
          </div>
        )}
      </div>

      {/* Store Menu / Products Modal Dialog */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="store-dialog-title"
        onClose={() => {
          setActiveBusiness(null);
          setStoreDetail(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        {activeBusiness && (
          <div className="flex max-h-[85dvh] flex-col">
            <div className="relative h-44 shrink-0">
              <Photo
                src={shownImage}
                alt={shownName}
                icon={Store}
                className="h-full w-full"
                scrim="bg-gradient-to-t from-black/60 via-black/15 to-transparent"
              />
              <button
                type="button"
                autoFocus
                aria-label="Close store dialog"
                onClick={() => dialogRef.current?.close()}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface/95 text-ink shadow-sm hover:bg-surface"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/85">{shownCategory}</span>
                  <h1 id="store-dialog-title" className="font-display text-xl font-semibold leading-tight">
                    {shownName}
                  </h1>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    shownOpen ? "bg-emerald-500 text-white" : "bg-surface/90 text-ink"
                  }`}
                >
                  {shownOpen ? "Open" : "Closed"}
                </span>
              </div>
            </div>

            <div className="overflow-y-auto p-5">
              {shownDesc && <p className="mb-4 text-sm leading-relaxed text-ink-soft">{shownDesc}</p>}

              <div className="mb-5 grid grid-cols-1 gap-2 rounded-2xl border border-line bg-bg/70 p-3.5 text-xs text-ink-soft sm:grid-cols-2">
                {shownLocation && (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" /> {shownLocation}
                  </p>
                )}
                {shownHours && (
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-brand-600" /> {shownHours}
                  </p>
                )}
                {shownPhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <a href={`tel:${shownPhone.replace(/\s+/g, "")}`} className="font-medium text-brand-700 hover:underline">
                      {shownPhone}
                    </a>
                  </p>
                )}
                {shownWebsite && /^https?:\/\//i.test(shownWebsite) && (
                  <p className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <a href={shownWebsite} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-brand-700 hover:underline">
                      {shownWebsite}
                    </a>
                  </p>
                )}
              </div>

              <h2 className="mb-3 font-display text-sm font-semibold text-ink">
                Products &amp; Menu
              </h2>

              {loadingStore ? (
                <p className="py-6 text-center text-sm text-ink-faint">Loading items…</p>
              ) : shownProducts.length > 0 ? (
                <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
                  {shownProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 p-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <Photo
                          src={p.image_url}
                          alt={p.name}
                          icon={Package}
                          compact
                          className="h-12 w-12 shrink-0 rounded-xl bg-bg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                          {p.category && <p className="text-xs text-ink-faint">{p.category}</p>}
                          {p.description && <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{p.description}</p>}
                        </div>
                      </div>
                      <span className="shrink-0 font-display text-sm font-semibold text-brand-700">
                        {formatNaira(p.price_kobo)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
                  No products listed yet — contact {shownName} directly using the phone details above.
                </p>
              )}
            </div>
          </div>
        )}
      </dialog>

      {/* Post Student Listing Modal Dialog */}
      <dialog
        ref={postDialogRef}
        closedby="any"
        aria-labelledby="post-listing-title"
        onClose={() => {
          setPostError("");
          setPosting(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h1 id="post-listing-title" className="font-display text-lg font-semibold text-ink">
              Post Student Item
            </h1>
            <button
              type="button"
              autoFocus={!session}
              aria-label="Close post listing dialog"
              onClick={() => postDialogRef.current?.close()}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-bg hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-y-auto p-5">
            {!session ? (
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-bg/70 p-4">
                <p className="text-sm text-ink-soft">
                  Sign in with your FUNAAB account to list items for fellow students on campus.
                </p>
                <Link
                  href="/sign-in"
                  className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  Sign in to post
                </Link>
              </div>
            ) : (
              <form onSubmit={handleCreateListing} className="flex flex-col gap-4" noValidate>
                {postError && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {postError}
                  </p>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="listing-title" className="text-xs font-semibold text-ink">
                    Item title <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="listing-title"
                    name="title"
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. HP EliteBook 840 G5 or MTH 101 Textbook"
                    value={listingForm.title}
                    onChange={(e) => setListingForm((f) => ({ ...f, title: e.target.value }))}
                    className="min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-price" className="text-xs font-semibold text-ink">
                      Price (NGN) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="listing-price"
                      name="priceNaira"
                      type="number"
                      min="0"
                      step="50"
                      required
                      placeholder="15000"
                      value={listingForm.priceNaira}
                      onChange={(e) => setListingForm((f) => ({ ...f, priceNaira: e.target.value }))}
                      className="min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-condition" className="text-xs font-semibold text-ink">
                      Condition
                    </label>
                    <select
                      id="listing-condition"
                      name="condition"
                      value={listingForm.condition}
                      onChange={(e) => setListingForm((f) => ({ ...f, condition: e.target.value }))}
                      className="min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
                    >
                      {LISTING_CONDITIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-location" className="text-xs font-semibold text-ink">
                      Meetup location
                    </label>
                    <input
                      id="listing-location"
                      name="location"
                      type="text"
                      placeholder="e.g. SUB Car Park / Camp"
                      value={listingForm.location}
                      onChange={(e) => setListingForm((f) => ({ ...f, location: e.target.value }))}
                      className="min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="listing-phone" className="text-xs font-semibold text-ink">
                      WhatsApp / Phone number
                    </label>
                    <input
                      id="listing-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="08012345678"
                      value={listingForm.phone}
                      onChange={(e) => setListingForm((f) => ({ ...f, phone: e.target.value }))}
                      className="min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 sm:text-sm"
                    />
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => postDialogRef.current?.close()}
                    className="min-h-11 rounded-xl border border-line px-4 text-xs font-semibold text-ink-soft transition hover:bg-bg hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={posting}
                    className="min-h-11 rounded-xl bg-brand-600 px-5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
                  >
                    {posting ? "Publishing..." : "Publish Listing"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}
