// Neon Infrastructure-as-Code configuration for Explore FUNAAB
// Reuses existing private bucket (`explorefunaab`) and adds `funaab-public` (`public_read`).
import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  buckets: {
    explorefunaab: {}, // Private: course materials (PDFs, slides, past questions)
    "funaab-public": { access: "public_read" }, // Public: vendor, listing, event, and place photos
  },
});
