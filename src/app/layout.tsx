import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import SyncProvider from "@/components/SyncProvider";
import LanguageProvider from "@/components/LanguageProvider";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "CarpCare BD — মাছ চাষিদের স্মার্ট সহকারী",
  description:
    "CarpCare BD — বাংলাদেশের কার্প মাছ চাষিদের জন্য সম্পূর্ণ ফার্ম, পুকুর, রোগ ব্যবস্থাপনা ও AI-চালিত স্ক্যানার।",
  manifest: "/manifest.json",
  applicationName: "CarpCare BD",
  appleWebApp: { capable: true, title: "CarpCare BD", statusBarStyle: "default" },
  icons: { icon: "/icon.svg" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#2e8b57",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[var(--bg)] text-[var(--ink)] min-h-screen">
        <LanguageProvider>
          {children}
          <SyncProvider />
        </LanguageProvider>
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
