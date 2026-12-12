"use client";

import { TopHeader } from "@/components/top-header";
import { SidebarNav } from "@/components/sidebar-nav";
import { MobileNav } from "@/components/mobile-nav";
import { RequireAuth } from "@/components/require-auth";

export function AppShell({ children }) {
  return (
    <RequireAuth roles={["student", "course_rep", "college_president", "admin"]} portalName="Students" homeHref="/business">
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <TopHeader />
        <div className="flex flex-1">
          <SidebarNav />
          <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
        </div>
        <MobileNav />
      </div>
    </RequireAuth>
  );
}
