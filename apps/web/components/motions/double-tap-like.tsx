"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

const HEART = "M12 21s-8.5-5.2-8.5-12A4.9 4.9 0 0112 6a4.9 4.9 0 018.5 3c0 6.8-8.5 12-8.5 12z";

/** 사진을 두 번 누르면 누른 자리에서 하트가 튀어 오른다. 오른쪽 아래 하트 버튼으로도 켜고 끈다. */
export function DoubleTapLike({ liked, onChange, label = "좋아요", children }: { liked: boolean; onChange: (liked: boolean) => void; label?: string; children: ReactNode }) {
  const slow = useTimeScale();
  const pop = { type: "spring" as const, stiffness: 420 / (slow * slow), damping: 16 / slow, mass: 1 };
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number; tilt: number }[]>([]);
  const next = useRef(0);
  const tap = useRef({ t: 0, x: 0, y: 0 });
  const down = useRef({ x: 0, y: 0 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  function onTap(e: React.MouseEvent<HTMLDivElement>) {
    // 사진을 넘기려고 민 것은 누른 것으로 치지 않는다.
    if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 10) return;
    const near = Math.hypot(e.clientX - tap.current.x, e.clientY - tap.current.y) < 40;
    const twice = near && e.timeStamp - tap.current.t < 300;
    tap.current = { t: twice ? 0 : e.timeStamp, x: e.clientX, y: e.clientY };
    if (!twice) return;
    const box = e.currentTarget;
    const r = box.getBoundingClientRect();
    const k = r.width / box.offsetWidth || 1;
    const id = next.current++;
    setHearts((h) => [...h, { id, x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, tilt: ((id % 3) - 1) * 12 }]);
    timers.current.push(setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 650 * slow));
    haptic("mediumImpact");
    if (!liked) onChange(true); // 두 번 누르기는 켜기만 한다. 실수로 꺼지지 않게.
  }

  return (
    <div className="relative h-full overflow-hidden">
      <div className="h-full touch-manipulation select-none" onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })} onClick={onTap}>
        {children}
      </div>
      <AnimatePresence>
        {hearts.map((h) => (
          <motion.svg
            key={h.id}
            initial={{ scale: 0, rotate: h.tilt * 2 }}
            animate={{ scale: 1, rotate: h.tilt, transition: pop }}
            exit={{ y: -70, opacity: 0, scale: 1.15, transition: { duration: 0.35 * slow, ease: "easeIn" } }}
            width="104"
            height="104"
            viewBox="0 0 24 24"
            fill="white"
            className="pointer-events-none absolute drop-shadow-[0_6px_18px_rgba(0,0,0,.35)]"
            style={{ left: h.x - 52, top: h.y - 52 }}
            aria-hidden
          >
            <path d={HEART} />
          </motion.svg>
        ))}
      </AnimatePresence>
      <button
        type="button"
        aria-pressed={liked}
        aria-label={label}
        onClick={() => {
          haptic(liked ? "selectionClick" : "mediumImpact");
          onChange(!liked);
        }}
        className="absolute bottom-3 right-3 grid size-12 place-items-center rounded-full bg-black/30"
      >
        <motion.svg key={String(liked)} initial={{ scale: liked ? 0.4 : 0.8 }} animate={{ scale: 1 }} transition={pop} width="26" height="26" viewBox="0 0 24 24" fill={liked ? "#FF4D5E" : "none"} stroke={liked ? "#FF4D5E" : "white"} strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d={HEART} />
        </motion.svg>
      </button>
    </div>
  );
}
