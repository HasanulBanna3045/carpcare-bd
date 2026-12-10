"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import VoiceGuide from "@/components/VoiceGuide";
import { VOICE_TEXTS } from "@/lib/i18n";
import { Volume2 } from "lucide-react";

const SECTIONS = [
  { key: "dashboard", title: "ড্যাশবোর্ড" },
  { key: "farm", title: "আমার খামার" },
  { key: "disease", title: "রোগ ব্যবস্থাপনা" },
  { key: "water", title: "পানির গুণমান" },
  { key: "scanner", title: "AI মাছ স্ক্যানার" },
];

export default function VoiceGuidancePage() {
  const [me, setMe] = useState<any>(null);
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then(setMe);
  }, []);

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <Volume2 size={32} /> ভয়েস গাইড
        </h1>
        <p className="text-muted mt-1 text-[17px]">
          প্রতিটি সেকশনের সহজ বাংলা ব্যাখ্যা শুনুন
        </p>
      </div>

      <div className="card p-5 bg-gradient-to-r from-aqua to-sky mb-5">
        <p className="text-[18px] text-aqua-deep leading-snug">
          🔊 এই বাটন চাপলে আপনার ফোন ভয়েস-এর মাধ্যমে ওই অংশটি বুঝিয়ে দেবে।
          ফোনের স্পিকার চালু রাখুন।
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((s) => (
          <div key={s.key} className="card p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[20px] font-bold text-ink">{s.title}</div>
              <div className="text-[16px] text-muted mt-1 max-w-xl">
                {VOICE_TEXTS[s.key as keyof typeof VOICE_TEXTS].bn.slice(0, 80)}...
              </div>
            </div>
            <VoiceGuide
              text={VOICE_TEXTS[s.key as keyof typeof VOICE_TEXTS].bn}
              label="শুনুন"
              size="md"
            />
          </div>
        ))}
      </div>
    </AppShell>
  );
}
