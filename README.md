# Explore FUNAAB — Frontend

The Student Platform home screen for Explore FUNAAB, built as a Next.js
(App Router) + Tailwind CSS frontend, matching the real homepage mockup.
No backend — this is deliberately frontend-only, built with mock data, so
the UI can be reviewed and iterated on independently of backend work.

Written in plain JavaScript — no TypeScript.

## Layout

- **Top header** — logo, global search, notifications (with unread badge),
  profile
- **Left sidebar** (desktop) / **bottom nav** (mobile) — Home, Academics,
  Events, Marketplace, Explore, Communities, plus a school-info
  card and a "More than a university" community card at the bottom of the
  sidebar
- **Hero banner** — greeting + search, over a stand-in for real campus
  photography (see "About the photos" below)
- **Quick action tiles** — the same five sections as the nav, as tappable
  tiles with a short blurb each
- **Your Day** — a light card holding four sub-cards: today's classes,
  the next deadline, today's events, and an important notice
- **Popular Events** — horizontal cards with a date badge, category,
  venue, interested count, and a "Get Ticket" CTA
- **Marketplace** — category filter chips (Food/Fashion/Electronics/
  Services/Student to Student) filtering a grid of vendor cards with
  rating, open/closed status, and hours
- **Explore FUNAAB** — a grid of place categories (Food, Hangouts, Sports)
  with place counts
- **Right rail** — weather widget, Recent Announcements (with colored
  category tags), Trending Around FUNAAB (tabbed: Events/Vendors/Places/
  Listings)

## Pages

- **Home** (`/`) — as described above
- **Academics** (`/academics`) — weekly timetable (tabbed by day), registered
  courses with credit units, all deadlines, all notices
- **Events** (`/events`) — category-filterable grid of every event, each
  with a description, venue, date, and "Get Ticket" CTA
- **Marketplace** (`/marketplace`) — a Businesses / Student Listings toggle.
  Businesses filters by category (Food/Fashion/Electronics/Services) with
  ratings and hours; Student Listings shows peer-to-peer items with seller
  and "Message Seller"
- **Explore** (`/explore`) — a place-category grid that filters a list of
  specific places below it (tap a category to filter, tap again to clear)
- **Communities** (`/communities`) — department/club/hall groups, filterable
  by category, with a working (local-state) Join/Joined toggle
- **Profile** (`/profile`, reached via the header avatar, not the main nav —
  matching the brief) — student summary with a Verified Student badge,
  stats (communities/listings/events), joined communities, listings, and
  an account details panel

The top header is fully interactive now too: the notification bell opens a
real dropdown (unread badge count is derived from the notifications list,
not hardcoded; clicking a notification or "Mark all as read" updates it),
and the profile avatar opens a menu with View Profile / Settings / Sign Out.
Both close on an outside click. "Sign Out" intentionally does nothing
beyond closing the menu — there's no auth in this build, so it doesn't
pretend to sign anyone out.

Nothing 404s and nothing is a dead "coming soon" page anymore.

- **Search** (`/search?q=...`) — the first genuinely functional (not just
  UI) piece: both search bars (header and the Home hero banner) actually
  submit here, and results are real filtered matches across every mock
  data source — events, marketplace businesses, student listings, courses,
  communities, places, and announcements — grouped by type with counts and
  a "View all" link per group. See `src/lib/search.js`; it's a plain
  case-insensitive substring match per type, written so swapping in a real
  database search later means changing that one file.

## Signup collects College/Department/Level for real now

Every student used to show the same fixed persona (Kehinde, Agricultural
Economics, COLAMRUD) no matter what they typed at signup — name/email
were personalized, but department wasn't. Fixed properly:

- **Cascading College → Department select** on `/signup`, not one flat
  list of all ~17 departments across every college — pick your college
  first, the department dropdown narrows to just that college's real
  ones. Added a Level select alongside it while in there.
- **Validated server-side** (well, mock-server-side) in
  `src/mocks/handlers.js` — signup requires a real college, a department
  that actually belongs to that college, and a level for student
  accounts, rejecting anything else with a 400.
