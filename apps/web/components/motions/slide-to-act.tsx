"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

const H = 64;
const PAD = 4;
const THUMB = H - PAD * 2;
const THRESHOLD = 0.9;

export function SlideToAct({
  label,
  doneLabel = "완료",
  onComplete,
}: {
  label: string;
  doneLabel?: string;
  onComplete?: () => void | Promise<void>;
}) {
  const spring = useSpring();
  const timeScale = useTimeScale();
  const track = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);
  const [done, setDone] = useState(false);
  const armed = useRef(false);
  const x = useMotionValue(0);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const maxX = Math.max(1, width - THUMB - PAD * 2);
  const fillWidth = useTransform(x, (v) => v + THUMB + PAD * 2);
  const fillOpacity = useTransform(x, [0, maxX], [0.28, 1]);
  const labelOpacity = useTransform(x, [0, maxX * 0.6], [1, 0]);

  async function complete() {
    if (done) return;
    setDone(true);
    await animate(x, maxX, { duration: 0.16 * timeScale, ease: "easeOut" });
    haptic("heavyImpact");
    try {
      await onComplete?.();
    } catch {
      // 실패하면 손잡이가 처음 자리로 돌아간다
      armed.current = false;
      setDone(false);
      animate(x, 0, spring);
    }
  }

  return (
    <div
      ref={track}
      role="button"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && complete()}
      className="relative select-none overflow-hidden rounded-full"
      style={{ height: H, background: "color-mix(in srgb, var(--brand) 12%, transparent)" }}
    >
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ width: fillWidth, opacity: fillOpacity, background: "var(--brand)" }}
      />
      <motion.span
        style={{ opacity: labelOpacity, color: "var(--brand)" }}
        className="absolute inset-0 grid place-items-center text-[16px] font-semibold"
      >
        {label}
      </motion.span>
      {done && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 grid place-items-center text-[16px] font-bold text-white"
        >
          {doneLabel}
        </motion.span>
      )}
      <motion.div
        drag={done ? false : "x"}
        dragConstraints={{ left: 0, right: maxX }}
        dragElastic={0.02}
        dragMomentum={false}
        style={{ x, width: THUMB, height: THUMB, top: PAD, left: PAD }}
        onDrag={() => {
          const over = x.get() / maxX >= THRESHOLD;
          if (over && !armed.current) {
            armed.current = true;
            haptic("mediumImpact");
          } else if (!over) armed.current = false;
        }}
        onDragEnd={(_, info) => {
          if (x.get() / maxX >= THRESHOLD) complete();
          else animate(x, 0, { ...spring, velocity: info.velocity.x });
        }}
        className="absolute grid cursor-grab touch-none place-items-center rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,.16)] active:cursor-grabbing"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--brand)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
        </svg>
      </motion.div>
    </div>
  );
}
