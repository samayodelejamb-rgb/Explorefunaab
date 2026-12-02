import { Photo } from "@/components/photo";

// Kept for the places that only ever want the designed fallback (no photo slot).
// New code should use <Photo src=... /> so real pictures appear automatically.
export function ImagePlaceholder({ icon, tone = "brand", className = "" }) {
  const compact = /\b(h|w)-(?:\d|1[0-4])\b/.test(className);
  return <Photo icon={icon} tone={tone} compact={compact} className={className} />;
}
