"use client";

import { useState } from "react";
import { Store, ShieldCheck, Phone, MapPin, Globe, Clock3, UploadCloud, CheckCircle2 } from "lucide-react";
import { BusinessShell } from "@/components/business/business-shell";
import { Photo } from "@/components/photo";
import { marketplaceCategories } from "@/lib/mock-data";
import { useBusinessPortal } from "@/lib/business-portal-context";
import { resolveBusinessImage } from "@/lib/media-utils";

const VENDOR_CATEGORIES = marketplaceCategories.filter((c) => c !== "Student to Student");

function BusinessProfileContent() {
  const { business, loading, error, updateBusiness, uploadBusinessImage } = useBusinessPortal();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [selectedCover, setSelectedCover] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedNotice, setSavedNotice] = useState(null);

  function startEditing() {
    if (!business) return;
    setDraft({
      name: business.name || "",
      category: business.category || VENDOR_CATEGORIES[0],
      description: business.description || "",
      phone: business.phone || "",
      location: business.location || "",
      website: business.website || "",
      hours: business.hours || "",
      is_open: Boolean(business.is_open),
      image_key: business.image_key || "",
    });
    setSelectedCover(null);
    setSaveError(null);
    setSavedNotice(null);
    setEditing(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!draft) return;

    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);

    try {
      let imageKey = draft.image_key;
      if (selectedCover) {
        const uploaded = await uploadBusinessImage(selectedCover);
        imageKey = uploaded.key;
      }

      await updateBusiness({
        name: draft.name.trim(),
        category: draft.category,
        description: draft.description.trim(),
        phone: draft.phone.trim(),
        location: draft.location.trim(),
        website: draft.website.trim(),
        hours: draft.hours.trim(),
        is_open: draft.is_open,
        image_key: imageKey,
      });

      setEditing(false);
      setSelectedCover(null);
      setSavedNotice("Store profile updated and live on Marketplace.");
    } catch (err) {
      setSaveError(err?.message || "Could not update store profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !business) {
    return (
      <div className="mx-auto max-w-2xl p-4 lg:p-6">
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface p-6" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="mx-auto max-w-2xl p-4 lg:p-6">
        <div role="alert" className="rounded-2xl bg-tagred-bg px-4 py-3 text-sm text-tagred-text">
          {error || "Could not load your business profile."}
        </div>
      </div>
    );
  }

  const joinedLabel = business.submitted_at
    ? new Date(business.submitted_at).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : "Recently";

  return (
    <>
      <div className="border-b border-line bg-surface px-4 py-6 lg:px-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Photo
            src={resolveBusinessImage(business)}
            alt={business.name}
            icon={Store}
            compact
            className="h-16 w-16 shrink-0 rounded-2xl bg-brand-100"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-semibold text-ink">{business.name}</h1>
              {business.verified && (
                <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Business
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  business.is_open ? "bg-taggreen-bg text-taggreen-text" : "bg-tagred-bg text-tagred-text"
                }`}
              >
                {business.is_open ? "Open" : "Closed"}
              </span>
            </div>
            <p className="text-sm text-ink-soft">{business.category}</p>
            {business.description && <p className="mt-1 max-w-xl text-sm text-ink-soft">{business.description}</p>}
          </div>
          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="min-h-11 shrink-0 rounded-full border border-line px-5 py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
            >
              Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-2xl p-4 lg:p-6">
        {savedNotice && (
          <div role="status" aria-live="polite" className="mb-4 flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedNotice}
          </div>
        )}
        {saveError && (
          <div role="alert" aria-live="assertive" className="mb-4 rounded-2xl bg-tagred-bg px-4 py-3 text-sm text-tagred-text">
            {saveError}
          </div>
        )}

        {editing && draft ? (
          <form onSubmit={handleSave} className="card flex flex-col gap-4 p-5">
            <Field htmlFor="biz-name" label="Business name">
              <input
                id="biz-name"
                name="name"
                required
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </Field>

            <Field htmlFor="biz-category" label="Category">
              <select
                id="biz-category"
                name="category"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              >
                {VENDOR_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <Field htmlFor="biz-description" label="Store description">
              <textarea
                id="biz-description"
                name="description"
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                placeholder="Tell students what you sell, delivery coverage, or specialties…"
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field htmlFor="biz-phone" label="Phone / WhatsApp">
                <input
                  id="biz-phone"
                  name="phone"
                  type="tel"
                  required
                  value={draft.phone}
                  onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                  className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
                />
              </Field>
              <Field htmlFor="biz-location" label="Campus location">
                <input
                  id="biz-location"
                  name="location"
                  required
                  value={draft.location}
                  onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
                  className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
                />
              </Field>
              <Field htmlFor="biz-hours" label="Operating hours">
                <input
                  id="biz-hours"
                  name="hours"
                  value={draft.hours}
                  onChange={(e) => setDraft((d) => ({ ...d, hours: e.target.value }))}
                  placeholder="e.g. Mon-Sat, 8:00 AM - 8:00 PM"
                  className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
                />
              </Field>
              <Field htmlFor="biz-website" label="Instagram / Website (optional)">
                <input
                  id="biz-website"
                  name="website"
                  value={draft.website}
                  onChange={(e) => setDraft((d) => ({ ...d, website: e.target.value }))}
                  placeholder="https://..."
                  className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
                />
              </Field>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                name="is_open"
                checked={draft.is_open}
                onChange={(e) => setDraft((d) => ({ ...d, is_open: e.target.checked }))}
                className="h-4 w-4 rounded accent-brand-600"
              />
              Store is currently open for students
            </label>

            <div className="flex flex-col gap-1">
              <label htmlFor="biz-cover" className="text-xs font-medium text-ink-soft">
                Store banner / logo photo (JPG, PNG, or WebP up to 5 MB)
              </label>
              <label
                htmlFor="biz-cover"
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-bg/60 px-4 py-3 text-sm text-ink-soft hover:border-brand-400"
              >
                <UploadCloud className="h-5 w-5 shrink-0 text-brand-600" />
                <span className="truncate">
                  {selectedCover ? `Selected: ${selectedCover.name}` : "Choose a store cover photo"}
                </span>
                <input
                  id="biz-cover"
                  name="cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setSelectedCover(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="min-h-12 rounded-full bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-12 rounded-full border border-line px-5 py-2 text-sm font-medium text-ink-soft hover:border-brand-300"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="card p-5">
            <dl className="flex flex-col divide-y divide-line text-sm">
              <Row icon={Phone} label="Phone / WhatsApp" value={business.phone} />
              <Row icon={MapPin} label="Location" value={business.location} />
              <Row icon={Clock3} label="Operating hours" value={business.hours || "Not set"} />
              <Row icon={Globe} label="Website / Social" value={business.website || "Not added"} />
              <Row label="Verified since" value={joinedLabel} />
            </dl>
          </div>
        )}
      </div>
    </>
  );
}

export default function BusinessProfilePage() {
  return (
    <BusinessShell>
      <BusinessProfileContent />
    </BusinessShell>
  );
}

function Field({ htmlFor, label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-xs font-medium text-ink-soft">
        {label}
      </label>
      {children}
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="flex items-center gap-2 text-ink-faint">
        {Icon && <Icon className="h-4 w-4" />}
        {label}
      </dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
