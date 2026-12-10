"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import CalendarModal from "@/components/CalendarModal";
import { apiGet } from "@/lib/offline-api";
import { useLang } from "@/components/LanguageProvider";

export default function CalendarPage() {
  const { pick } = useLang();
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
  }, []);

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <span className="w-11 h-11 rounded-xl bg-leaf-soft text-leaf-deep flex items-center justify-center shrink-0">
            📅
          </span>
          {pick("বাংলা পঞ্জিকা ও চন্দ্র তিথি", "Bangla Calendar & Lunar Phase")}
        </h1>
        <p className="text-muted mt-1 text-[17px]">
          {pick(
            "মাছ চাষের দিন অনুযায়ী পূর্ণিমা ও অমাবস্যার করণীয় দেখুন",
            "See Purnima and Amavasya guidance for your fish farming schedule"
          )}
        </p>
      </div>

      <CalendarModal />
    </AppShell>
  );
}
