"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

const SIZE = 56;
const M = 16;

/** 부모(relative)를 영역으로 쓰는 플로팅 버튼. 놓으면 가까운 좌우 가장자리로 달라붙는다. */
export function MagneticFab({ children, label, onPress, top = 54, bottom = 34 }: { children: ReactNode; label: string; onPress: () => void; top?: number; bottom?: number }) {
  const area = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const moved = useRef(false);
  const s = useTimeScale() > 1 ? 0.2 : 1;
  const spring = { type: "spring" as const, stiffness: 400 * s * s, damping: 22 * s };

  const bounds = () => {
    const a = area.current!;
    return { left: M, right: a.offsetWidth - SIZE - M, top: top + M, bottom: a.offsetHeight - SIZE - M - bottom };
  };
  useLayoutEffect(() => {
    const b = bounds();
    x.set(b.right);
    y.set(b.bottom - 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dock = (right: boolean, v = { x: 0, y: 0 }) => {
    haptic("selectionClick");
    const b = bounds();
    animate(x, right ? b.right : b.left, { ...spring, velocity: v.x });
    animate(y, Math.min(b.bottom, Math.max(b.top, y.get())), { ...spring, velocity: v.y });
  };

  return (
    <div ref={area} className="pointer-events-none absolute inset-0 z-30">
      <motion.button
        type="button"
        aria-label={label}
        onClick={() => {
          if (moved.current) return;
          haptic("lightImpact");
          onPress();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") dock(false);
          if (e.key === "ArrowRight") dock(true);
        }}
        drag
        dragMomentum={false}
        dragElastic={0}
        onDragStart={() => {
          moved.current = true;
          setDragging(true);
        }}
        onDragEnd={(_, info) => {
          setDragging(false);
          const a = area.current!;
          const right = Math.abs(info.velocity.x) > 600 ? info.velocity.x > 0 : x.get() + SIZE / 2 > a.offsetWidth / 2;
          dock(right, info.velocity);
          setTimeout(() => (moved.current = false), 0);
        }}
        style={{ x, y, width: SIZE, height: SIZE, background: "var(--brand)" }}
        animate={{
          scale: dragging ? 1.12 : 1,
          boxShadow: dragging ? "0 10px 24px color-mix(in srgb, var(--brand) 45%, transparent)" : "0 4px 12px color-mix(in srgb, var(--brand) 30%, transparent)",
        }}
        className="pointer-events-auto absolute left-0 top-0 grid touch-none place-items-center rounded-full text-[24px] text-white"
      >
        {children}
      </motion.button>
    </div>
  );
}
