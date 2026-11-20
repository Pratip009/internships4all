import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

const url = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Internships4all — Internships for every student, everywhere", template: "%s · Internships4all" },
  description: "Find paid, remote and on-site internships from verified companies. Apply in minutes and track every application.",
  openGraph: { type: "website", siteName: "Internships4all" },
  twitter: { card: "summary_large_image" },
  applicationName: "Internships4all",
};

export const viewport: Viewport = { themeColor: "#16213E", width: "device-width", initialScale: 1 };

// Every page reads live data from MongoDB.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-field focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
        <Toaster position="bottom-right" toastOptions={{ classNames: { toast: "!rounded-panel !border-line !font-sans" } }} />
      </body>
    </html>
  );
}
