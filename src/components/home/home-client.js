"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { LandingPage } from "@/components/landing-page";
import { HomeDashboard } from "@/components/home/home-dashboard";
import { BrandMark } from "@/components/brand-mark";

export function HomeClient() {
  const { session } = useAuth();
  const router = useRouter();

  const isBusiness = session?.role === "business";

  useEffect(() => {
    if (isBusiness) {
      router.replace("/business");
    }
  }, [isBusiness, router]);

  if (isBusiness) {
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
    return <LandingPage />;
  }

  return <HomeDashboard />;
}
