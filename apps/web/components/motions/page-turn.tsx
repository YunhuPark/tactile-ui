"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/**
 * 책장 넘기기. 오른쪽을 누르거나 왼쪽으로 밀면 왼쪽 모서리를 축으로 종이가 원근을 준 채 넘어가고, 왼쪽은 앞 장으로.
 * 넘길 때마다 selectionClick, 마지막 장에서 더 넘기면 살짝 버티다 돌아온다(lightImpact).
 * 동작 줄이기면 넘기지 않고 장만 바뀐다.
 */
export function PageTurn({ pages, height = 300, label = "책" }: { pages: string[]; height?: number; label?: string }) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [nudge, setNudge] = useState(0);
  const turn = (d: 1 | -1) => {
    const n = i + d;
    if (n < 0 || n >= pages.length) {
      haptic("lightImpact");
      setNudge((x) => x + 1);
      return;
    }
    haptic("selectionClick");
    setDir(d);
    setI(n);
  };
  return (
    <div
      role="group"
      aria-roledescription="책장"
      aria-label={`${label}, ${i + 1}/${pages.length}쪽`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") turn(1);
        if (e.key === "ArrowLeft") turn(-1);
      }}
      className="relative outline-none [perspective:1200px] focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
      style={{ height }}
    >
      <motion.div
        key={nudge}
        className="absolute inset-0"
        animate={nudge && !reduce ? { x: [0, dir > 0 ? -10 : 10, 0] } : undefined}
        transition={{ duration: 0.35 }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={(_, info) => {
          if (info.offset.x < -50) turn(1);
          else if (info.offset.x > 50) turn(-1);
        }}
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            className="absolute inset-0 origin-left overflow-hidden rounded-r-[18px] rounded-l-[6px] bg-[#FFFDF7] px-6 py-6 shadow-[inset_10px_0_14px_-12px_rgba(0,0,0,.25),0_10px_24px_-12px_rgba(0,0,0,.25)] [backface-visibility:hidden]"
            variants={{
              enter: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { rotateY: 0, zIndex: 0 } : { rotateY: -100, zIndex: 2 }),
              center: { rotateY: 0, opacity: 1, zIndex: 1 },
              exit: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { rotateY: -100, zIndex: 2 } : { rotateY: 0, zIndex: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reduce ? { duration: 0 } : spring}
          >
            <p className="text-[16px] leading-[1.85] text-[#2B2B2B]">{pages[i]}</p>
            <div className="absolute inset-x-0 bottom-3 text-center text-[12px] tabular-nums text-black/40">
              {i + 1} / {pages.length}
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <button type="button" aria-label="앞 장" onClick={() => turn(-1)} className="absolute inset-y-0 left-0 w-1/4" />
      <button type="button" aria-label="다음 장" onClick={() => turn(1)} className="absolute inset-y-0 right-0 w-1/3" />
    </div>
  );
}
