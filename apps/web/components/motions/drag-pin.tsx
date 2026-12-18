"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type PinSpot = { x: number; y: number; label: string };

/**
 * 지도는 끌고 핀은 가운데 고정. 끄는 동안 핀이 들려 그림자가 커지고, 놓으면 가장 가까운 장소가 핀 아래로 스프링 이동한 뒤
 * 핀이 내려앉으며 mediumImpact. 스크린리더·키보드는 ← → 로 장소를 하나씩 옮긴다.
 * spots 의 x·y 는 지도(가로 size·세로 size) 위 좌표.
 */
export function DragPin({
  spots,
  value,
  onChange,
  height = 220,
  size = 520,
  color = "var(--brand)",
}: {
  spots: PinSpot[];
  value: number;
  onChange: (i: number) => void;
  height?: number;
  size?: number;
  color?: string;
}) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [lifted, setLifted] = useState(false);
  const center = (i: number, width = w) => ({ x: width / 2 - spots[i].x, y: height / 2 - spots[i].y });
  const x = useMotionValue(center(value).x);
  const y = useMotionValue(center(value).y);

  const go = (i: number, width = w) => {
    const c = center(i, width);
    const opt = reduce ? { duration: 0 } : spring;
    animate(x, c.x, opt);
    animate(y, c.y, opt);
    if (i !== value) onChange(i);
    haptic("mediumImpact");
  };
  const release = () => {
    setLifted(false);
    const px = w / 2 - x.get();
    const py = height / 2 - y.get();
    let best = 0;
    spots.forEach((s, i) => {
      if (Math.hypot(s.x - px, s.y - py) < Math.hypot(spots[best].x - px, spots[best].y - py)) best = i;
    });
    go(best);
  };

  return (
    <div
      ref={(el) => {
        box.current = el;
        if (el && el.clientWidth !== w) {
          setW(el.clientWidth);
          const c = center(value, el.clientWidth);
          x.set(c.x);
          y.set(c.y);
        }
      }}
      tabIndex={0}
      role="slider"
      aria-label="장소 고르기"
      aria-valuemin={1}
      aria-valuemax={spots.length}
      aria-valuenow={value + 1}
      aria-valuetext={spots[value].label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go((value + 1) % spots.length);
        if (e.key === "ArrowLeft") go((value - 1 + spots.length) % spots.length);
      }}
      className="relative touch-none overflow-hidden rounded-[24px] bg-[#E9EEF3] outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
      style={{ height }}
    >
      <motion.div
        drag
        dragMomentum={false}
        onDragStart={() => {
          setLifted(true);
          haptic("lightImpact");
        }}
        onDragEnd={release}
        className="absolute left-0 top-0 cursor-grab active:cursor-grabbing"
        style={{ x, y, width: size, height: size }}
      >
        {/* 지도 자리: 길과 블록. 실제 앱에서는 지도 SDK 로 바꾼다 */}
        <svg width={size} height={size} className="absolute inset-0">
          {[0.18, 0.42, 0.7].map((k) => (
            <rect key={`h${k}`} x={0} y={size * k} width={size} height={14} fill="#fff" />
          ))}
          {[0.25, 0.55, 0.82].map((k) => (
            <rect key={`v${k}`} x={size * k} y={0} width={14} height={size} fill="#fff" />
          ))}
          <rect x={size * 0.6} y={size * 0.48} width={size * 0.18} height={size * 0.18} rx={12} fill="#CFE8D4" />
        </svg>
        {spots.map((s, i) => (
          <div
            key={s.label}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
            style={{ left: s.x, top: s.y, background: i === value ? color : "#8B95A1" }}
          />
        ))}
      </motion.div>
      <div className="pointer-events-none absolute left-1/2 top-1/2">
        <motion.div
          aria-hidden
          className="absolute -translate-x-1/2 rounded-full bg-black/25 blur-[2px]"
          animate={{ width: lifted ? 18 : 10, height: lifted ? 6 : 4, opacity: lifted ? 0.5 : 0.8 }}
          transition={spring}
          style={{ top: -2 }}
        />
        <motion.div
          aria-hidden
          className="absolute -translate-x-1/2"
          animate={{ y: lifted ? -14 : 0 }}
          transition={reduce ? { duration: 0 } : spring}
          style={{ top: -40 }}
        >
          <div className="grid h-8 w-8 place-items-center rounded-full border-[3px] border-white shadow-md" style={{ background: color }}>
            <div className="h-2 w-2 rounded-full bg-white" />
          </div>
          <div className="mx-auto h-3 w-[3px] rounded-b" style={{ background: color }} />
        </motion.div>
      </div>
      <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-[14px] bg-white/95 px-3.5 py-2.5 text-[14px] font-semibold shadow-sm" aria-hidden>
        {lifted ? "놓으면 가까운 곳으로 맞춰요" : spots[value].label}
      </div>
    </div>
  );
}
