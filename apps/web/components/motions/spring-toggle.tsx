"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { haptic } from "@/lib/haptics";
import { usePhysics } from "@/lib/physics";

const W = 52;
const H = 32;
const PAD = 3;
const KNOB = H - PAD * 2;
const TRAVEL = W - KNOB - PAD * 2;

/** 토글은 페르소나와 상관없이 살짝 튕기는 Bouncy(400/18)가 기본. 슬로우 모드만 따른다. */
function useToggleSpring() {
  const { p } = usePhysics();
  const s = p.slow ? 0.2 : 1;
  return useMemo(() => ({ type: "spring" as const, stiffness: 400 * s * s, damping: 18 * s, mass: 1 }), [s]);
}

export function SpringToggle({
  value,
  onChange,
  label,
  disabled,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const spring = useToggleSpring();
  const x = useMotionValue(value ? TRAVEL : 0);
  const dragged = useRef(false);
  // CSS 변수 색은 motion 이 섞지 못하므로, 브랜드색 판의 투명도를 움직인다.
  const on = useTransform(x, [0, TRAVEL], [0, 1]);

  useEffect(() => {
    const c = animate(x, value ? TRAVEL : 0, spring);
    return () => c.stop();
  }, [value, spring, x]);

  function set(next: boolean) {
    if (disabled) return;
    if (next === value) {
      animate(x, next ? TRAVEL : 0, spring);
      return;
    }
    haptic("selectionClick");
    onChange(next);
  }

  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        set(!value);
      }}
      className="relative shrink-0 overflow-hidden rounded-full disabled:opacity-45"
      style={{ width: W, height: H, background: "rgba(0,0,0,.16)" }}
    >
      <motion.span aria-hidden className="absolute inset-0" style={{ background: "var(--brand)", opacity: on }} />
      <motion.span
        drag={disabled ? false : "x"}
        dragConstraints={{ left: 0, right: TRAVEL }}
        dragElastic={0.08}
        dragMomentum={false}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={(_, info) => {
          const next = Math.abs(info.velocity.x) > 300 ? info.velocity.x > 0 : x.get() > TRAVEL / 2;
          set(next);
        }}
        whileTap={{ width: KNOB * 1.22 }}
        style={{ x, top: PAD, left: PAD, width: KNOB, height: KNOB }}
        className="absolute touch-none rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,.18)]"
      />
    </motion.button>
  );
}
