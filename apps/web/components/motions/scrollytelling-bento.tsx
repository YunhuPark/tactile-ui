"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type BentoStep = { title: string; body: string; tile: ReactNode; color?: string };

/** 화면이 고정된 채, 스크롤한 만큼 벤토 카드가 하나씩 떠오르고 설명이 단계별로 바뀐다. */
export function ScrollytellingBento({
  steps,
  stepExtent = 360,
  header,
  footer,
  className = "",
}: {
  steps: BentoStep[];
  stepExtent?: number;
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scroller });
  const head = useRef<HTMLDivElement>(null);
  const progress = useTransform(scrollY, (y) => Math.min(steps.length - 1, Math.max(0, (y - (head.current?.offsetHeight ?? 0)) / stepExtent)));
  const [step, setStep] = useState(0);
  const reduce = useReducedMotion();
  const ts = useTimeScale();
  // 프레임 높이 = 스크롤 영역의 보이는 높이
  const [vh, setVh] = useState(600);
  useLayoutEffect(() => {
    const el = scroller.current!;
    const ro = new ResizeObserver(() => setVh(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stepRef = useRef(0);
  useMotionValueEvent(progress, "change", (p) => {
    const s = Math.round(p);
    if (s !== stepRef.current) {
      stepRef.current = s;
      haptic("selectionClick");
      setStep(s);
    }
  });

  const rows: number[][] = [];
  for (let i = 0; i < steps.length; i += 2) rows.push(i + 1 < steps.length ? [i, i + 1] : [i]);

  return (
    <div ref={scroller} className={`no-scrollbar relative overflow-y-auto ${className}`}>
      <div ref={head}>{header}</div>
      {/* 프레임이 붙어 있는 동안 스크롤할 거리: 화면 높이 + (단계-1) × stepExtent */}
      <div style={{ height: vh + stepExtent * (steps.length - 1) }}>
        <div className="sticky top-0 flex flex-col px-5 pb-6 pt-4" style={{ height: vh }}>
          <div className="sr-only">
            {steps.map((s, i) => (
              <p key={s.title}>
                {i + 1}단계 {s.title}. {s.body}
              </p>
            ))}
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-3" aria-hidden>
            {rows.map((r, ri) => (
              <div key={ri} className="flex min-h-0 flex-1 gap-3">
                {r.map((i) => (
                  <Tile key={i} i={i} step={steps[i]} progress={progress} reduce={!!reduce} grow={r.length === 1 ? 1 : (ri % 2 === 0) === (i % 2 === 0) ? 3 : 2} />
                ))}
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-center gap-1.5" aria-hidden>
            {steps.map((s, i) => (
              <motion.span
                key={s.title}
                className="h-1.5 rounded-full"
                animate={{ width: i === step ? 18 : 6 }}
                transition={{ duration: 0.22 * ts }}
                // 색은 CSS 전환으로: CSS 변수 색은 motion 이 보간하지 못한다.
                style={{ backgroundColor: i === step ? "var(--brand)" : "rgba(0,0,0,.13)", transition: `background-color ${0.22 * ts}s ease` }}
              />
            ))}
          </div>
          <div className="relative mt-3.5 h-[84px] text-center" aria-hidden>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={step}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.26 * ts }}
                className="absolute inset-x-0"
              >
                <div className="text-[22px] font-extrabold">{steps[step].title}</div>
                <div className="mt-1.5 text-[15px] text-black/50">{steps[step].body}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      {footer}
    </div>
  );
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function Tile({ i, step, progress, reduce, grow }: { i: number; step: BentoStep; progress: MotionValue<number>; reduce: boolean; grow: number }) {
  // i 번째 카드는 진행도 i-1 → i 사이에서 떠오른다 (첫 카드는 처음부터).
  const t = useTransform(progress, (p) => (reduce || i === 0 ? 1 : easeOutCubic(Math.min(1, Math.max(0, p - (i - 1))))));
  const opacity = t;
  const y = useTransform(t, (v) => 28 * (1 - v));
  const scale = useTransform(t, (v) => 0.92 + 0.08 * v);
  const ring = useTransform(progress, (p) => `0 0 0 2px color-mix(in srgb, var(--brand) ${Math.round(50 * Math.max(0, 1 - Math.abs(p - i)))}%, transparent)`);
  return (
    <motion.div
      style={{ opacity, y, scale, flexGrow: grow, flexBasis: 0, boxShadow: ring, background: step.color ?? "color-mix(in srgb, var(--brand) 12%, white)" }}
      className="min-w-0 overflow-hidden rounded-[22px]"
    >
      {step.tile}
    </motion.div>
  );
}
