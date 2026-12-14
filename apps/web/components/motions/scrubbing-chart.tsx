"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type ChartPoint = { label: string; value: number };

const W = 320;
const H = 200;
const TOP = 34;
const BOTTOM = 8;

export function ScrubbingChart({
  points,
  format = (v) => String(v),
  onScrub,
  label,
}: {
  points: ChartPoint[];
  format?: (v: number) => string;
  onScrub?: (i: number | null) => void;
  label: string;
}) {
  const timeScale = useTimeScale();
  const box = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState<number | null>(null);
  const [kbd, setKbd] = useState(points.length - 1);
  // 처음 나타날 때 왼쪽부터 그려지도록 잘라내기 너비를 키운다.
  const drawn = useMotionValue(0);
  useEffect(() => {
    drawn.set(0);
    const c = animate(drawn, W, { duration: 0.9 * timeScale, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [points, timeScale, drawn]);

  const { xy, line, area, lo, hi } = useMemo(() => {
    const vals = points.map((p) => p.value);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const span = hi - lo || 1;
    const xy = points.map((p, i) => [(W * i) / (points.length - 1), TOP + (H - TOP - BOTTOM) * (1 - (p.value - lo) / span)] as const);
    let line = `M${xy[0][0]},${xy[0][1]}`;
    for (let i = 1; i < xy.length; i++) {
      const mx = (xy[i - 1][0] + xy[i][0]) / 2, my = (xy[i - 1][1] + xy[i][1]) / 2;
      line += ` Q${xy[i - 1][0]},${xy[i - 1][1]} ${mx},${my}`;
    }
    line += ` L${xy[xy.length - 1][0]},${xy[xy.length - 1][1]}`;
    return { xy, line, area: `${line} L${W},${H} L0,${H} Z`, lo, hi };
  }, [points]);

  const select = (i: number | null) => {
    if (i === idx) return;
    if (i !== null) haptic(points[i].value === hi || points[i].value === lo ? "lightImpact" : "selectionClick");
    setIdx(i);
    onScrub?.(i);
  };
  const at = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    select(Math.round(f * (points.length - 1)));
  };

  const cur = idx ?? kbd;
  const sel = idx === null ? null : xy[idx];
  const cut = sel ? (sel[0] / W) * 100 : 100;

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={points.length - 1}
      aria-valuenow={cur}
      aria-valuetext={`${points[cur].label} ${format(points[cur].value)}`}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        const n = Math.min(points.length - 1, Math.max(0, cur + d));
        setKbd(n);
        select(n);
      }}
      onBlur={() => select(null)}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        at(e.clientX);
      }}
      onPointerMove={(e) => e.buttons && at(e.clientX)}
      onPointerUp={() => select(null)}
      onPointerCancel={() => select(null)}
      className="relative w-full touch-pan-y select-none outline-none"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="sc-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--brand)" stopOpacity=".22" />
            <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
          <clipPath id="sc-draw">
            <motion.rect x="0" y="0" height={H} width={drawn} />
          </clipPath>
          <clipPath id="sc-left">
            <rect x="0" y="0" height={H} width={(cut / 100) * W} />
          </clipPath>
        </defs>
        <g clipPath="url(#sc-draw)">
          <path d={area} fill="url(#sc-fill)" />
          <path d={line} fill="none" stroke="var(--brand)" strokeOpacity={sel ? 0.3 : 1} strokeWidth="2.6" strokeLinecap="round" />
          {sel && <path d={line} fill="none" stroke="var(--brand)" strokeWidth="2.6" strokeLinecap="round" clipPath="url(#sc-left)" />}
        </g>
        {sel && (
          <>
            <line x1={sel[0]} x2={sel[0]} y1={TOP - 4} y2={H} stroke="rgba(0,0,0,.2)" />
            <circle cx={sel[0]} cy={sel[1]} r="7" fill="white" />
            <circle cx={sel[0]} cy={sel[1]} r="5" fill="var(--brand)" />
          </>
        )}
      </svg>
      {sel && idx !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#191F28]/90 px-2 py-[3px] text-[12px] font-bold text-white"
          style={{ left: `clamp(48px, ${(sel[0] / W) * 100}%, calc(100% - 48px))` }}
        >
          {points[idx].label} · {format(points[idx].value)}
        </div>
      )}
    </div>
  );
}
