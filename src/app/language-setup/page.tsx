"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Languages, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";

export default function LanguageSetup() {
  const router = useRouter();
  const [lang, setLang] = useState<"bn" | "en">("bn");
  const [saving, setSaving] = useState(false);

  function save() {
    setSaving(true);
    try {
      localStorage.setItem("preferred_lang", lang);
    } catch {
      /* storage optional */
    }
    router.push("/profile-setup");
  }

  const options = [
    { id: "bn" as const, title: "বাংলা", sub: "Bangla · প্রস্তাবিত" },
    { id: "en" as const, title: "English", sub: "ইংরেজি" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-[linear-gradient(180deg,#eaf7ef_0%,#f6f9f7_50%,#e6f3f2_100%)]">
      <div className="w-full max-w-md text-center fade-up">
        <div className="w-20 h-20 mx-auto rounded-[24px] bg-leaf text-white flex items-center justify-center mb-5 shadow-lg">
          <Languages size={40} />
        </div>
        <h1 className="text-leaf-deep">ভাষা নির্বাচন</h1>
        <p className="text-muted mt-2 text-[17px] mb-7">
          আপনার পছন্দের ভাষা বেছে নিন
        </p>

        <div className="space-y-3" role="radiogroup" aria-label="ভাষা">
          {options.map((o) => {
            const active = lang === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setLang(o.id)}
                className={`w-full text-left p-5 rounded-[var(--r-lg)] border-2 flex items-center justify-between transition ${
                  active
                    ? "border-[var(--leaf)] bg-mint"
                    : "border-[var(--border)] bg-white hover:border-[var(--border-strong)]"
                }`}
              >
                <div>
                  <div className="text-[22px] font-bold text-ink">{o.title}</div>
                  <div className="text-[16px] text-muted">{o.sub}</div>
                </div>
                {active && <CheckCircle2 className="text-leaf shrink-0" size={30} />}
              </button>
            );
          })}
        </div>

        <button
          onClick={save}
          disabled={saving}
          className="btn btn-primary btn-block btn-lg mt-7"
        >
          {saving ? (
            <>
              <Loader2 className="spin" size={21} /> এগোচ্ছে...
            </>
          ) : (
            <>
              এগিয়ে যান <ArrowRight size={21} />
            </>
          )}
        </button>

        <p className="text-[15px] text-muted mt-4">
          পরে সেটিংস থেকে ভাষা বদলাতে পারবেন
        </p>
      </div>
    </div>
  );
}
