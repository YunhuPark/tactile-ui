"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

/**
 * 실시간으로 바뀌는 숫자. 오르면 빨강, 내리면 파랑(국내 시세 관례, 바꿀 수 있음)으로 바탕이 번쩍였다 가라앉고
 * 화살표와 차이가 잠깐 붙는다. 바뀔 때 selectionClick. 색만으로 알리지 않게 ▲/▼ 와 글로도 알린다.
 */
export function ValueFlash({
  value,
  format = (v) => v.toLocaleString(),
  formatDiff,
  up = "#F04452",
  down = "#3182F6",
  label,
  className,
}: {
  value: number;
  format?: (v: number) => string;
  /** 차이를 쓰는 방법. 없으면 format. 예: 등락률이면 (d) => `${d.toFixed(1)}%p` */
  formatDiff?: (d: number) => string;
  up?: string;
  down?: string;
  /** 스크린리더가 함께 읽을 이름 */
  label: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const prev = useRef(value);
  const [tick, setTick] = useState<{ id: number; dir: 1 | -1; diff: number } | null>(null);

  useEffect(() => {
    const d = value - prev.current;
    prev.current = value;
    if (d === 0) return;
    setTick((t) => ({ id: (t?.id ?? 0) + 1, dir: d > 0 ? 1 : -1, diff: Math.abs(d) }));
    haptic("selectionClick");
  }, [value]);

  const diff = formatDiff ?? format;
  const color = tick ? (tick.dir > 0 ? up : down) : "inherit";
  return (
    <span className={`relative inline-flex items-center gap-1.5 rounded-[8px] px-1.5 ${className ?? ""}`}>
      <AnimatePresence>
        {tick && !reduce && (
          <motion.span
            key={tick.id}
            aria-hidden
            className="absolute inset-0 rounded-[8px]"
            style={{ background: color }}
            initial={{ opacity: 0.28 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
      <span className="relative tabular-nums" style={{ color }}>
        {format(value)}
      </span>
      {tick && (
        <motion.span
          key={`d${tick.id}`}
          className="relative text-[0.75em] font-semibold tabular-nums"
          style={{ color }}
          initial={reduce ? false : { y: tick.dir > 0 ? 6 : -6, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          {tick.dir > 0 ? "▲" : "▼"} {diff(tick.diff)}
        </motion.span>
      )}
      <span className="sr-only" aria-live="polite">
        {tick ? `${label} ${format(value)}, ${tick.dir > 0 ? "올라서" : "내려서"} ${diff(tick.diff)}` : ""}
      </span>
    </span>
  );
}
