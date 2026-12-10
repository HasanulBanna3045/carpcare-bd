"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiGet } from "@/lib/offline-api";
import Link from "next/link";
import { AlertTriangle, PhoneCall, Droplets, Wind, Trash2, Shield, Activity } from "lucide-react";

export default function EmergencyPage() {
  const [me, setMe] = useState<any>(null);
  useEffect(() => {
    apiGet<any>("/api/auth/me").then((r) => r.data && setMe(r.data));
  }, []);

  const steps = [
    {
      icon: Droplets,
      title: "দ্রুত পানি পরিবর্তন করুন",
      desc: "কমপক্ষে ২০-৩০% পানি পরিবর্তন করুন। বিশেষ করে উপরের দূষিত পানি সরান।",
    },
    {
      icon: Wind,
      iconBg: "bg-sky",
      title: "এরেটর চালান",
      desc: "যতক্ষণ না মাছ স্বাভাবিক হয় ততক্ষণ এরেটর/ফোয়ারা চালিয়ে অক্সিজেন বাড়ান।",
    },
    {
      icon: Trash2,
      title: "মৃত মাছ সরান",
      desc: "মৃত মাছ জাল দিয়ে সরিয়ে পুঁতে ফেলুন বা মাটির নিচে চাপা দিন — পানিতে ফেলবেন না।",
    },
    {
      icon: Shield,
      title: "চুন প্রয়োগ",
      desc: "প্রতি শতকে ১ কেজি চুন পানিতে মিশিয়ে ছিটিয়ে দিন (হালকা গরম পানিতে মিশিয়ে)।",
    },
    {
      icon: Activity,
      title: "খাবার বন্ধ রাখুন",
      desc: "মাছ না খেলে খাবার দেবেন না — এতে পানি আরও দূষিত হয়।",
    },
    {
      icon: PhoneCall,
      title: "দ্রুত মৎস্য কর্মকর্তাকে কল করুন",
      desc: "হেল্পলাইনে কল করুন (16186) বা স্থানীয় মৎস্য অফিসে যোগাযোগ করুন।",
    },
  ];

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="emergency-banner mb-6">
        <div className="flex items-start gap-3">
          <AlertTriangle size={32} className="shrink-0 mt-1" />
          <div>
            <div className="text-[26px] font-extrabold">জরুরি সহায়তা</div>
            <div className="text-[18px] opacity-95 mt-1">
              মাছ মারা যাচ্ছে? আতঙ্কিত না হয়ে ধাপে ধাপে পদক্ষেপ নিন।
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-[22px] font-bold mb-4">তাৎক্ষণিক করণীয়:</h2>
      <div className="space-y-3 mb-6">
        {steps.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="card p-5 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-danger-soft text-danger flex items-center justify-center shrink-0">
                <Icon size={24} />
              </div>
              <div>
                <div className="text-[20px] font-bold">
                  {i + 1}. {s.title}
                </div>
                <p className="text-[17px] text-ink-soft mt-1 leading-snug">
                  {s.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Link href="/helpline" className="btn btn-primary btn-block btn-lg">
          <PhoneCall size={22} /> হেল্পলাইনে কল করুন
        </Link>
        <Link href="/scanner" className="btn btn-secondary btn-block btn-lg">
          🐟 AI স্ক্যানার ব্যবহার করুন
        </Link>
      </div>
    </AppShell>
  );
}
