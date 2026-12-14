"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type ConfettiHandle = { burst: (origin?: { x: number; y: number }) => void };

const COLORS = ["#3182F6", "#FF6F0F", "#7C5CFF", "#16C784", "#FFC53D"];
type P = { x: number; y: number; vx: number; vy: number; c: string; w: number; h: number; a: number; spin: number; round: boolean };

/** 부모를 덮는 캔버스. 클릭을 막지 않는다. */
export const Confetti = forwardRef<ConfettiHandle, { count?: number; gravity?: number }>(function Confetti(
  { count = 90, gravity = 1400 },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const raf = useRef(0);
  const timeScale = useTimeScale();
  const ts = useRef(timeScale);
  useEffect(() => {
    ts.current = timeScale;
  }, [timeScale]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const loop = (last: number) => (now: number) => {
    const cv = canvas.current;
    if (!cv) return;
    const dt = Math.min(0.05, (now - last) / 1000) / ts.current;
    const ctx = cv.getContext("2d")!;
    const { width: w, height: h } = cv;
    const dpr = w / cv.offsetWidth;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.offsetWidth, cv.offsetHeight);
    for (const p of parts.current) {
      p.vx *= Math.pow(0.35, dt);
      p.vy = p.vy * Math.pow(0.55, dt) + gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.spin * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = p.c;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const flip = Math.abs(Math.cos(p.a * 1.7)) * 0.8 + 0.2;
        ctx.fillRect(-p.w / 2, (-p.h * flip) / 2, p.w, p.h * flip);
      }
      ctx.restore();
    }
    parts.current = parts.current.filter((p) => p.y < h / dpr + 40);
    if (parts.current.length) raf.current = requestAnimationFrame(loop(now));
  };

  useImperativeHandle(ref, () => ({
    burst(origin) {
      haptic("heavyImpact");
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cv = canvas.current;
      if (!cv) return;
      const dpr = window.devicePixelRatio || 1;
      cv.width = cv.offsetWidth * dpr;
      cv.height = cv.offsetHeight * dpr;
      const o = origin ?? { x: cv.offsetWidth / 2, y: cv.offsetHeight / 3 };
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.8;
        const s = 500 + Math.random() * 700;
        parts.current.push({
          x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          c: COLORS[(Math.random() * COLORS.length) | 0],
          w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, a: 0,
          spin: (Math.random() - 0.5) * 16, round: Math.random() < 0.25,
        });
      }
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(loop(performance.now()));
    },
  }));

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-50 h-full w-full" />;
});
