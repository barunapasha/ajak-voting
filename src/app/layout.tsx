import type { Metadata } from "next";
import { Schibsted_Grotesk, Bricolage_Grotesque } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { RouteGate } from "@/components/route-gate";
import "./globals.css";

// body: Schibsted Grotesk (editorial grotesk, fits the zine) - display: Bricolage Grotesque
const body = Schibsted_Grotesk({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "800"] });

export const metadata: Metadata = {
  title: "AJAK·VOTE · Dukung kandidat favoritmu",
  description: "Voting kampus AJAK MAIN: beli paket suara atau belanja produk untuk dapat suara.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${body.variable} ${bricolage.variable} font-sans antialiased`}>
        {/* admin has its own sidebar layout, so the public nav/footer step aside there */}
        <RouteGate hidePrefix={["/admin"]}>
          <SiteNav />
        </RouteGate>
        <main className="mx-auto max-w-7xl px-4 pt-6 md:px-8">{children}</main>
        <RouteGate hideExact={["/", "/login"]} hidePrefix={["/admin"]}>
          <SiteFooter />
        </RouteGate>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
