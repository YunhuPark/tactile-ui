"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/**
 * 목표까지 얼마나 왔는지 차오르는 링. 값이 바뀌면 스프링으로 차오르고,
 * 목표(100%)를 처음 넘는 순간에만 heavyImpact 로 달성을 알린다.
 * Flutter·RN 템플릿과 같은 굵기 비율(size 의 1/10)과 스프링을 쓴다.
 */
export function ProgressRing({
  progress,
  size = 96,
  stroke,
  color = "var(--brand)",
  track = "rgba(0,0,0,.08)",
  label,
  children,
}: {
  /** 0~1. 1을 넘으면 꽉 찬 링으로 보인다. */
  progress: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  /** 스크린리더가 읽을 이름 */
  label: string;
  children?: ReactNode;
}) {
  const spring = useSpring();
  const w = stroke ?? Math.max(4, Math.round(size / 10));
  const r = (size - w) / 2;
  const c = 2 * Math.PI * r;
  const p = useMotionValue(0);
  const offset = useTransform(p, (v) => c * (1 - Math.min(1, Math.max(0, v))));
  const reached = useRef(progress >= 1);

  useEffect(() => {
    const a = animate(p, progress, { ...spring, restDelta: 0.001 });
    if (progress >= 1 && !reached.current) haptic("heavyImpact");
    reached.current = progress >= 1;
    return () => a.stop();
  }, [progress, spring, p]);

  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={w} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={w}
          strokeLinecap="round"
          strokeDasharray={c}
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      <div className="relative text-center">{children ?? <span className="text-[15px] font-bold">{pct}%</span>}</div>
    </div>
  );
}
