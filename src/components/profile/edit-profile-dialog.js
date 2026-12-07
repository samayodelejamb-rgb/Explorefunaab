"use client";

import { useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { colleges, levels } from "@/lib/mock-data";

const FIELD_CLASS =
  "min-h-12 w-full rounded-xl border border-line bg-bg px-3.5 text-base text-ink placeholder:text-ink-faint outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-300/30 sm:text-sm";

function buildInitialState(session) {
  const matchedCollege = colleges.find((c) => c.id === session?.college) ?? colleges[0];
  const matchedLevel = levels.includes(session?.level) ? session.level : levels[0];
  const matchedDept = matchedCollege.departments.includes(session?.department)
    ? session.department
    : matchedCollege.departments[0];

  return {
    fullName: session?.name || "",
    bio: session?.bio || "",
    phone: session?.phone || "",
    collegeId: matchedCollege.id,
    department: matchedDept,
    level: matchedLevel,
  };
}

export function EditProfileForm({ session, onSaved, onCancel }) {
  const { updateProfile } = useAuth();
  const [form, setForm] = useState(() => buildInitialState(session));
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const fullNameRef = useRef(null);

  const isPresidentLocked =
    session?.role === "college_president" && session?.status === "approved";

  const selectedCollege = colleges.find((c) => c.id === form.collegeId) ?? colleges[0];
  const nameError = nameTouched && !form.fullName.trim() ? "Please enter your full name." : "";

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError("");
  }

  function handleCollegeChange(nextCollegeId) {
    const nextCollege = colleges.find((c) => c.id === nextCollegeId) ?? colleges[0];
    setForm((prev) => ({
      ...prev,
      collegeId: nextCollege.id,
      department: nextCollege.departments.includes(prev.department)
        ? prev.department
        : nextCollege.departments[0],
    }));
    if (submitError) setSubmitError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNameTouched(true);
    setSubmitError("");

    const cleanName = form.fullName.trim();
    if (!cleanName) {
      fullNameRef.current?.focus();
      return;
    }

    setSaving(true);
    const payload = {
      full_name: cleanName,
      bio: form.bio.trim(),
      phone: form.phone.trim(),
      department: form.department,
      level: form.level,
      ...(isPresidentLocked ? {} : { college_id: form.collegeId }),
    };

    const result = await updateProfile(payload);
    setSaving(false);

    if (!result.success) {
      setSubmitError(result.error || "Could not save your profile changes.");
      return;
    }

    onSaved?.(result.account);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-labelledby="edit-profile-title" noValidate>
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
        <label htmlFor="edit-full-name" className="text-xs font-semibold text-ink">
          Full name <span className="text-rose-600" aria-hidden="true">*</span>
        </label>
        <input
          ref={fullNameRef}
          id="edit-full-name"
          name="full_name"
          type="text"
          required
          autoFocus
          maxLength={150}
          autoComplete="name"
          enterKeyHint="next"
          aria-invalid={nameError ? "true" : "false"}
          aria-describedby={nameError ? "edit-full-name-error" : undefined}
          placeholder="e.g. Kehinde Adewale"
          value={form.fullName}
          onBlur={() => setNameTouched(true)}
          onChange={(e) => updateField("fullName", e.target.value)}
          className={`${FIELD_CLASS} ${nameError ? "border-tagred-text" : ""}`}
        />
        {nameError && (
          <p id="edit-full-name-error" className="flex items-center gap-1.5 text-xs font-medium text-tagred-text">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {nameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="edit-bio" className="text-xs font-semibold text-ink">
            Bio
          </label>
          <span className="text-[11px] text-ink-faint">{form.bio.length}/240</span>
        </div>
        <textarea
          id="edit-bio"
          name="bio"
          rows={2}
          maxLength={240}
          placeholder="Tell fellow FUNAABites what you study, build, or enjoy on campus"
          value={form.bio}
          onChange={(e) => updateField("bio", e.target.value)}
          className="min-h-20 w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-faint outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-300/30 sm:text-sm"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="edit-phone" className="text-xs font-semibold text-ink">
          WhatsApp / Phone number
        </label>
        <input
          id="edit-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          enterKeyHint="next"
          placeholder="e.g. 0803 555 0142"
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
          className={FIELD_CLASS}
        />
      </div>

      <fieldset className="flex flex-col gap-3.5 rounded-2xl border border-line bg-bg/50 p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-faint">
          Academic details
        </legend>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-college" className="text-xs font-semibold text-ink">
              College
            </label>
            {isPresidentLocked ? (
              <div
                id="edit-college"
                className="flex min-h-12 items-center rounded-xl border border-line bg-surface/70 px-3.5 text-sm font-medium text-ink-soft"
              >
                {selectedCollege.id} (Locked to role)
              </div>
            ) : (
              <div className="relative">
                <select
                  id="edit-college"
                  name="college_id"
                  value={form.collegeId}
                  onChange={(e) => handleCollegeChange(e.target.value)}
                  className={`${FIELD_CLASS} appearance-none pr-9`}
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-level" className="text-xs font-semibold text-ink">
              Level
            </label>
            <div className="relative">
              <select
                id="edit-level"
                name="level"
                value={form.level}
                onChange={(e) => updateField("level", e.target.value)}
                className={`${FIELD_CLASS} appearance-none pr-9`}
              >
                {levels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-department" className="text-xs font-semibold text-ink">
            Department
          </label>
          <div className="relative">
            <select
              id="edit-department"
              name="department"
              value={form.department}
              aria-describedby="edit-college-hint"
              onChange={(e) => updateField("department", e.target.value)}
              className={`${FIELD_CLASS} appearance-none pr-9`}
            >
              {selectedCollege.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            />
          </div>
          <p id="edit-college-hint" className="text-[11px] leading-snug text-ink-faint">
            {selectedCollege.name}
          </p>
        </div>
      </fieldset>

      <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-xl border border-line px-4 text-xs font-semibold text-ink-soft transition hover:bg-bg hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