- **Actually used, not just stored.** `/academics` now resolves the
  logged-in student's real college/department (`session.college`/
  `session.department`, falling back to the demo persona only for
  accounts that don't have them) and matches approved College Rep
  submissions against *that* — so a COLENG student sees COLENG's
  approved timetable, not COLAMRUD's. Deliberately does **not** fall back
  to the bundled Agricultural Economics demo data for a different
  department, either — that would be actively wrong, not just a
  placeholder, so other departments get an honest "nothing published
  yet" instead of borrowed data that isn't theirs. Profile and the header
  now show the real level/department/college too.

## MSW: a real mock backend for auth

Login and signup used to be plain JavaScript functions that ran inline —
no network request, nothing to see in the browser's dev tools. Now they
go through [MSW (Mock Service Worker)](https://mswjs.io/): real
`fetch("/api/auth/login")` / `fetch("/api/auth/signup")` calls, actually
intercepted at the network layer by a service worker
(`public/mockServiceWorker.js`, generated by `npx msw init`) and handled
by real request handlers in `src/mocks/handlers.js` — real HTTP status
codes (400/401/404/409), a real JSON response body, visible in the
Network tab like an actual API call. This is the point of MSW: the
frontend genuinely can't tell the difference between this and a real
backend, which also means swapping in a real one later is a much smaller
change than replacing hand-rolled function calls would be.

**What's actually validated now, server-side (well, mock-server-side) —
not just client-side hints:**

- **Wrong password or unknown email** on login → 401, "Incorrect email or
  password." (deliberately identical, so the form can't be used to find out
  who has an account)
- **Duplicate email** on signup → 409, "An account with this email
  already exists." (emails are compared case-insensitively)
- **Weak password** on signup → 400, rejects anything under 6 characters,
  all-numeric passwords, and a short list of common weak passwords
  (`password`, `123456`, `qwerty`, etc.)
- **Email confirmation mismatch** → every signup flow (student, business,
  college rep) now has a "Confirm email" field; if it doesn't match, 400,
  "Emails don't match."

**How it's wired in, technically:** `src/mocks/browser.js` exports
`ensureMockBackendReady()`, which lazily imports `msw/browser` and
`setupWorker()` — deferred until actually called, because `setupWorker`
throws if evaluated outside a real browser (which happens during Next.js's
server-side prerendering otherwise — hit this exact error while building
it). `src/components/mock-backend-bootstrap.js` kicks that off as early as
possible on app mount without blocking rendering, and `auth-context.js`'s
`login()`/`signup()` both `await` the same shared promise before their
first `fetch()`, so it's correct even on a cold start where a request
might fire before the worker's finished registering.

## Signup, login, and Business visibility — tightened for real

Three related fixes, all from the same conversation:

**Business is no longer a visible signup option.** Same reasoning as
College Rep: `/signup` is student-only now, no role toggle at all.
Running a business isn't something to present as equally weighted next to
"I'm a student" on a campus app — it's its own thing, reachable via its
own low-key page (`/business/apply`, linked as small text under the main
signup form, same treatment the College Rep link already had), not a
default choice everyone sees.

