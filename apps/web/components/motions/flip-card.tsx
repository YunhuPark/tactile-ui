"use client";

import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/**
 * 눌러서 뒤집는 카드. 원근을 준 채 세로축으로 스프링 회전하고, 뒷면은 거울상이 아니게 미리 돌려 둔다.
 * 뒤집을 때 lightImpact. 동작 줄이기면 회전 없이 면만 바뀐다(템플릿과 같음).
 */
export function FlipCard({
  front,
  back,
  label,
  height = 180,
  flipped: controlled,
  onFlip,
}: {
  front: ReactNode;
  back: ReactNode;
  /** 스크린리더가 읽을 이름 */
  label: string;
  height?: number;
  flipped?: boolean;
  onFlip?: (next: boolean) => void;
}) {
  const spring = useSpring();
  const [own, setOwn] = useState(false);
  const flipped = controlled ?? own;
  const flip = () => {
    haptic("lightImpact");
    setOwn(!flipped);
    onFlip?.(!flipped);
  };
  const face = "absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  return (
    <button
      type="button"
      onClick={flip}
      aria-pressed={flipped}
      aria-label={`${label}, ${flipped ? "뒷면" : "앞면"}. 눌러서 뒤집기`}
      className="block w-full text-left outline-none [perspective:900px] focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
      style={{ height }}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={spring}
      >
        <div className={face}>{front}</div>
        <div className={face} style={{ transform: "rotateY(180deg)" }}>
          {back}
        </div>
      </motion.div>
    </button>
  );
}
