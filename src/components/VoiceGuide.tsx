"use client";

import { useState, useEffect } from "react";
import { Volume2, VolumeX, Loader2 } from "lucide-react";
import { useLang } from "./LanguageProvider";

export default function VoiceGuide({
  text,
  label,
  lang,
  size = "sm",
}: {
  /** Bangla text. If `textEn` is given it is used when English is selected. */
  text: string;
  label?: string;
  lang?: string;
  size?: "sm" | "md" | "lg";
  textEn?: string;
}) {
  const { t, lang: uiLang } = useLang();
  // Speak and label in whichever language the farmer is using.
  const speechLang = lang ?? (uiLang === "en" ? "en-US" : "bn-BD");
  const buttonLabel = label ?? t("listen");
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) setSupported(false);
  }, []);

  function stop() {
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }

  function speak() {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      stop();
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLang;
    u.rate = 0.9;
    u.pitch = 1;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  }

  if (!supported) return null;

  const sizes: Record<string, string> = {
    sm: "px-3 py-2 text-[15px] gap-2",
    md: "px-4 py-2 text-[16px] gap-2",
    lg: "px-5 py-3 text-[18px] gap-3",
  };

  return (
    <button
      type="button"
      onClick={speak}
      className={`inline-flex items-center rounded-xl font-semibold bg-aqua text-aqua-deep hover:bg-[#c2e7e3] transition ${sizes[size]}`}
    >
      {speaking ? (
        <>
          <Loader2 className="spin" size={size === "lg" ? 22 : 18} />
          <span>চলছে...</span>
        </>
      ) : (
        <>
          <Volume2 size={size === "lg" ? 22 : 18} />
          <span>{buttonLabel}</span>
        </>
      )}
    </button>
  );
}
