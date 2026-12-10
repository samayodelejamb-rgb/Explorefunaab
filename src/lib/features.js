// Feature switches for the MVP. Turning a feature off HIDES it (nav links,
// buttons, pages show a "coming soon" screen) but keeps all of its code, so
// switching it back on later needs no rebuild. Decided from the October 2026
// student survey (27 responses): students asked for timetables & materials
// first, then campus navigation; ticketing ranked last, and the vendor side,
// communities and analytics weren't asked about or needed yet.

export const FEATURES = {
  // Event ticketing ("Get Ticket", My Tickets). Needs payments; only 26% of
  // surveyed students wanted it. Events stay as plain listings.
  ticketing: false,
  // Groups & discussions. Untested by the survey and needs moderation.
  communities: false,
  // The vendor dashboard (/business/*): store profile, storefront hours,
  // and product catalog backed by DRF + Neon Object Storage.
  businessPortal: true,
  // Admin analytics + audit log pages. Not needed until there's real data.
  adminAnalytics: false,
  // College President portal: student leaders apply, an admin approves them,
  // then they directly publish timetable updates and course materials for
  // their own college.
  collegePresidents: true,
  // FUNAAB AI campus & study assistant (/assistant).
  assistant: true,
  // Star ratings / review counts. Placeholder numbers until a real review
  // system exists.
  ratings: false,
};

// Which flag guards which route, so navigation can hide dead links in one place.
const ROUTE_FLAGS = {
  "/assistant": "assistant",
  "/tickets": "ticketing",
  "/communities": "communities",
  "/admin/analytics": "adminAnalytics",
  "/admin/audit-log": "adminAnalytics",
  "/admin/college-presidents": "collegePresidents",
  "/college-president": "collegePresidents",
};

export function routeEnabled(href) {
  const flag = ROUTE_FLAGS[href];
  return !flag || FEATURES[flag];
}
