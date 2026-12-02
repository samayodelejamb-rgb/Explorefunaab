import { Building2, Laptop, UtensilsCrossed, Sofa, Trophy, Landmark, MapPin } from "lucide-react";

// Shared look for each campus place category (Explore page + home tiles).
export const CATEGORY_ICONS = {
  "Lecture halls": Building2,
  "CBT centres": Laptop,
  Food: UtensilsCrossed,
  Hangouts: Sofa,
  Sports: Trophy,
  Services: Landmark,
};

export const CATEGORY_TONES = {
  "Lecture halls": "brand",
  "CBT centres": "violet",
  Food: "amber",
  Hangouts: "rose",
  Sports: "brand",
  Services: "amber",
};

export function placeIcon(category) {
  return CATEGORY_ICONS[category] ?? MapPin;
}
export function placeTone(category) {
  return CATEGORY_TONES[category] ?? "brand";
}
