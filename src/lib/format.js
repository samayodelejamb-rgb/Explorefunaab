/**
 * Extract up to two uppercase initials from a display name for avatar badges.
 */
export function getInitials(name, fallback = "?") {
  const cleaned = String(name || "")
    .replace(/[^A-Za-z ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return cleaned || fallback;
}
