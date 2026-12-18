"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

export const BREATH = { inhale: "들이쉬기", exhale: "내쉬기" } as const;

/**
 * 숨쉬기 원. 들이쉴 때 천천히 커지고 내쉴 때 작아진다. 숨은 시간을 따라야 하므로 스프링 대신 정해진 시간의 부드러운 곡선을 쓴다.
 * 들이쉬기 시작에 lightImpact, 내쉬기 시작에 selectionClick — 눈을 감아도 손으로 박자를 안다.
 * 동작 줄이기면 원은 그대로 두고 글자와 진동만 바뀐다.
 */
export function BreathingCircle({
  running,
  inhaleMs = 4000,
  exhaleMs = 6000,
  size = 180,
  color = "var(--brand)",
  onCycle,
}: {
  running: boolean;
  inhaleMs?: number;
  exhaleMs?: number;
  size?: number;
  color?: string;
  /** 한 번 들이쉬고 내쉴 때마다 */
  onCycle?: (n: number) => void;
}) {
  const reduce = useReducedMotion();
  const s = useMotionValue(0);
  const scale = useTransform(s, [0, 1], [0.55, 1]);
  const glow = useTransform(s, [0, 1], [0.12, 0.3]);
  const [phase, setPhase] = useState<"inhale" | "exhale" | null>(null);
  const cycleRef = useRef(onCycle);
  useEffect(() => {
    cycleRef.current = onCycle;
  });

  useEffect(() => {
    if (!running) {
      const a = animate(s, 0, { duration: reduce ? 0 : 0.6 });
      return () => a.stop();
    }
    let alive = true;
    let anim: { stop: () => void } | null = null;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cycles = 0;
    const loop = () => {
      if (!alive) return;
      setPhase("inhale");
      haptic("lightImpact");
      anim = animate(s, 1, { duration: reduce ? 0 : inhaleMs / 1000, ease: "easeInOut" });
      timers.push(
        setTimeout(() => {
          if (!alive) return;
          setPhase("exhale");
          haptic("selectionClick");
          anim = animate(s, 0, { duration: reduce ? 0 : exhaleMs / 1000, ease: "easeInOut" });
          timers.push(
            setTimeout(() => {
              cycles += 1;
              cycleRef.current?.(cycles);
              loop();
            }, exhaleMs),
          );
        }, inhaleMs),
      );
    };
    loop();
    return () => {
      alive = false;
      anim?.stop();
      timers.forEach(clearTimeout);
    };
  }, [running, inhaleMs, exhaleMs, reduce, s]);

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <motion.div aria-hidden className="absolute inset-0 rounded-full" style={{ background: color, opacity: glow, scale }} />
      <motion.div aria-hidden className="absolute rounded-full" style={{ inset: size * 0.18, background: color, opacity: 0.9, scale }} />
      <div role="status" aria-live="polite" className="relative text-[17px] font-bold text-white">
        {running && phase ? BREATH[phase] : ""}
      </div>
    </div>
  );
}
