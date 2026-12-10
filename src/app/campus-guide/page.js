import Link from "next/link";
import { Compass, MapPin, Navigation } from "lucide-react";
import { InfoPageShell } from "@/components/info-page-shell";
import { fetchPublicJson } from "@/lib/public-server";

export const revalidate = 3600;

export const metadata = {
  title: "FUNAAB Campus Guide & Lecture Halls Directory",
  description:
    "Explore FUNAAB lecture halls, auditoriums, ICT/CBT centres, colleges, and main landmarks around Alabata Campus, Abeokuta with Google Maps directions.",
  alternates: {
    canonical: "/campus-guide",
  },
};

const FALLBACK_PLACES = [
  { name: "Julius Okojie Auditorium (JAO 1, JAO 2 & JAO 3)", category: "Auditorium", note: "Major central lecture auditoriums for large 100L/200L general courses." },
  { name: "Mahmood Lecture Theatre (1500 Cap)", category: "Lecture Hall", note: "Large lecture theatre serving COLPHYS, COLBIOS, and general sciences." },
  { name: "New Lecture Theatre (NLT)", category: "Lecture Hall", note: "Central academic lecture theatre near the core campus academic spine." },
  { name: "ICT / CBT Centre", category: "CBT & Computing", note: "Main computer-based testing centre for university-wide CBT exams and registrations." },
  { name: "Nimbe Adedipe University Library", category: "Library", note: "Main campus study library and research complex." },
  { name: "COLENG & Obasanjo Engineering Complex (ELT / ENG-AUD)", category: "Engineering", note: "College of Engineering lecture theatres and studios." },
  { name: "COLAMRUD Wing (RC 102, RC 202 & RC 203)", category: "Lecture Hall", note: "College of Agricultural Management & Rural Development lecture rooms." },
  { name: "FUNAAB Main Gate (Camp Gate)", category: "Landmark", note: "Primary campus entrance along Alabata Road, Abeokuta." },
];

export default async function CampusGuidePage() {
  const apiPlaces = await fetchPublicJson("/places/?page_size=50", { revalidate: 3600 });
  const places = Array.isArray(apiPlaces) && apiPlaces.length > 0 ? apiPlaces : FALLBACK_PLACES;

  return (
    <InfoPageShell
      eyebrow="FUNAAB campus directory"
      title="FUNAAB Lecture Halls & Campus Locations Guide"
      subtitle="Locate lecture theatres, auditoriums, CBT centres, college complexes, and campus spots around Federal University of Agriculture, Abeokuta (FUNAAB)."
    >
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-sm text-ink-soft">
          Want step-by-step campus directions from FUNAAB AI or quick map pins by category?
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            <Compass className="h-3.5 w-3.5" />
            Open Explore Campus
          </Link>
          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            Ask FUNAAB AI
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {places.map((p, idx) => {
          const query = encodeURIComponent(`${p.name}, FUNAAB, Abeokuta`);
          const mapsHref =
            p.latitude && p.longitude
              ? `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`
              : `https://www.google.com/maps/search/?api=1&query=${query}`;
          return (
            <article key={p.id || idx} className="card flex flex-col justify-between gap-3 p-5">
              <div>
                <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                  {p.category || "Campus Location"}
                </span>
                <h2 className="font-display mt-2 text-base font-semibold text-ink">{p.name}</h2>
                {p.note && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{p.note}</p>}
              </div>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline"
              >
                <Navigation className="h-3.5 w-3.5" />
                Open in Google Maps
                <MapPin className="h-3 w-3 opacity-70" />
              </a>
            </article>
          );
        })}
      </div>
    </InfoPageShell>
  );
}
