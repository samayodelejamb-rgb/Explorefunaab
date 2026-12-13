"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { LandingPage } from "@/components/landing-page";
import { BrandMark } from "@/components/brand-mark";
import { ROLE_HOME } from "@/lib/role-routing";

const HomeDashboard = dynamic(
  () => import("@/components/home/home-dashboard").then((mod) => mod.HomeDashboard),
  { ssr: false }
);

export function HomeClient({ initialBusinesses = null, initialEvents = null }) {
  const { session } = useAuth();
  const router = useRouter();

  const portalHome = session?.role && session.role !== "student" ? ROLE_HOME[session.role] : null;

  useEffect(() => {
    if (portalHome) {
      router.replace(portalHome);
    }
  }, [portalHome, router]);

  if (portalHome) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-bg">
        <div className="h-10 w-10 animate-pulse">
          <BrandMark size="md" />
        </div>
      </div>
    );
  }

  // Render public LandingPage on initial static/SSR pass (session === undefined) so
  // search crawlers and new visitors receive full HTML immediately without a blank spinner.
  if (session === undefined || session === null) {
    return <LandingPage initialBusinesses={initialBusinesses} initialEvents={initialEvents} />;
  }

  return <HomeDashboard initialBusinesses={initialBusinesses} initialEvents={initialEvents} />;
}