**Login actually checks credentials now.** It used to accept literally
any email and any password and log you in as a freshly-invented student
account (with an ugly name derived from the email, e.g.
`"john.doe123@..."` → "john doe123"). That's gone — see the MSW section
above for the real mechanism now (`src/mocks/handlers.js` is where the
actual checks live). Wrong credentials show a real error on the login page ("Incorrect email or
password.") — the same message whether the email has an account or not, so the
form can't be used to discover who's registered. Forgot-password likewise
answers the same way for every email and never reveals a password.

**There are no demo logins.** A student or business account exists only if
someone signs up for it (`/signup`, `/business/apply`). The login page has no
quick-fill credentials. The one seeded account is the admin (admins can't
self-register; `src/mocks/accounts.js`), whose email is `admin.yusuf@funaab.edu.ng`
and password `demo1234` — never shown in the UI. Replace it when a real
backend exists.

On every page load the stored session is checked against the account store
(`src/mocks/accounts.js`): a leftover session for an account that doesn't
exist, or a hand-edited `localStorage` entry, is discarded. Passwords are never
returned by the API or kept in the session.

**Honest limitation kept as-is, on purpose:** Business Portal access
itself still isn't approval-gated the way College Rep now is — logging in
as a business shows the fixed Mama T's Kitchen demo content regardless of
which business account you used. Fully gating that (separate per-business
data, real approval before dashboard access) is a bigger lift than this
round's scope — this pass fixed *visibility* and *login security*, not a
second full approval pipeline. Said so plainly rather than pretending it's
further along than it is.

## Design system and photos

The signed-in app (home, academics, events, marketplace, explore, profile and
the shell around them) shares one visual system, so a change in one place
improves every page:

- **Type:** Sora for headings, Inter for body text, both self-hosted through
  `@fontsource-variable/*` (imported in `layout.js`). Nothing loads from Google
  Fonts, so it works on restricted or slow networks.
- **Tokens** (`globals.css`): the green palette (now including the previously
  missing `brand-300`/`brand-400`), softer neutrals with accessible small-text
  contrast, green-tinted shadows, and a few shared classes: `.card`,
  `.card-lift` (hover rise), `.eyebrow`, `.rise` (gentle entrance), plus one
  keyboard focus ring and `prefers-reduced-motion` support.
- **Shared parts:** `PageHeader`, `SectionHeader`, `FilterChip`, `Photo`.
  The sidebar is sticky and ends in a campus postcard; the mobile nav shows an
  active pill. The header is a fixed 64px so the sidebar always lines up.
- **Profile** shows only the signed-in account's own details (name, level,
  department, college, email, member-since). The demo persona's bio, "Verified
  Student" badge, listings and made-up stats no longer appear on real accounts.

- **Report** opens as a centred dialog rendered into `<body>` (so no card can
  clip it), with radio reasons, Escape / click-outside to close, and a
  confirmation. Events have their own reasons list.
- **Search** results are clickable rows with a type icon and the matched text
  highlighted; empty and no-result states offer suggestions.
- **Phones:** the header is a single compact row (search is an icon that opens
  the search page); the "All" tab is the default on Marketplace.
- Placeholder art varies per slot (pattern, tilt and angle come from the slot
  name), so a grid of cards without photos never looks like copies of one tile.

### Photos

`<Photo src=... />` (`src/components/photo.js`) shows a real picture when one
exists and a designed placeholder when it doesn't, so nothing is ever a broken
image. To add photos, follow `public/images/README.md`, a generated shot list of
all 39 slots with the exact file name for each. Drop the file in, restart
`npm run dev`, and it appears; no code changes. `next.config.mjs` scans
`public/images/` at startup to know which files exist.

## MVP scope and feature switches

Scope was set from the October 2026 student survey (27 responses): students
asked for **timetables and course materials** first, then **campus navigation**
and places; event ticketing ranked last, and the vendor side, communities and
analytics weren't asked about or aren't needed before there is a backend.

`src/lib/features.js` holds the switches. A switch off **hides** the feature
(nav links, buttons, and the page shows a "coming soon" screen) but keeps all
of its code, so turning it back on is one line.

| Switch | Default | What it hides |
|---|---|---|
| `ticketing` | off | "Get Ticket", My Tickets, the Profile ticket tile, `/tickets`. Events stay as plain listings. |
| `communities` | off | Nav item, home tile, profile section, search group, `/communities`. |
| `businessPortal` | off | The vendor dashboard `/business/*`. Vendors can still apply at `/business/apply`; the applicant sees an "application is in" screen and admin can still review applications. |
| `adminAnalytics` | off | Admin Analytics and Audit Log pages (activity is still recorded). |
| `ratings` | off | Star ratings and review counts (placeholder numbers). |

