"use client";

import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type CoachStep = {
  /** 밝게 비출 곳을 찾는다 */
  target: () => Element | null;
  title: string;
  text: string;
};
type Spot = { x: number; y: number; w: number; h: number; W: number; H: number };

const PAD = 6;
const BUBBLE = 272;

/** 화면을 어둡게 하고 한 곳씩 비추며 말풍선으로 알려 준다. 화면 전체를 덮는 자리(relative) 안에 놓는다. */
export function CoachMark({ steps, onDone }: { steps: CoachStep[]; onDone: () => void }) {
  const spring = useSpring();
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const s = steps[step];

  useLayoutEffect(() => {
    const el = box.current;
    const t = steps[step]?.target();
    if (!el || !t) return;
    const measure = () => {
      const b = el.getBoundingClientRect();
      const r = t.getBoundingClientRect();
      const k = b.width / el.offsetWidth || 1; // 줄여 그린 화면의 비율
      setSpot({ x: (r.left - b.left) / k - PAD, y: (r.top - b.top) / k - PAD, w: r.width / k + PAD * 2, h: r.height / k + PAD * 2, W: el.offsetWidth, H: el.offsetHeight });
    };
    const ro = new ResizeObserver(measure); // 처음 한 번은 바로 불린다
    ro.observe(el);
    return () => ro.disconnect();
  }, [step, steps]);

  const last = step === steps.length - 1;
  const next = () => {
    haptic(last ? "lightImpact" : "selectionClick");
    if (last) onDone();
    else setStep(step + 1);
  };
  const skip = () => {
    haptic("selectionClick");
    onDone();
  };

  const mid = spot ? spot.x + spot.w / 2 : 0;
  const left = spot ? Math.max(16, Math.min(spot.W - BUBBLE - 16, mid - BUBBLE / 2)) : 0;
  const below = spot ? spot.y + spot.h / 2 < spot.H / 2 : true;
  const arrow = Math.max(20, Math.min(BUBBLE - 20, mid - left));
  return (
    <motion.div ref={box} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 z-[55] overflow-hidden" onClick={next} onKeyDown={(e) => e.key === "Escape" && skip()}>
      {spot && (
        <>
          <motion.div
            className="absolute"
            style={{ boxShadow: "0 0 0 2000px rgba(8,12,20,.66)", borderRadius: 18 }}
            initial={{ left: spot.x - 24, top: spot.y - 24, width: spot.w + 48, height: spot.h + 48 }}
            animate={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h }}
            transition={spring}
          />
          <motion.div
            key={step}
            role="dialog"
            aria-label={s.title}
            initial={{ opacity: 0, scale: 0.85, y: below ? -10 : 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={spring}
            className="absolute rounded-[20px] bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,.3)]"
            style={{ left, width: BUBBLE, transformOrigin: `${arrow}px ${below ? "0%" : "100%"}`, ...(below ? { top: spot.y + spot.h + 14 } : { bottom: spot.H - spot.y + 14 }) }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="absolute size-4 rotate-45 rounded-[3px] bg-white" style={{ left: arrow - 8, ...(below ? { top: -6 } : { bottom: -6 }) }} />
            <div aria-live="polite" className="relative">
              <div className="text-[16px] font-bold">{s.title}</div>
              <div className="text-balance break-keep mt-1 text-[14px] leading-relaxed text-black/60">{s.text}</div>
            </div>
            <div className="relative mt-2 flex items-center">
              <span className="flex-1 text-[13px] text-black/40">
                {step + 1} / {steps.length}
              </span>
              {!last && (
                <button type="button" onClick={skip} className="h-11 px-3 text-[14px] font-medium text-black/45">
                  건너뛰기
                </button>
              )}
              <button type="button" onClick={next} className="-mr-2 h-11 px-3 text-[15px] font-bold text-[var(--brand)]">
                {last ? "알겠어요" : "다음"}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
