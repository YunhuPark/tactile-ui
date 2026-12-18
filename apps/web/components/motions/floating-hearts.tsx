"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

const MAX = 14;

/**
 * 누를 때마다 하트가 떠올라 좌우로 흔들리며 사라지는 응원 버튼. 빨리 누를수록 하트가 겹쳐 오른다(한 번에 최대 14개).
 * 누를 때마다 lightImpact. 동작 줄이기면 하트가 떠오르지 않고 버튼만 살짝 커졌다 돌아온다.
 */
export function FloatingHearts({
  count,
  onTap,
  label,
  color = "#F04452",
  height = 160,
}: {
  count: number;
  onTap: () => void;
  /** 스크린리더가 읽을 이름. 누른 횟수가 함께 읽힌다 */
  label: string;
  color?: string;
  /** 하트가 떠오르는 높이 */
  height?: number;
}) {
  const reduce = useReducedMotion();
  const seq = useRef(0);
  const [hearts, setHearts] = useState<{ id: number; x: number; sway: number; size: number }[]>([]);

  const tap = () => {
    haptic("lightImpact");
    onTap();
    if (reduce) return;
    const id = ++seq.current;
    // 고르게 퍼지되 매번 다르게: 황금비로 돌려 가며 고른다.
    const r = (id * 0.618) % 1;
    setHearts((h) => [...h.slice(-(MAX - 1)), { id, x: (r - 0.5) * 36, sway: r > 0.5 ? 14 : -14, size: 18 + Math.round(r * 10) }]);
  };

  return (
    <div className="relative inline-grid place-items-center">
      <div aria-hidden className="pointer-events-none absolute bottom-6 left-1/2 w-0" style={{ height }}>
        <AnimatePresence>
          {hearts.map((h) => (
            <motion.span
              key={h.id}
              className="absolute bottom-0 -translate-x-1/2 select-none"
              style={{ color, fontSize: h.size, left: h.x }}
              initial={{ y: 0, opacity: 1, scale: 0.4 }}
              animate={{ y: -height, x: [0, h.sway, -h.sway / 2, h.sway / 3], opacity: [1, 1, 0], scale: 1 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
              onAnimationComplete={() => setHearts((all) => all.filter((x) => x.id !== h.id))}
            >
              ♥
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <motion.button
        type="button"
        aria-label={`${label}, ${count.toLocaleString()}번`}
        onClick={tap}
        whileTap={{ scale: 0.88 }}
        className="relative grid h-14 w-14 place-items-center rounded-full text-[26px] text-white shadow-[0_6px_16px_rgba(0,0,0,.12)]"
        style={{ background: color }}
      >
        ♥
      </motion.button>
    </div>
  );
}
