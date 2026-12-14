"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode, type RefObject } from "react";

/** 목록을 스크롤하면 카드 속 배경은 느리게, 글자는 살짝 반대로 움직여 입체감이 생긴다. */
export function ParallaxCard({
  container,
  background,
  children,
  height = 220,
  depth = 0.25,
}: {
  container: RefObject<HTMLElement | null>;
  background: ReactNode;
  children: ReactNode;
  height?: number;
  depth?: number;
}) {
  const card = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0: 카드가 화면 아래 끝에 막 들어옴 → 1: 화면 위로 막 나감
  const { scrollYProgress } = useScroll({ container, target: card, offset: ["start end", "end start"] });
  const extra = height * depth;
  const bgY = useTransform(scrollYProgress, [0, 1], reduce ? [-extra, -extra] : [-2 * extra, 0]);
  const fgY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [extra * 0.25, -extra * 0.25]);
  return (
    <div ref={card} className="relative overflow-hidden rounded-[24px]" style={{ height }}>
      <motion.div className="absolute inset-x-0 top-0" style={{ y: bgY, height: height + 2 * extra }} aria-hidden>
        {background}
      </motion.div>
      <motion.div className="absolute inset-0" style={{ y: fgY }}>
        {children}
      </motion.div>
    </div>
  );
}
