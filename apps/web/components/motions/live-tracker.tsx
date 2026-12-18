"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { haptic } from "@/lib/haptics";
import { usePhysics, useSpring } from "@/lib/physics";

/**
 * 지금 어느 단계인지 보여 주는 진행 표시. 단계가 넘어가면 사이 막대가 스프링으로 차오르고,
 * 지금 단계 점은 숨 쉬듯 커졌다 작아진다(동작 줄이기면 멈춘다).
 * 단계가 넘어갈 때 selectionClick, 마지막 단계에 닿으면 heavyImpact.
 */
export function LiveTracker({
  steps,
  current,
  eta,
  color = "var(--brand)",
}: {
  steps: string[];
  /** 지금 단계 번호(0부터) */
  current: number;
  /** "약 8분 남음" 같은 남은 시간. 마지막 단계에서는 숨긴다. */
  eta?: string;
  color?: string;
}) {
  const spring = useSpring();
  const { p } = usePhysics();
  const last = steps.length - 1;
  const at = Math.max(0, Math.min(last, current));
  const prev = useRef(at);

  useEffect(() => {
    if (at === prev.current) return;
    if (at > prev.current) haptic(at === last ? "heavyImpact" : "selectionClick");
    prev.current = at;
  }, [at, last]);

  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return (
    <div>
      <div className="flex items-baseline justify-between" aria-live="polite">
        <div className="text-[17px] font-bold">{steps[at]}</div>
        {eta && at < last && <div className="text-[14px] text-black/45">{eta}</div>}
      </div>
      <div className="relative mt-4 flex items-center justify-between" role="list" aria-label="진행 단계">
        <div className="absolute inset-x-[6px] top-1/2 h-[4px] -translate-y-1/2 rounded-full bg-black/[.08]" />
        <motion.div
          className="absolute left-[6px] top-1/2 h-[4px] -translate-y-1/2 rounded-full"
          style={{ background: color }}
          initial={false}
          animate={{ width: `calc((100% - 12px) * ${last ? at / last : 1})` }}
          transition={spring}
        />
        {steps.map((s, i) => (
          <div key={s + i} role="listitem" aria-current={i === at ? "step" : undefined} aria-label={s} className="relative grid size-3 place-items-center">
            {i === at && at < last && !reduce && (
              <motion.span
                className="absolute size-3 rounded-full"
                style={{ background: color }}
                animate={{ scale: [1, 2.2], opacity: [0.35, 0] }}
                transition={{ duration: 1.4 * (p.slow ? 5 : 1), repeat: Infinity, ease: "easeOut" }}
              />
            )}
            <motion.span
              className="relative size-3 rounded-full"
              initial={false}
              animate={{ scale: i === at ? 1.25 : 1 }}
              transition={spring}
              style={{ background: i <= at ? color : "#D1D6DB" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-black/45">
        {steps.map((s, i) => (
          <span key={s + i} className={i === at ? "font-semibold text-black/80" : ""}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
