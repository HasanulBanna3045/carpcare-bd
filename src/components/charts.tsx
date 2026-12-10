"use client";

import { useMemo, useState } from "react";

/**
 * Lightweight, dependency-free SVG charts.
 *
 * Written by hand (rather than pulling in a chart library) so they stay small,
 * work offline, use the app's pastel palette and respond to touch — farmers
 * tap a point to read its value instead of relying on hover.
 */

export interface SeriesPoint {
  label: string;
  value: number | null;
}

/* ------------------------------------------------------------------ */
/* Line chart with a shaded "safe range" band                          */
/* ------------------------------------------------------------------ */
export function LineChart({
  points,
  color = "#2e8b57",
  safeMin,
  safeMax,
  unit = "",
  height = 190,
}: {
  points: SeriesPoint[];
  color?: string;
  safeMin?: number;
  safeMax?: number;
  unit?: string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);

  const valid = points.filter((p) => p.value !== null) as {
    label: string;
    value: number;
  }[];

  const geom = useMemo(() => {
    if (valid.length === 0) return null;
    const W = 320;
    const H = 100;
    const vals = valid.map((p) => p.value);
    let lo = Math.min(...vals, safeMin ?? Infinity);
    let hi = Math.max(...vals, safeMax ?? -Infinity);
    if (!Number.isFinite(lo)) lo = Math.min(...vals);
    if (!Number.isFinite(hi)) hi = Math.max(...vals);
    const pad = (hi - lo) * 0.18 || Math.max(1, Math.abs(hi) * 0.15);
    lo -= pad;
    hi += pad;
    const span = hi - lo || 1;
    const x = (i: number) =>
      valid.length === 1 ? W / 2 : (i / (valid.length - 1)) * W;
    const y = (v: number) => H - ((v - lo) / span) * H;
    return { W, H, lo, hi, span, x, y };
  }, [valid, safeMin, safeMax]);

  if (!geom) {
    return (
      <div
        className="grid place-items-center text-[16px] text-muted"
        style={{ height }}
      >
        এখনো যথেষ্ট তথ্য নেই
      </div>
    );
  }

  const { W, H, x, y } = geom;
  const line = valid.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`).join(" ");
  const area = `${line} L${x(valid.length - 1)},${H} L${x(0)},${H} Z`;

  const bandTop = safeMax !== undefined ? y(safeMax) : null;
  const bandBottom = safeMin !== undefined ? y(safeMin) : null;

  const cur = active !== null ? valid[active] : valid[valid.length - 1];
  const curIdx = active !== null ? active : valid.length - 1;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1 gap-2">
        <div className="text-[26px] font-bold text-ink leading-none">
          {cur.value}
          <span className="text-[16px] font-semibold text-muted ml-1">{unit}</span>
        </div>
        <div className="text-[15px] text-muted">{cur.label}</div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ height, width: "100%", touchAction: "pan-y" }}
        role="img"
        aria-label={`চার্ট, সর্বশেষ মান ${cur.value}${unit}`}
      >
        {/* safe range band */}
        {bandTop !== null && bandBottom !== null && (
          <rect
            x="0"
            y={Math.min(bandTop, bandBottom)}
            width={W}
            height={Math.abs(bandBottom - bandTop)}
            fill="#2e8b57"
            opacity="0.10"
          />
        )}
        <defs>
          <linearGradient id={`g-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#g-${color.replace("#", "")})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {valid.map((p, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(p.value)}
            r={i === curIdx ? 4.5 : 2.5}
            fill={i === curIdx ? color : "#fff"}
            stroke={color}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {/* generous invisible hit areas for touch */}
        {valid.map((p, i) => (
          <rect
            key={`h-${i}`}
            x={x(i) - W / (valid.length * 2 || 1)}
            y={0}
            width={W / (valid.length || 1)}
            height={H}
            fill="transparent"
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onTouchStart={() => setActive(i)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>

      {(safeMin !== undefined || safeMax !== undefined) && (
        <div className="text-[14px] text-muted mt-1">
          নিরাপদ সীমা: {safeMin}
          {safeMax !== undefined ? `–${safeMax}` : "+"} {unit}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal bars — used for the disease breakdown                    */
/* ------------------------------------------------------------------ */
export function BarList({
  items,
  colors = ["#c0392b", "#d98324", "#a8700c", "#6b4fae", "#1f7a72", "#2f6fa3"],
  emptyText = "কোনো তথ্য নেই",
}: {
  items: { name: string; count: number }[];
  colors?: string[];
  emptyText?: string;
}) {
  if (!items.length) {
    return <div className="text-[16px] text-muted py-4">{emptyText}</div>;
  }
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <div className="space-y-3">
      {items.map((it, idx) => (
        <div key={it.name}>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="text-[17px] text-ink truncate">{it.name}</span>
            <span className="text-[17px] font-bold text-ink shrink-0">{it.count}</span>
          </div>
          <div className="h-3 rounded-full bg-[#eef2ef] overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(6, (it.count / max) * 100)}%`,
                background: colors[idx % colors.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Circular gauge — overall farm health                                */
/* ------------------------------------------------------------------ */
export function Gauge({
  value,
  tone,
  size = 132,
  label = "স্কোর",
  ariaLabel,
}: {
  value: number;
  tone: "good" | "watch" | "risk";
  size?: number;
  /** Caption under the number; translated by the caller. */
  label?: string;
  ariaLabel?: string;
}) {
  const color =
    tone === "good" ? "#2e8b57" : tone === "watch" ? "#a8700c" : "#c0392b";
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" role="img"
      aria-label={ariaLabel ?? `${label} ${value}`}>
      <circle cx="64" cy="64" r={r} fill="none" stroke="#eef2ef" strokeWidth="12" />
      <circle
        cx="64"
        cy="64"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c - dash}`}
        transform="rotate(-90 64 64)"
      />
      <text
        x="64"
        y="60"
        textAnchor="middle"
        fontSize="30"
        fontWeight="700"
        fill="#16281d"
      >
        {value}
      </text>
      <text x="64" y="82" textAnchor="middle" fontSize="14" fill="#74867c">
        {label}
      </text>
    </svg>
  );
}
