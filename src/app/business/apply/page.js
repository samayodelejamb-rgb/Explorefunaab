"use client";

import "@fontsource-variable/caveat";
import { useState, useRef } from "react";
import Link from "next/link";
import {
  Store,
  MapPin,
  Phone,
  Mail,
  MailCheck,
  ShieldCheck,
  Sparkles,
  Utensils,
  Shirt,
  Laptop,
  Wrench,
  Users,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Check,
  Zap,
  TrendingUp,
  Clock,
  ExternalLink,
  ChevronRight,
  Eye,
  MessageCircle,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  TextField,
  PasswordField,
  PasswordStrength,
  PrimaryButton,
  ErrorAlert,
  EmailVerificationStep,
} from "@/components/auth/ui";

const CATEGORIES = [
  {
    id: "Food",
    title: "Food & Dining",
    desc: "Restaurants, shawarma, snacks, drinks, cafeteria",
    icon: Utensils,
    badgeColor: "bg-amber-500/20 text-amber-200 border-amber-400/30",
    gradient: "from-amber-600 via-amber-800 to-brand-950",
    sampleTag: "Fresh & Hot",
  },
  {
    id: "Fashion",
    title: "Fashion & Thrift",
    desc: "Footwear, clothing, thrift drops, bags, jewelry",
    icon: Shirt,
    badgeColor: "bg-rose-500/20 text-rose-200 border-rose-400/30",
    gradient: "from-rose-700 via-violet-900 to-brand-950",
    sampleTag: "Campus Styles",
  },
  {
    id: "Electronics",
    title: "Tech & Gadgets",
    desc: "Phone accessories, chargers, repair, laptops",
    icon: Laptop,
    badgeColor: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
    gradient: "from-emerald-600 via-brand-800 to-brand-950",
    sampleTag: "Tested & Trusted",
  },
  {
    id: "Services",
    title: "Campus Services",
    desc: "Printing, photography, barbering, hair, laundry",
    icon: Wrench,
    badgeColor: "bg-blue-500/20 text-blue-200 border-blue-400/30",
    gradient: "from-blue-600 via-cyan-900 to-brand-950",
    sampleTag: "Quick Service",
  },
  {
    id: "Student to Student",
    title: "Student Market",
    desc: "Peer sales, dorm essentials, crafts, textbooks",
    icon: Users,
    badgeColor: "bg-purple-500/20 text-purple-200 border-purple-400/30",
    gradient: "from-purple-600 via-brand-900 to-brand-950",
    sampleTag: "By Students, For Students",
  },
];

const CAMPUS_HUBS = [
  "Camp Gate",
  "Behind SUB",
  "Isolu Road",
  "Oluwo / Harmony",
  "Motion Ground",
  "Hostel Delivery Only",
];

