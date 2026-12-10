import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ReportsProvider } from "@/lib/reports-context";
import { AdminStoreProvider } from "@/lib/admin-store";
import { TicketsProvider } from "@/lib/tickets-context";
import { PwaRegister } from "@/components/pwa-register";

const sora = localFont({
  src: "../../node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-sora",
});

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
});

function resolveApiOrigin() {
  try {
    const raw = process.env.NEXT_PUBLIC_API_URL || "";
    if (!raw.startsWith("https://")) return null;
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

const API_ORIGIN = resolveApiOrigin();

export const metadata = {
  title: "Explore FUNAAB",
  description:
    "University super-app for Federal University of Agriculture, Abeokuta (FUNAAB).",
};

const THEME_INIT_SCRIPT = `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){var ms=document.querySelectorAll('meta[name="color-scheme"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",s);}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`h-full antialiased ${sora.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#1F5D3C" />
        {API_ORIGIN && (
          <>
            <link rel="dns-prefetch" href={API_ORIGIN} />
            <link rel="preconnect" href={API_ORIGIN} crossOrigin="anonymous" />
          </>
        )}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col overflow-x-hidden bg-bg text-ink">
        <AuthProvider>
          <ReportsProvider>
            <AdminStoreProvider>
              <TicketsProvider>{children}</TicketsProvider>
            </AdminStoreProvider>
          </ReportsProvider>
        </AuthProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
