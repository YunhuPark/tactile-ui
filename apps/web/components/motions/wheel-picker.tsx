"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

const H = 44;

/** 돌려서 고르는 바퀴. 열마다 따로 돌고, 한 칸 지날 때마다 걸린다. */
export function WheelPicker({
  columns,
  labels,
  initial,
  onChange,
  visible = 5,
}: {
  columns: string[][];
  /** 스크린리더가 읽는 열 이름 */
  labels: string[];
  initial?: number[];
  onChange: (picked: number[]) => void;
  /** 한 번에 보이는 칸 수(홀수) */
  visible?: number;
}) {
  const picked = useRef(initial ?? columns.map(() => 0));
  return (
    <div className="relative flex" style={{ height: visible * H }}>
      <div className="absolute inset-x-0 rounded-[14px] bg-black/[.05]" style={{ height: H, top: ((visible - 1) / 2) * H }} />
      {columns.map((items, c) => (
        <Wheel
          key={labels[c]}
          items={items}
          label={labels[c]}
          start={initial?.[c] ?? 0}
          visible={visible}
          onPick={(i) => {
            picked.current = picked.current.map((x, k) => (k === c ? i : x));
            onChange(picked.current);
          }}
        />
      ))}
    </div>
  );
}

function Wheel({ items, label, start, visible, onPick }: { items: string[]; label: string; start: number; visible: number; onPick: (i: number) => void }) {
  const spring = useSpring();
  const slow = useTimeScale();
  const box = useRef<HTMLDivElement>(null);
  const y = useMotionValue(-start * H); // 0 = 첫 칸이 가운데
  const now = useRef(start);
  const [index, setIndex] = useState(start);
  const last = items.length - 1;

  useMotionValueEvent(y, "change", (v) => {
    const i = Math.max(0, Math.min(last, Math.round(-v / H)));
    if (i === now.current) return;
    now.current = i;
    setIndex(i);
    haptic("selectionClick");
    onPick(i);
  });

  const go = (i: number) => animate(y, -Math.max(0, Math.min(last, i)) * H, spring);
  const live = useRef({ go, slow, last });
  useEffect(() => {
    live.current = { go, slow, last };
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let grab: { id: number; y: number; from: number; moved: boolean; trail: { t: number; y: number }[] } | null = null;
    let turn = 0;
    // 화면 미리보기는 줄여서 그리므로 손가락 거리도 같은 비율로 되돌린다.
    const scale = () => el.getBoundingClientRect().height / el.offsetHeight || 1;
    const down = (e: PointerEvent) => {
      e.stopPropagation(); // 바퀴를 돌릴 때 바깥 시트가 따라 움직이지 않게
      y.stop();
      grab = { id: e.pointerId, y: e.clientY, from: y.get(), moved: false, trail: [{ t: e.timeStamp, y: e.clientY }] };
    };
    const move = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const d = (e.clientY - grab.y) / scale();
      if (Math.abs(d) > 4) grab.moved = true;
      const raw = grab.from + d;
      const min = -live.current.last * H;
      // 끝을 넘으면 세 배 무거워진다.
      y.set(raw > 0 ? raw / 3 : raw < min ? min + (raw - min) / 3 : raw);
      grab.trail = [...grab.trail, { t: e.timeStamp, y: e.clientY }].filter((p) => e.timeStamp - p.t < 90);
    };
    const up = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const { moved, trail } = grab;
      grab = null;
      const { go, slow, last } = live.current;
      if (!moved && e.type === "pointerup") {
        // 움직이지 않고 누르면 그 칸으로 돌아간다.
        const r = el.getBoundingClientRect();
        go(Math.round(-y.get() / H + (e.clientY - r.top - r.height / 2) / scale() / H));
        return;
      }
      const a = trail[0];
      const b = trail[trail.length - 1];
      const v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * (1000 / scale()) : 0;
      animate(y, 0, {
        type: "inertia",
        velocity: v,
        power: 0.28,
        timeConstant: 190 * slow,
        modifyTarget: (t) => Math.round(Math.max(-last * H, Math.min(0, t)) / H) * H,
      });
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      turn += e.deltaY;
      if (Math.abs(turn) < 40) return;
      live.current.go(now.current + Math.sign(turn));
      turn = 0;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [y]);

  return (
    <div
      ref={box}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={index}
      aria-valuetext={items[index]}
      onKeyDown={(e) => {
        const step = { ArrowUp: 1, ArrowDown: -1, Home: -items.length, End: items.length }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        go(now.current + step);
      }}
      className="relative h-full flex-1 cursor-grab touch-none select-none overflow-hidden rounded-[14px] active:cursor-grabbing"
      style={{ perspective: 600, maskImage: "linear-gradient(transparent, black 32%, black 68%, transparent)" }}
    >
      {items.map((t, i) => (
        <Cell key={t} text={t} i={i} y={y} mid={((visible - 1) / 2) * H} on={i === index} />
      ))}
    </div>
  );
}

function Cell({ text, i, y, mid, on }: { text: string; i: number; y: MotionValue<number>; mid: number; on: boolean }) {
  // 가운데에서 멀어질수록 뒤로 말려 들어간다.
  const top = useTransform(y, (v) => mid + i * H + v);
  const rotateX = useTransform(y, (v) => Math.max(-80, Math.min(80, (i + v / H) * -20)));
  const scale = useTransform(y, (v) => 1 - Math.min(2, Math.abs(i + v / H)) * 0.07);
  return (
    <motion.div aria-hidden className={`absolute inset-x-0 top-0 grid place-items-center text-[18px] ${on ? "font-bold text-[#191F28]" : "font-medium text-black/45"}`} style={{ height: H, y: top, rotateX, scale }}>
      {text}
    </motion.div>
  );
}
