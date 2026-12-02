import "@fontsource-variable/sora";
import "@fontsource-variable/inter";
import "@fontsource-variable/caveat";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ReportsProvider } from "@/lib/reports-context";
import { AdminStoreProvider } from "@/lib/admin-store";
import { TicketsProvider } from "@/lib/tickets-context";

export const metadata = {
  title: "Explore FUNAAB",
  description:
    "University super-app for Federal University of Agriculture, Abeokuta (FUNAAB).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col overflow-x-hidden bg-bg text-ink">
        <AuthProvider>
          <ReportsProvider>
            <AdminStoreProvider>
              <TicketsProvider>{children}</TicketsProvider>
            </AdminStoreProvider>
          </ReportsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
