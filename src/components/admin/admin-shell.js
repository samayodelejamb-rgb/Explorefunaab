import { AdminTopHeader } from "@/components/admin/admin-top-header";
import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { RequireAuth } from "@/components/require-auth";
import { currentAdmin } from "@/lib/mock-data";

export function AdminShell({ children }) {
  return (
    <RequireAuth roles={["admin"]} portalName="Platform Admins" homeHref="/">
      <div className="flex min-h-screen w-full flex-col bg-bg">
        <AdminTopHeader admin={currentAdmin} />
        <div className="flex flex-1">
          <AdminSidebarNav />
          <main className="min-w-0 flex-1 pb-20 lg:pb-0">{children}</main>
        </div>
        <AdminMobileNav />
      </div>
    </RequireAuth>
  );
}
