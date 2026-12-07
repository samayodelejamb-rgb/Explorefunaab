"use client";

import { useRef, useState } from "react";
import { AlertCircle, Tag } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { mapApiListing } from "@/lib/media-utils";

const LISTING_CONDITIONS = ["New", "Like New", "Used"];

const EMPTY_FORM = {
  title: "",
  priceNaira: "",
  condition: "Used",
  location: "",
  phone: "",
};

const FIELD_CLASS =
  "min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink placeholder:text-ink-faint outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-300/30 sm:text-sm";

function validateField(name, value) {
  if (name === "title" && !String(value || "").trim()) {
    return "Please enter a title for your item.";
  }
  if (name === "priceNaira") {
    const raw = String(value ?? "").trim();
    const num = Number(raw);
    if (!raw || !Number.isFinite(num) || num < 0) {
      return "Please enter a valid price in Naira (e.g. 15000).";
    }
  }
  return "";
}

export function PostStudentListingForm({
  idPrefix = "listing",
  autoFocusTitle = false,
  defaultPhone = "",
  onCreated,
  onCancel,
  submitLabel = "Publish Listing",
}) {
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, phone: defaultPhone || "" }));
  const [touched, setTouched] = useState({ title: false, priceNaira: false });
  const [posting, setPosting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const titleRef = useRef(null);
  const priceRef = useRef(null);

  const titleError = touched.title ? validateField("title", form.title) : "";
  const priceError = touched.priceNaira ? validateField("priceNaira", form.priceNaira) : "";

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (submitError) setSubmitError("");
  }

  function handleBlur(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ title: true, priceNaira: true });
    setSubmitError("");

    const nextTitleErr = validateField("title", form.title);
    const nextPriceErr = validateField("priceNaira", form.priceNaira);

    if (nextTitleErr) {
      titleRef.current?.focus();
      return;
    }
    if (nextPriceErr) {
      priceRef.current?.focus();
      return;
    }

    setPosting(true);
    const res = await apiRequest("/marketplace/listings/", {
      method: "POST",
      body: {
        title: form.title.trim(),
        category: "Student to Student",
        price_kobo: Math.round(Number(form.priceNaira) * 100),
        condition: form.condition,
        location: form.location.trim(),
        phone: form.phone.trim(),
      },
    });
    setPosting(false);

    if (!res.ok || !res.data) {
      setSubmitError(res.error || "Could not publish listing. Please try again.");
      return;
    }

    setForm(EMPTY_FORM);
    setTouched({ title: false, priceNaira: false });
    onCreated?.(mapApiListing(res.data));
  }

  const titleId = `${idPrefix}-title`;
  const titleErrId = `${idPrefix}-title-error`;
  const priceId = `${idPrefix}-price`;
  const priceErrId = `${idPrefix}-price-error`;
  const locationId = `${idPrefix}-location`;
  const phoneId = `${idPrefix}-phone`;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {submitError && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-tagred-text/30 bg-tagred-bg px-3.5 py-2.5 text-xs font-medium text-tagred-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={titleId} className="text-xs font-semibold text-ink">
          Item title <span className="text-rose-600" aria-hidden="true">*</span>
        </label>
        <input
          ref={titleRef}
          id={titleId}
          name="title"
          type="text"
          required
          autoFocus={autoFocusTitle}
          enterKeyHint="next"
          aria-invalid={titleError ? "true" : "false"}
          aria-describedby={titleError ? titleErrId : undefined}
          placeholder="e.g. HP EliteBook 840 G5 or MTH 101 Textbook"
          value={form.title}
          onBlur={() => handleBlur("title")}
          onChange={(e) => updateField("title", e.target.value)}
          className={`${FIELD_CLASS} ${titleError ? "border-tagred-text" : ""}`}
        />
        {titleError && (
          <p id={titleErrId} className="flex items-center gap-1.5 text-xs font-medium text-tagred-text">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {titleError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={priceId} className="text-xs font-semibold text-ink">
            Price (NGN) <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <input
            ref={priceRef}
            id={priceId}
            name="priceNaira"
            type="number"
            inputMode="numeric"
            min="0"
            step="50"
            required
            enterKeyHint="next"
            aria-invalid={priceError ? "true" : "false"}
            aria-describedby={priceError ? priceErrId : undefined}
            placeholder="15000"
            value={form.priceNaira}
            onBlur={() => handleBlur("priceNaira")}
            onChange={(e) => updateField("priceNaira", e.target.value)}
            className={`${FIELD_CLASS} ${priceError ? "border-tagred-text" : ""}`}
          />
          {priceError && (
            <p id={priceErrId} className="flex items-center gap-1.5 text-xs font-medium text-tagred-text">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {priceError}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs font-semibold text-ink">Condition</legend>
          <div className="grid min-h-12 grid-cols-3 gap-1.5 rounded-xl border border-line bg-bg p-1">
            {LISTING_CONDITIONS.map((cond) => {
              const checked = form.condition === cond;
              return (
                <label
                  key={cond}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand-400 ${
                    checked
                      ? "bg-brand-600 text-white shadow-xs"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="condition"
                    value={cond}
                    checked={checked}
                    onChange={(e) => updateField("condition", e.target.value)}
                    className="sr-only"
                  />
                  <span>{cond}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={locationId} className="text-xs font-semibold text-ink">
            Meetup location
          </label>
          <input
            id={locationId}
            name="location"
            type="text"
            enterKeyHint="next"
            placeholder="e.g. SUB Car Park / Camp"
            value={form.location}
            onChange={(e) => updateField("location", e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={phoneId} className="text-xs font-semibold text-ink">
            WhatsApp / Phone number
          </label>
          <input
            id={phoneId}
            name="phone"
            type="tel"
            autoComplete="tel"
            enterKeyHint="done"
            placeholder="08012345678"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            className={FIELD_CLASS}
          />
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-xl border border-line px-4 text-xs font-semibold text-ink-soft transition hover:bg-bg hover:text-ink"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={posting}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          {posting ? "Publishing..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