The invented "6,800+ students / 200+ vendors" stats were removed from the
landing page and the login panel, and the home "places" tiles now show real
counts instead of made-up ones. `SHOW_PREVIEWS` in `landing-page.js` still
controls the two listing teasers on the public landing page.

### What was added from the survey

- **Course materials** (`/academics/materials`): notes, slides, past questions,
  assignments and templates, grouped per course (not per class set, so they
  carry over to the next set), filterable by session and type, searchable.
  Each file shows who posted it and whether it is **verified**; "Report" uses
  material-specific reasons. Students see their own department's courses by
  default, with an explicit note when nothing is published for them yet.
  There is no file storage yet, so Download hands over a clearly labelled
  sample `.txt`. Real uploads arrive with the backend.
- **Verified notices** (Academics): every notice shows its source and a
  Verified / Not yet verified mark, and class or venue changes are tagged.
- **Explore is now a places finder** (`/explore`): lecture halls, CBT centres,
  food, hangouts, sports and services, with search, category filters and a
  "Get directions" link to Google Maps. Coordinates (`lat`/`lng`) are `null`
  until the team collects real ones, so directions search by place name. The
  place list is **sample data** drawn from venues already in the app and must
  be checked by the team. Students can report a missing or wrong place.
- Deadlines, notices and events now use current (Nov 2026) dates.

## Event Ticketing (switched off for the MVP, see `features.js`)

"Get Ticket" used to be a dead button everywhere it appeared (Home,
`/events`) — clicked, nothing happened. Now it's real, via
`src/lib/tickets-context.js` (same `localStorage`-backed pattern as
reports/admin-store): clicking it issues an actual ticket with a unique
code, the button switches to a disabled "Ticket Secured" state so you
can't double-book the same event, and it shows up on a new **My Tickets**
page (`/tickets`) styled like an actual ticket stub — event, venue, price,
a monospace ticket code, perforated-edge visual touch. Linked from both
`/events` and a live-count stat tile on `/profile`.

## Timetable & course updates: Admin's job, Admin's alone

After another pass on the "who should be trusted to edit academic data" question,
the answer changed: trusted elected-student middlemen turned out to be an extra
moving part and an extra role to vet, not a help — the whole
apply → approve → submit → review → publish pipeline collapsed into one
clear responsibility. **Admin is the single author of academic data.**

