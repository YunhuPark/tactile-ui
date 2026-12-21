"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

const KNOB = 28;

export function HapticSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 10,
  format = (v: number) => String(v),
  label,
  dark = false,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  label: string;
  /** 어두운 화면 위: 빈 줄과 눈금을 흰색으로 */
  dark?: boolean;
}) {
  const spring = useSpring();
  const track = useRef<HTMLDivElement>(null);
  const ticks = Math.round((max - min) / step);
  const frac = (v: number) => (v - min) / (max - min);
  const t = useMotionValue(frac(value));
  const [dragging, setDragging] = useState(false);
  // 트랙은 손잡이 반지름만큼 양끝이 들어가 있으므로 (100% - 손잡이) 기준으로 채운다.
  const fill = useTransform(t, (f) => `calc((100% - ${KNOB}px) * ${f})`);
  const left = useTransform(t, (f) => `calc(${f * 100}% - ${f * KNOB}px)`);

  useEffect(() => {
    if (!dragging) animate(t, frac(value), spring);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, dragging]);

  const emit = (v: number) => {
    v = Math.min(max, Math.max(min, v));
    if (v === value) return;
    haptic(v === min || v === max ? "mediumImpact" : "selectionClick");
    onChange(v);
  };

  const fromX = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    // 목업이 축소돼 있어도 비율은 같다.
    const f = Math.min(1, Math.max(0, (clientX - r.left - (KNOB / 2) * (r.width / track.current!.offsetWidth)) / (r.width * (1 - KNOB / track.current!.offsetWidth))));
    t.set(f);
    emit(min + Math.round(f * ticks) * step);
  };

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") emit(value + step);
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") emit(value - step);
      }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
        fromX(e.clientX);
      }}
      onPointerMove={(e) => dragging && fromX(e.clientX)}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      className="relative h-[76px] w-full touch-none select-none outline-none"
    >
      <div className="absolute inset-x-[14px] top-[50px] flex h-[14px] items-start justify-between">
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <Tick key={i} i={i / ticks} t={t} active={dragging} dark={dark} />
        ))}
      </div>
      <div className={`absolute inset-x-[14px] top-[34px] h-1.5 rounded-full ${dark ? "bg-white/20" : "bg-black/[.08]"}`} />
      <motion.div className="absolute left-[14px] top-[34px] h-1.5 rounded-full" style={{ width: fill, background: "var(--brand)" }} />
      <motion.div
        className="absolute top-[23px] h-7 w-7 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,.2)]"
        style={{ left }}
        animate={{ scale: dragging ? 1.15 : 1 }}
      />
      <motion.div className="absolute top-0 w-20 -translate-x-[26px] text-center" style={{ left }} initial={false} animate={{ opacity: dragging ? 1 : 0 }}>
        <span className="rounded-lg px-2 py-0.5 text-[12px] font-bold text-white" style={{ background: "var(--brand)" }}>
          {format(value)}
        </span>
      </motion.div>
    </div>
  );
}

function Tick({ i, t, active, dark }: { i: number; t: ReturnType<typeof useMotionValue<number>>; active: boolean; dark: boolean }) {
  const near = useTransform(t, (f) => (active ? Math.max(0, 1 - Math.abs(i - f) * 5) : 0));
  const height = useTransform(near, (n) => 6 + 8 * n);
  const opacity = useTransform(near, (n) => 0.15 + 0.4 * n);
  return <motion.span className={`block w-0.5 rounded-full ${dark ? "bg-white" : "bg-black"}`} style={{ height, opacity }} />;
}

export function HapticStepper({
  value,
  onChange,
  min = 0,
  max = 99,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  const [dir, setDir] = useState(1);
  const set = (v: number) => {
    if (v < min || v > max) {
      haptic("mediumImpact");
      return;
    }
    haptic("selectionClick");
    setDir(v > value ? 1 : -1);
    onChange(v);
  };
  const btn = (sign: number, text: string, enabled: boolean) => (
    <motion.button
      type="button"
      aria-label={`${label} ${text}`}
      aria-disabled={!enabled}
      whileTap={{ scale: 0.88 }}
      onClick={() => set(value + sign)}
      className="grid h-10 w-10 place-items-center text-[22px] font-semibold"
      style={{ opacity: enabled ? 1 : 0.3, transition: "opacity .15s" }}
    >
      {sign > 0 ? "+" : "−"}
    </motion.button>
  );
  return (
    <div className="flex items-center rounded-[14px] bg-black/[.05]">
      {btn(-1, "빼기", value > min)}
      <div className="relative h-7 w-11 overflow-hidden text-center text-[18px] font-bold" aria-live="polite" aria-label={`${label} ${value}`}>
        <motion.span
          key={value}
          initial={{ y: dir * 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 leading-7"
        >
          {value}
        </motion.span>
      </div>
      {btn(1, "더하기", value < max)}
    </div>
  );
}
