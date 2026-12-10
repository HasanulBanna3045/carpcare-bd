"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FishPondFeedingAnimation from "@/components/FishPondFeedingAnimation";
import { ArrowRight } from "lucide-react";

export default function SplashClient({ hasSession }: { hasSession: boolean }) {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // 3.8s allows farmer to enjoy watching the fish feeding animation
    const iv = setInterval(() => {
      setProgress((p) => Math.min(100, p + 5));
    }, 180);

    const fade = setTimeout(() => setFading(true), 3400);
    const t = setTimeout(() => {
      router.replace(hasSession ? "/dashboard" : "/login");
    }, 3800);

    return () => {
      clearInterval(iv);
      clearTimeout(fade);
      clearTimeout(t);
    };
  }, [hasSession, router]);

  function proceed() {
    setFading(true);
    setTimeout(() => {
      router.replace(hasSession ? "/dashboard" : "/login");
    }, 150);
  }

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden flex flex-col items-center justify-between pt-10 sm:pt-14 pb-5 px-4 transition-opacity duration-500 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
      style={{
        background:
          "linear-gradient(180deg, #ffffff 0%, #f4fbf6 35%, #e1f4e7 70%, #cae9d3 100%)",
      }}
    >
      {/* Background radial ambient water refractions */}
      <div
        aria-hidden
        className="absolute -top-36 -right-36 w-[520px] h-[520px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(46,139,87,0.08), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="absolute bottom-[-100px] -left-28 w-[480px] h-[480px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(31,122,118,0.09), transparent 70%)",
        }}
      />

      {/* ---------- 1. Top Bengali Title Header ---------- */}
      <div className="relative text-center w-full max-w-md pt-2">
        <h1
          className="text-[#1b6b42] font-bold leading-[1.28] tracking-tight"
          style={{ fontSize: "clamp(28px, 7.5vw, 40px)" }}
        >
          মাছ চাষিদের
          <br />
          স্মার্ট সহকারী
        </h1>
      </div>

      {/* ---------- 2. Animated Fish Pond Feeding Centerpiece ---------- */}
      <div className="relative my-auto py-2 w-full max-w-[400px] flex flex-col items-center">
        {/* Animated pond scene: fish eating feed, swimming and showing feeding excitement */}
        <FishPondFeedingAnimation />
      </div>

      {/* ---------- 3. Bottom Branding, Progress & Version ---------- */}
      <div className="relative text-center w-full max-w-sm px-2 mt-auto">
        <div
          className="font-bold tracking-tight text-[#1b6b42]"
          style={{ fontSize: "clamp(34px, 9vw, 48px)", lineHeight: 1.08 }}
        >
          CarpCare BD
        </div>

        <div className="mx-auto mt-2 h-0.5 w-[65%] max-w-[220px] bg-[#1b6b42]/25 rounded-full" />

        <div className="mt-2 text-[18px] sm:text-[19px] font-medium tracking-[0.03em] text-[#1b6b42]/90">
          মাছ চাষিদের স্মার্ট সহকারী
        </div>

        {/* Loading Progress Bar & Skip */}
        <div className="flex items-center justify-center gap-3 mt-4">
          <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#1b6b42]/12">
            <div
              className="h-full rounded-full bg-[#2e8b57] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <button
            onClick={proceed}
            className="text-[13.5px] font-semibold text-leaf-deep hover:underline inline-flex items-center gap-1 opacity-80 hover:opacity-100"
          >
            <span>এগিয়ে যান</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Footer version */}
        <div className="mt-4 text-[14.5px] font-medium text-[#1b6b42]/60 tracking-wider">
          v2.0.0
        </div>
      </div>
    </div>
  );
}