- **`/admin/timetable-updates`** replaces both the rep's Submit form and
  Admin's review queue. It's one page: a publish form (college, semester
  label, what's changing, then add/remove course and timetable rows —
  each tagged with a department from that college's real list) plus a
  Published list below with expand-to-see details and a Remove action.
  Every publish/delete is logged to the audit trail.
- **No approval step.** What Admin publishes goes live immediately on
  `/academics` — the page shows the newest published package for the
  student's college, filtered to that student's own department, with a
  "Published by Admin · [Semester]" banner. Wrong data published is fixed
  by publishing again or removing the package, not by a review cycle.
- **`timetableSubmissions` → `timetableUpdates`** in `mock-data.js` and
  `admin-store.js` — same package shape (courses + timetable rows with
  `department` tags), different owner. The seeded COLAMRUD package keeps
  the demo data flowing on `/academics` exactly as before.
- **Gone with it:** `/college-rep/*` (dashboard, submit, submissions,
  apply), the `CollegeRepShell` components, `college-rep-access.js`, the
  `college_rep` role, the rep demo chip on the login screen, the rep
  application link on `/signup`, `/admin/college-reps`, and
  `/admin/timetable-reviews`. Three roles remain: student, business,
  admin.

## Admin Platform depth: shared store, audit log, business detail pages

The Admin pages originally each kept their own local `useState`, seeded
from `mock-data.js` — meaning actions taken on one page (say, approving a
business) weren't reflected anywhere else, and refreshing lost everything.
That's been replaced with one shared store, `src/lib/admin-store.js`:

- **Businesses, Users, and the Moderation queue** are now all in one
  `localStorage`-backed context (`AdminStoreProvider`, wrapped around the
  whole app in `layout.js`), so the Dashboard, the Businesses list, and a
  business's own detail page all read the same live data.
- **Every action is logged** — approving/rejecting/suspending/reinstating
  a business, suspending/reactivating a user, dismissing or removing a
  moderation flag — into a real audit trail, not just applied silently.
- **`/admin/audit-log`** — a running history of every action taken this
  session: who, what, and to what, newest first.
- **`/admin/businesses/[id]`** — click any business (from the list or the
  Dashboard's pending-approvals preview) to see its full detail page: its
  info, the same approve/suspend actions, its live Marketplace listing
  snapshot if it has one (rating, hours, verified status — pulled from
  `marketplaceItems` by matching the business name), and its own
  action history filtered from the audit log.
- The Dashboard now also shows a **Recent Activity** section pulling
  straight from the same log.

## Trust & verification

Completes the brief's trust & verification section:

- **Verified Business badge** — a checkmark next to verified vendors on
  every marketplace card (Home preview and the full `/marketplace` page).
  The data lines up with Admin: QuickFix Phone Repairs is `verified: false`
  in `mock-data.js` and also shows as "suspended" in `/admin/businesses` —
  same vendor, consistent state, on purpose.
- **Verified Student badge** — already on `/profile`.
- **Report-listing flow** — this was the actual gap. Marketplace listings
  (business and student), and events, now have a real "Report" control
  (`src/components/report-button.js`): pick a reason, submit, get a
  confirmation. It's wired to a shared, `localStorage`-backed store
  (`src/lib/reports-context.js`) — a report filed from the Student
  Platform genuinely shows up in `/admin/reports` and bumps the "Open
  Reports" count on the admin dashboard. Same pattern as the auth session:
  real local state, no backend, full loop demonstrated end to end.
- **Admin moderation/suspension tools** — already covered by
  `/admin/moderation`, `/admin/businesses`, and `/admin/users`.

## Login / Signup / local session

The whole app requires being "logged in" — `src/lib/auth-context.js` is a
React context persisted to `localStorage`, wrapped around the whole app in
`src/app/layout.js`. `src/components/require-auth.js` gates every shell
(`AppShell`, `BusinessShell`, `AdminShell`); visiting a protected page
without a session redirects to `/login` before anything renders.

Login and signup go through the MSW mock backend (see "MSW: a real mock
backend for auth" above), so credentials are genuinely checked. Sign Out
clears the local session on all three headers (student, business, admin).
**There is no guest browsing.** Signed out, the only reachable pages are the
landing page (`/`), `/login`, `/signup`, `/forgot-password` and
`/business/apply` (an application form). Every other route — including
Marketplace, Events, Academics, Explore, Communities and Search — redirects
to `/login?next=<where you were going>` and renders nothing first, so no
app content is shown before login. The `next` value is only honoured when
it's a same-site path (`//host` style values are ignored).

Roles are enforced per area: `/admin/*` needs an `admin` account and
`/business/*` a `business` account (anyone else gets a "this area is for…"
screen). The student pages accept any signed-in account.

**Being upfront about what this isn't:** this is a client-side-only gate
with no server enforcement, so someone technical could still find a
protected page's data in the browser's dev tools. That's a real limitation
of "no backend," not something worth pretending is solved here.

## Landing page

Visiting `/` while signed out shows the public landing page
(`src/components/landing-page.js`): a hero with the FUNAAB gate photo, a
search box and popular searches, a stats strip, category tiles, Trending on
Marketplace, Upcoming Events, Explore Campus, How it works, a "Own a
business?" callout and a Join Community banner.

Every link into the app (Marketplace, Events, search, etc.) goes through the
login gate: signed out, you're sent to `/login?next=…` and returned to where
you were headed after logging in. The two listing teasers (Trending on
Marketplace, Upcoming Events) are the only app data on this page — set
`SHOW_PREVIEWS = false` at the top of `landing-page.js` to hide them.

## Business Portal (`/business/*`) (switched off for the MVP, see `features.js`)

The second product from the brief, built as its own section with its own
shell (`BusinessShell`, `business-top-header.js`, `business-sidebar-nav.js`)
— separate nav, separate identity (shows the vendor's name + verification
status instead of a student's), reachable from the Student Platform via
the "Go to Business Portal" link on `/profile`, and with a "Switch to
Student view" link back, in its own sidebar.

- **Dashboard** (`/business`) — stats (orders, revenue, active products,
  rating), recent orders, a low-stock alert pulling from real product data
- **Products** (`/business/products`) — add products (a real form, local
  state), toggle availability. No delete button, on purpose — the brief's
  onboarding rules say "mark unavailable instead of deleting"
- **Orders** (`/business/orders`) — status filter tabs, advance an order
  Pending → Confirmed → Completed, or cancel it (all local state)
- **Promotions** (`/business/promotions`) — create a promo, toggle
  active/paused
- **Reviews** (`/business/reviews`) — reply to a review inline (local state)
- **Analytics** (`/business/analytics`) — real charts via
  [recharts](https://recharts.org/): a revenue line chart, an orders bar
  chart, and a top-products list
- **Profile** (`/business/profile`) — the business's public info (phone,
  location, hours, website), editable, plus its verification status
  (approved/pending/suspended per the brief's onboarding rules)

Every interactive piece here (adding a product, advancing an order,
replying to a review) is real local React state, not decorative — it
genuinely updates the UI, it just doesn't persist anywhere yet since
there's no backend.

## Admin Platform (`/admin/*`)

The third and final product from the brief. Own shell (`AdminShell`), with
a deliberately darker header (`bg-brand-900`) and a "Restricted Access"
badge so it visually reads as a different, higher-privilege area rather
than looking like a themed variant of the other two — there's no link to
it from the student or business side, on purpose (per the brief: admin
access shouldn't be self-service).

- **Dashboard** (`/admin`) — platform stats, pending business approvals,
  open reports, both pulling from the same data the other admin pages use
- **Businesses** (`/admin/businesses`) — approve/reject pending businesses,
  suspend/reinstate approved ones, filterable by status (local state)
- **Users** (`/admin/users`) — filter by role, suspend/reactivate accounts
  (admins can't be suspended from this UI)
- **Moderation** (`/admin/moderation`) — the flagged-content queue from the
  brief's trust & verification layer; dismiss a flag or remove the content,
  either way it clears from the queue (local state)
- **Reports** (`/admin/reports`) — user-submitted reports, filterable by
  Open/Resolved, mark resolved (local state)
- **Analytics** (`/admin/analytics`) — platform-wide charts via recharts:
  a students-vs-businesses signup trend and a marketplace category
  breakdown

Same rule as the Business Portal: every action here (approve, suspend,
resolve, dismiss) is real local state that actually updates the UI — it
just doesn't persist past a refresh without a backend.

## Mobile responsiveness notes

A real bug was fixed here, not just a cosmetic tweak:

- **Search was completely inaccessible below the `md` breakpoint** — it was
  `hidden md:block` with nothing replacing it on mobile. It now drops to
  its own full-width row beneath the header on small screens instead of
  disappearing.

Dropdown menus (notifications, profile) are also capped to
`min(width, 100vw - 2rem)` so they can't overflow the screen edge on
narrow phones.

## About the photos

The Home page hero banner uses a real photo of the FUNAAB main gate
(`public/images/funaab-gate.jpg`), zoomed and cropped toward the arch/seal
(`src/components/home/hero-banner.js`), with a green-tinted scrim over it
so the white greeting text and search bar stay readable against the sky.

Everywhere else — event cards, vendor cards, place cards, trending
thumbnails — there's still no real photography or image storage, so those
slots use `ImagePlaceholder` (`src/components/image-placeholder.js`): a
soft gradient with a relevant icon, in one of four tones (green/amber/
violet/rose) cycled across each grid. As more real photos come in, drop
them in `public/images/` and swap the matching placeholder for a real
`<Image>`, the same way the hero banner was done.

## Why mock data, and how to swap it out later

Every piece of dynamic content — classes, deadlines, events, announcements,
marketplace listings, trending items, places — comes from one file:
`src/lib/mock-data.js`. Each export's shape is written to look like what a
real database query would return, so hooking up a real backend later
should mean replacing an import with a fetch/query call per section, not
restructuring the components.

## Design choices

- **Color:** a deep agricultural green (`#1F5D3C`) as primary, a warm
  harvest-gold accent (`#C98A3A`) used sparingly, plus three pastel tones
  (amber, violet, rose) cycling through icon tiles and placeholder photos
  so grids don't feel monochrome. Card surfaces with soft borders, not
  shadows.
- **Type:** [Sora](https://fonts.google.com/specimen/Sora) for headings,
  system sans-serif for body — loaded via a `<link>` tag in
  `src/app/layout.js` rather than `next/font`, so the page still renders
  correctly if that request is ever blocked.

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Always use `localhost`,
not a network IP — Next.js's dev-mode hot-reload relies on a WebSocket that
only connects reliably over `localhost`; over another address the page can
render but stay non-interactive.

## Project structure

```
src/
  app/academics/materials/page.js
  app/academics/page.js
  app/admin/analytics/page.js
  app/admin/audit-log/page.js
  app/admin/businesses/[id]/page.js
  app/admin/businesses/page.js
  app/admin/moderation/page.js
  app/admin/page.js
  app/admin/reports/page.js
  app/admin/timetable-updates/page.js
  app/admin/users/page.js
  app/business/analytics/page.js
  app/business/apply/page.js
  app/business/orders/page.js
  app/business/page.js
  app/business/products/page.js
  app/business/profile/page.js
  app/business/promotions/page.js
  app/business/reviews/page.js
  app/communities/page.js
  app/events/page.js
  app/explore/page.js
  app/forgot-password/page.js
  app/globals.css
  app/layout.js
  app/login/page.js
  app/marketplace/page.js
  app/page.js
  app/profile/page.js
  app/search/page.js
  app/signup/page.js
  app/tickets/page.js
  components/admin/admin-mobile-nav.js
  components/admin/admin-shell.js
  components/admin/admin-sidebar-nav.js
  components/admin/admin-top-header.js
  components/app-shell.js
  components/auth/ui.js
  components/brand-mark.js
  components/business/business-mobile-nav.js
  components/business/business-shell.js
  components/business/business-sidebar-nav.js
  components/business/business-top-header.js
  components/canonical-host-redirect.js
  components/coming-soon-page.js
  components/coming-soon.js
  components/expandable-menu-button.js
  components/filter-chip.js
  components/home/announcements-feed.js
  components/home/explore-places-grid.js
  components/home/greeting-header.js
  components/home/hero-banner.js
  components/home/home-dashboard.js
  components/home/marketplace-preview.js
  components/home/popular-events-carousel.js
  components/home/quick-actions-grid.js
  components/home/section-header.js
  components/home/trending-sidebar.js
  components/home/weather-widget.js
  components/home/your-day-panel.js
  components/image-placeholder.js
  components/landing-page.js
  components/mobile-nav.js
  components/mock-backend-bootstrap.js
  components/page-header.js
  components/photo.js
  components/report-button.js
  components/require-auth.js
  components/sidebar-nav.js
  components/timetable-update-form.js
  components/top-header.js
  components/update-details.js
  lib/admin-store.js
  lib/auth-context.js
  lib/features.js
  lib/mock-data.js
  lib/place-style.js
  lib/plural.js
  lib/reports-context.js
  lib/search.js
  lib/tickets-context.js
  lib/use-admin-badges.js
  lib/use-my-academics.js
  mocks/accounts.js
  mocks/browser.js
  mocks/handlers.js
```

## What's next

Once the visual design is signed off, the natural next steps are: real
photography/storage, then a real data layer and wiring each section above
to live data one at a time.
