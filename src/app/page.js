import { HomeClient } from "@/components/home/home-client";
import { fetchPublicJson } from "@/lib/public-server";

export const revalidate = 180;

export const metadata = {
  alternates: {
    canonical: "/",
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://explorefunaab.vercel.app/#website",
      name: "Explore FUNAAB",
      alternateName: ["ExploreFunaab", "Explore FUNAAB App"],
      url: "https://explorefunaab.vercel.app/",
      description:
        "Student campus super-app for Federal University of Agriculture, Abeokuta (FUNAAB) featuring department timetables, lecture hall navigation, campus marketplace, events, and AI assistant.",
      potentialAction: {
        "@type": "SearchAction",
        target: "https://explorefunaab.vercel.app/search?q={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": "https://explorefunaab.vercel.app/#organization",
      name: "Explore FUNAAB",
      url: "https://explorefunaab.vercel.app/",
      logo: "https://explorefunaab.vercel.app/icons/icon-512.png",
      areaServed: {
        "@type": "Place",
        name: "Federal University of Agriculture, Abeokuta (FUNAAB), Alabata, Ogun State, Nigeria",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: "Explore FUNAAB",
      operatingSystem: "Android, iOS, Web",
      applicationCategory: "EducationalApplication",
      url: "https://explorefunaab.vercel.app/",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "NGN",
      },
    },
  ],
};

export default async function HomePage() {
  const [initialBusinesses, initialEvents] = await Promise.all([
    fetchPublicJson("/marketplace/businesses/?page_size=10", { revalidate: 180 }),
    fetchPublicJson("/events/?page_size=8", { revalidate: 180 }),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <HomeClient
        initialBusinesses={Array.isArray(initialBusinesses) ? initialBusinesses : null}
        initialEvents={Array.isArray(initialEvents) ? initialEvents : null}
      />
    </>
  );
}
