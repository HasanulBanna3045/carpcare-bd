"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import LunarPhaseCard from "@/components/LunarPhaseCard";
import { CloudSun, CloudRain, Sun, Droplets, Wind, Thermometer } from "lucide-react";

export default function WeatherPage() {
  const [me, setMe] = useState<any>(null);
  const [weather, setWeather] = useState<any>(null);
  const [district, setDistrict] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setMe(d);
        setDistrict(d.profile?.district || "ঢাকা");
      });
  }, []);

  useEffect(() => {
    if (!district) return;
    setLoading(true);
    fetch(`/api/weather?district=${encodeURIComponent(district)}`)
      .then((r) => r.json())
      .then((d) => {
        setWeather(d);
        setLoading(false);
      });
  }, [district]);

  return (
    <AppShell profileName={me?.profile?.name}>
      <div className="mb-5">
        <h1 className="text-leaf-deep flex items-center gap-2">
          <CloudSun size={32} /> আবহাওয়া
        </h1>
        <p className="text-muted mt-1 text-[17px]">
          আপনার এলাকার আবহাওয়া
        </p>
      </div>

      <div className="card p-5 bg-gradient-to-r from-sky to-aqua mb-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div className="chip mb-2">
              <CloudSun size={14} /> আজকের আবহাওয়া
            </div>
            {loading ? (
              <div className="h-10 w-32 shimmer" />
            ) : (
              <>
                <div className="text-[44px] font-bold text-ink leading-none">
                  {weather?.today?.icon} {weather?.today?.temp}°C
                </div>
                <div className="text-[18px] text-sky-deep font-semibold mt-1">
                  {weather?.today?.condition}
                </div>
              </>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-sky-deep">
            <Stat icon={Thermometer} label="সর্বোচ্চ" value={`${weather?.today?.tempMax ?? "--"}°`} />
            <Stat icon={Thermometer} label="সর্বনিম্ন" value={`${weather?.today?.tempMin ?? "--"}°`} />
            <Stat icon={Droplets} label="বৃষ্টি" value={`${weather?.today?.rain ?? 0} mm`} />
            <Stat icon={Wind} label="বাতাস" value={`${weather?.today?.windspeed ?? "--"} km/h`} />
          </div>
        </div>
        {weather?.today?.rainProb > 40 && (
          <div className="mt-4 rounded-xl bg-white/70 p-3 text-[16px] font-semibold text-warn flex items-center gap-2">
            <CloudRain size={18} /> বৃষ্টির সম্ভাবনা বেশি ({weather?.today?.rainProb}%)
          </div>
        )}
      </div>

      {/* Lunar Phase & Tide Monitoring Card */}
      <LunarPhaseCard className="mb-5" />

      <div className="card p-5">
        <h3 className="text-[22px] font-bold mb-3">আগামীকাল</h3>
        {loading ? (
          <div className="h-20 shimmer" />
        ) : (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-[32px] font-bold">
                {weather?.tomorrow?.icon}
              </div>
              <div className="text-[18px] font-semibold">
                {weather?.tomorrow?.condition}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-[16px]">
              <div>
                <div className="text-muted">সর্বোচ্চ</div>
                <div className="font-bold text-[20px]">{weather?.tomorrow?.tempMax}°</div>
              </div>
              <div>
                <div className="text-muted">সর্বনিম্ন</div>
                <div className="font-bold text-[20px]">{weather?.tomorrow?.tempMin}°</div>
              </div>
              <div>
                <div className="text-muted">বৃষ্টি সম্ভাবনা</div>
                <div className="font-bold text-[20px] text-warn">
                  {weather?.tomorrow?.rainProb}%
                </div>
              </div>
              <div>
                <div className="text-muted">বৃষ্টি</div>
                <div className="font-bold text-[20px]">
                  {weather?.tomorrow?.rain} mm
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 card p-5">
        <label className="label">অবস্থান (জেলা)</label>
        <select
          className="input max-w-sm"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
        >
          {[
            "সাতক্ষীরা",
            "খুলনা",
            "বাগেরহাট",
            "যশোর",
            "নড়াইল",
            "পটুয়াখালী",
            "বরগুনা",
            "পিরোজপুর",
            "বরিশাল",
            "ভোলা",
            "ঢাকা",
            "ময়মনসিংহ",
            "রাজশাহী",
            "চট্টগ্রাম",
            "কুমিল্লা",
            "সিলেট",
          ].map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <p className="text-[15px] text-muted mt-2">
          ইন্টারনেট না থাকলে শেষ পাওয়া তথ্য দেখানো হবে।
        </p>
      </div>
    </AppShell>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-white/60 px-3 py-2">
      <div className="text-[14px] flex items-center gap-1">
        <Icon size={14} /> {label}
      </div>
      <div className="font-bold text-[18px]">{value}</div>
    </div>
  );
}