export default function BusinessApplyPage() {
  const { signup } = useAuth();
  const step2HeadingRef = useRef(null);

  // Stepper: 1 = Business Setup, 2 = Account Security
  const [step, setStep] = useState(1);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  // Form States
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");

  // Feedback States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [pendingVerify, setPendingVerify] = useState(null);

  const selectedCategoryObj = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const emailsMismatch = confirmEmail.length > 0 && confirmEmail.toLowerCase() !== email.toLowerCase();

  // Validate step 1 before proceeding to step 2
  function handleContinueToStep2(e) {
    if (e) e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please enter your business or brand name.");
      return;
    }
    if (!location.trim()) {
      setError("Please specify your campus location or pickup area.");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter your WhatsApp or contact phone number.");
      return;
    }

    setStep(2);
    // Smoothly focus the second step heading for accessibility
    setTimeout(() => {
      step2HeadingRef.current?.focus();
    }, 50);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please fill in your email and password.");
      return;
    }

    if (emailsMismatch) {
      setError("The email confirmation does not match.");
      return;
    }

    setLoading(true);

    signup({
      name: name.trim(),
      email: email.trim(),
      confirmEmail: confirmEmail.trim(),
      password,
      role: "business",
      category,
      location: location.trim(),
      phone: phone.trim(),
    }).then((result) => {
      setLoading(false);
      if (!result.success) {
        setError(result.error);
        return;
      }
      if (result.requiresVerification) {
        setPendingVerify({ email: result.email, onboarding: result.pendingOnboarding });
        return;
      }
      setSubmitted(true);
    });
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="grid min-h-screen lg:grid-cols-12">
        {/* =========================================================================
            LEFT COLUMN: IMMERSIVE BRAND & LIVE PREVIEW SHOWCASE (Desktop)
           ========================================================================= */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-b from-brand-950 via-brand-900 to-brand-800 p-8 text-white lg:col-span-5 lg:flex xl:col-span-5 xl:p-12">
          {/* Subtle Ambient Lighting Orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.06),transparent_55%)]"
          />

          {/* Top Brand & Badge */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              href="/"
              className="group flex items-center gap-3 transition-opacity hover:opacity-90"
              aria-label="Back to Explore FUNAAB homepage"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur-sm transition group-hover:scale-105">
                <BrandMark size="lg" />
              </span>
              <div>
                <span className="font-display text-lg font-bold leading-none tracking-tight">
                  Explore
                </span>
                <span className="block text-xs font-semibold uppercase tracking-wider text-accent-400">
                  FUNAAB
                </span>
              </div>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-white/15 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-accent-400" />
              Vendor Network
            </span>
          </div>

          {/* Hero & Real-Time Interactive Card Preview */}
          <div className="relative z-10 my-auto py-6">
            <p className="font-hand text-3xl text-accent-400">
              Reach the entire campus
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl xl:text-[40px]">
              Sell directly to 20,000+ FUNAAB students.
            </h1>
            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-emerald-100/80">
              Get listed on the student super-app. From food spots in Camp and Isolu to fashion
              drops and gadget repairs, help students discover and order from you.
            </p>

            {/* REAL-TIME PREVIEW CARD (Mirrors Marketplace UI) */}
            <div className="mt-7">
              <div className="mb-2 flex items-center justify-between text-xs text-emerald-200/90">
                <span className="font-semibold uppercase tracking-wider text-accent-300">
                  Live Card Preview
                </span>
                <span className="text-[11px] text-emerald-300/70">
                  How students see your store
                </span>
              </div>

              <div className="group overflow-hidden rounded-2xl border border-white/20 bg-white/10 shadow-2xl backdrop-blur-md transition-all duration-300 hover:border-white/30">
                {/* Simulated Product / Store Banner */}
                <div
                  className={`relative flex h-28 w-full items-end justify-between bg-gradient-to-tr ${selectedCategoryObj.gradient} p-4 transition-colors duration-500`}
                >
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-sm ${selectedCategoryObj.badgeColor}`}
                  >
                    {selectedCategoryObj.sampleTag}
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2.5 py-0.5 text-[10px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Verified Merchant
                  </span>
                </div>

                {/* Card Body */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-white">
                        {name.trim() || "Your Store Name"}
                      </h3>
                      <p className="mt-0.5 text-xs text-emerald-200">
                        {selectedCategoryObj.title}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      Open Now
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-100/70">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-400" />
                    <span className="truncate">{location.trim() || "Camp Gate / Campus Hostels"}</span>
                  </div>

                  {/* Simulated Student Action Button */}
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      disabled
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-500 py-2 text-xs font-bold text-white shadow-sm transition group-hover:bg-brand-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Order on WhatsApp
                    </button>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                      <Phone className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Pillars */}
            <div className="mt-7 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
              <div className="flex items-start gap-2.5">
                <div className="rounded-lg bg-white/10 p-1.5 text-accent-400 ring-1 ring-white/15">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">0% Platform Fee</h4>
                  <p className="text-[11px] text-emerald-100/70">
                    Keep 100% of order sales. We take no cut on your deals.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="rounded-lg bg-white/10 p-1.5 text-accent-400 ring-1 ring-white/15">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Direct WhatsApp</h4>
                  <p className="text-[11px] text-emerald-100/70">
                    Orders land right into your WhatsApp chat or phone.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Social Proof Quote */}
          <div className="relative z-10 border-t border-white/10 pt-4 text-xs text-emerald-200/80">
            <p className="italic">
              &ldquo;Getting listed on Explore FUNAAB gave us direct orders from students in distant hostels we hadn&apos;t reached before.&rdquo;
            </p>
            <p className="mt-1 font-semibold text-white">
              — Campus Vendor, Behind SUB
            </p>
          </div>
        </aside>

        {/* =========================================================================
            RIGHT COLUMN: INTERACTIVE APPLICATION WORKSPACE
           ========================================================================= */}
        <main className="flex flex-col justify-center px-4 py-8 sm:px-8 lg:col-span-7 lg:px-12 xl:col-span-7 xl:px-16">
          <div className="mx-auto w-full max-w-xl">
            {/* Top Navigation & Sign In Shortcut */}
            <header className="mb-6 flex items-center justify-between">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-faint transition hover:text-brand-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore FUNAAB
              </Link>
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-brand-700 transition hover:text-brand-800 hover:underline"
                >
                  Already registered? Sign in
                </Link>
                <ThemeToggle />
              </div>
            </header>

            {/* Mobile Header Banner */}
            <div className="mb-6 lg:hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <BrandMark size="md" />
                  <span className="font-display text-base font-bold text-ink">
                    Explore FUNAAB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMobilePreview((v) => !v)}
                  className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showMobilePreview ? "Hide Preview" : "See Live Preview"}
                </button>
              </div>

              {/* Mobile Expandable Preview */}
              {showMobilePreview && (
                <div className="mt-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
                  <p className="text-xs font-semibold text-ink-faint">Live Card Preview:</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
                      {name.trim() ? name.trim()[0].toUpperCase() : <Store className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {name.trim() || "Your Store Name"}
                      </p>
                      <p className="text-xs text-brand-700">{selectedCategoryObj.title}</p>
                      <p className="text-[11px] text-ink-faint">
                        {location.trim() || "Camp / Gate Area"}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Verified
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* ===================================================================
                STATE A: APPLICATION SUBMITTED (SUCCESS CELEBRATION)
               =================================================================== */}
            {submitted ? (
              <div className="flex flex-col items-center rounded-3xl border border-line bg-surface p-8 text-center shadow-sm sm:p-10">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-8 ring-brand-50/50">
                  <CheckCircle2 className="h-9 w-9" />
                </div>

                <span className="mt-5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  ✨ Application Received
                </span>

                <h1 className="font-display mt-3 text-2xl font-bold text-ink sm:text-3xl">
                  Welcome aboard, {name}!
                </h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
                  Your vendor registration for <strong className="text-ink">{name}</strong> has been submitted to Explore FUNAAB administration.
                </p>

                {/* Status Box */}
                <div className="mt-6 w-full rounded-2xl border border-line bg-bg p-4 text-left sm:p-5">
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                      Application Summary
                    </span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Clock className="h-3.5 w-3.5" /> Under Review
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-ink-faint">Category</dt>
                      <dd className="font-semibold text-ink">{selectedCategoryObj.title}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-faint">Campus Base</dt>
                      <dd className="font-semibold text-ink">{location}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-faint">WhatsApp / Contact</dt>
                      <dd className="font-semibold text-ink">{phone}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-faint">Account Email</dt>
                      <dd className="truncate font-semibold text-ink">{email}</dd>
                    </div>
                  </dl>
                </div>

                {/* What Happens Next */}
                <div className="mt-6 w-full space-y-3 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                    What happens next
                  </p>
                  <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-xs">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">
                      1
                    </span>
                    <p className="text-ink-soft">
                      Our student moderators review your business to verify you are a genuine campus seller.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-xs">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">
                      2
                    </span>
                    <p className="text-ink-soft">
                      Once verified, your store receives the <strong className="text-ink">Verified Campus Merchant</strong> badge and goes live on the Marketplace.
                    </p>
                  </div>
                </div>

                {/* Action CTA */}
                <div className="mt-8 flex w-full flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/business"
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
                  >
                    Go to Business Portal <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-bg"
                  >
                    Switch Account
                  </Link>
                </div>
              </div>
            ) : pendingVerify ? (
              <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
                <h1 className="font-display text-xl font-semibold text-ink">Verify your business email</h1>
                <p className="mt-1 mb-5 text-sm text-ink-soft">
                  Enter the 6-digit code we sent to submit your store application.
                </p>
                <EmailVerificationStep
                  email={pendingVerify.email}
                  onboarding={pendingVerify.onboarding}
                  onVerified={() => setSubmitted(true)}
                  onBack={() => setPendingVerify(null)}
                />
              </div>
            ) : (
              /* ===================================================================
                 STATE B: ACTIVE MULTI-STEP APPLICATION FORM
                 =================================================================== */
              <div>
                {/* Stepper Header */}
                <div className="mb-7">
                  <nav aria-label="Application Progress" className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        step === 1
                          ? "bg-brand-600 text-white shadow-sm"
                          : "border border-line bg-surface text-ink-soft hover:text-brand-700"
                      }`}
                      aria-current={step === 1 ? "step" : undefined}
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20 text-[10px]">
                        1
                      </span>
                      Store Profile
                    </button>

                    <ChevronRight className="h-3.5 w-3.5 text-ink-faint" />

                    <button
                      type="button"
                      onClick={() => {
                        if (name.trim() && location.trim() && phone.trim()) {
                          setStep(2);
                        } else {
                          handleContinueToStep2();
                        }
                      }}
                      className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        step === 2
                          ? "bg-brand-600 text-white shadow-sm"
                          : "border border-line bg-surface text-ink-soft hover:text-brand-700"
                      }`}
                      aria-current={step === 2 ? "step" : undefined}
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20 text-[10px]">
                        2
                      </span>
                      Account Login
                    </button>
                  </nav>

                  <div className="mt-4">
                    <h2
                      tabIndex={-1}
                      ref={step2HeadingRef}
                      className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl focus:outline-none"
                    >
                      {step === 1 ? "Set up your campus store" : "Secure your vendor account"}
                    </h2>
                    <p className="mt-1 text-sm text-ink-soft">
                      {step === 1
                        ? "Pick your category and tell students where to find you."
                        : "Enter your credentials so you can manage your listings and profile."}
                    </p>
                  </div>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="mb-6">
                    <ErrorAlert message={error} />
                  </div>
                )}

                {/* FORM */}
                <form onSubmit={step === 1 ? handleContinueToStep2 : handleSubmit} noValidate>
                  {/* STEP 1: STORE DETAILS */}
                  {step === 1 && (
                    <div className="flex flex-col gap-6">
                      {/* Category Selection */}
                      <fieldset className="flex flex-col gap-2.5">
                        <legend className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-faint">
                          <span>Select Store Category <span className="text-accent-600">*</span></span>
                          <span className="font-normal normal-case text-ink-faint">Pick the best match</span>
                        </legend>

                        <div
                          role="radiogroup"
                          aria-label="Store Category"
                          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                        >
                          {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            const isSelected = category === cat.id;
                            return (
                              <label
                                key={cat.id}
                                className={`group relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all ${
                                  isSelected
                                    ? "border-brand-600 bg-brand-50/70 shadow-sm ring-1 ring-brand-600"
                                    : "border-line bg-surface hover:border-brand-200 hover:bg-bg/40"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="category"
                                  value={cat.id}
                                  checked={isSelected}
                                  onChange={() => setCategory(cat.id)}
                                  className="sr-only"
                                />
                                <div
                                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                                    isSelected
                                      ? "bg-brand-600 text-white shadow-sm"
                                      : "bg-bg text-ink-faint group-hover:text-brand-600"
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm font-semibold leading-tight ${
                                      isSelected ? "text-brand-900" : "text-ink"
                                    }`}
                                  >
                                    {cat.title}
                                  </p>
                                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-faint">
                                    {cat.desc}
                                  </p>
                                </div>
                                {isSelected && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      {/* Store Name Field */}
                      <TextField
                        id="business-name"
                        label="Business / Brand Name"
                        required
                        icon={Store}
                        autoComplete="organization"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Mama T's Kitchen or Camp Sneaker Plug"
                        hint="The official name students will see on the Explore FUNAAB directory."
                      />

                      {/* Campus Location with Quick Chips */}
                      <div className="flex flex-col gap-2">
                        <TextField
                          id="business-location"
                          label="Campus Base / Pickup Spot"
                          required
                          icon={MapPin}
                          autoComplete="address-level2"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder="e.g. Camp Gate Complex, Behind SUB, or Isolu"
                          hint="Where students pick up or receive orders."
                        />

                        {/* Quick Campus Hub Chips */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[11px] font-medium text-ink-faint">Popular hubs:</span>
                          {CAMPUS_HUBS.map((hub) => (
                            <button
                              key={hub}
                              type="button"
                              onClick={() => setLocation(hub)}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                                location === hub
                                  ? "bg-brand-600 text-white shadow-sm"
                                  : "border border-line bg-surface text-ink-soft hover:border-brand-300 hover:text-brand-700"
                              }`}
                            >
                              {hub}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* WhatsApp / Phone */}
                      <TextField
                        id="business-phone"
                        label="WhatsApp / Contact Phone Number"
                        required
                        type="tel"
                        icon={Phone}
                        autoComplete="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 0803 123 4567"
                        hint="Used by students to make orders or ask questions directly."
                      />

                      {/* Next Step Button */}
                      <div className="pt-2">
                        <button
                          type="submit"
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                        >
                          Continue to Account Credentials <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: ACCOUNT SECURITY */}
                  {step === 2 && (
                    <div className="flex flex-col gap-5">
                      <div className="rounded-2xl border border-line bg-surface p-4 text-xs text-ink-soft">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700 font-bold">
                              {selectedCategoryObj.title[0]}
                            </span>
                            <div>
                              <p className="font-semibold text-ink">{name || "Your Business"}</p>
                              <p className="text-ink-faint">{selectedCategoryObj.title} · {location || "Campus"}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-xs font-semibold text-brand-700 hover:underline"
                          >
                            Edit details
                          </button>
                        </div>
                      </div>

                      <TextField
                        id="business-email"
                        label="Business Email Address"
                        type="email"
                        required
                        icon={Mail}
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@yourbusiness.com"
                        hint="Used to sign in and receive official verification notices."
                      />

                      <TextField
                        id="confirm-email"
                        label="Confirm Email Address"
                        type="email"
                        required
                        icon={MailCheck}
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        error={emailsMismatch ? "Emails do not match" : undefined}
                        value={confirmEmail}
                        onChange={(e) => setConfirmEmail(e.target.value)}
                        placeholder="Repeat your email"
                      />

                      <div className="flex flex-col gap-2">
                        <PasswordField
                          id="business-password"
                          label="Create Account Password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                        />
                        {password.length > 0 && <PasswordStrength value={password} />}
                      </div>

                      {/* Safe Community Notice */}
                      <div className="flex items-start gap-3 rounded-2xl border border-brand-200/60 bg-brand-50/60 p-4 text-xs text-brand-900">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                        <div className="space-y-1">
                          <p className="font-semibold">Campus Verification Guarantee</p>
                          <p className="text-brand-800/80 leading-relaxed">
                            Every applicant is reviewed by student community admins before approval to maintain trust and protect students from scams.
                          </p>
                        </div>
                      </div>

                      {/* Navigation & Submit CTA */}
                      <div className="flex flex-col gap-3 pt-2">
                        <PrimaryButton
                          loading={loading}
                          loadingLabel="Submitting application…"
                          className="w-full shadow-md shadow-brand-700/15"
                        >
                          <span className="flex items-center gap-2">
                            Submit Application & Create Account
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        </PrimaryButton>

                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-ink-faint transition hover:text-ink"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" /> Back to Store Details
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Footer Switcher */}
                <div className="mt-8 border-t border-line pt-5 text-center text-xs text-ink-soft">
                  Are you a student looking for courses and materials?{" "}
                  <Link
                    href="/signup"
                    className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
                  >
                    Create student account
                  </Link>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
