"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

export type DeckHandle = { swipe: (dir: "left" | "right") => void };
const THRESHOLD = 0.35;

export const CardDeck = forwardRef(function CardDeck<T>(
  {
    items,
    render,
    onSwipe,
    likeLabel = "좋아요",
    passLabel = "패스",
    inScroll,
  }: {
    items: T[];
    render: (item: T) => ReactNode;
    onSwipe: (item: T, dir: "left" | "right") => void;
    likeLabel?: string;
    passLabel?: string;
    /** 위아래로 스크롤되는 화면 안에 놓을 때: 옆으로만 끌리고 세로 밀기는 스크롤에 넘긴다 */
    inScroll?: boolean;
  },
  ref: React.Ref<DeckHandle>,
) {
  const spring = useSpring();
  const timeScale = useTimeScale();
  const box = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const armed = useRef(false);
  const flying = useRef(false);
  const width = () => box.current?.offsetWidth ?? 320;
  const drag = useTransform(x, (v) => Math.max(-1, Math.min(1, v / (width() * THRESHOLD))));
  const rotate = useTransform(x, (v) => (v / width()) * 20);
  const like = useTransform(drag, (d) => Math.max(0, d));
  const pass = useTransform(drag, (d) => Math.max(0, -d));
  const lift = useTransform(drag, (d) => Math.abs(d));

  const fly = async (dir: "left" | "right", vx = 0) => {
    if (flying.current || index >= items.length) return;
    flying.current = true;
    armed.current = false;
    haptic("heavyImpact");
    const sign = dir === "right" ? 1 : -1;
    const speed = Math.max(Math.abs(vx), 1400);
    const target = sign * width() * 1.6;
    const ms = Math.min(420, Math.max(140, (Math.abs(target - x.get()) / speed) * 1000));
    await Promise.all([
      animate(x, target, { duration: (ms / 1000) * timeScale, ease: "easeOut" }),
      animate(y, y.get() + 40, { duration: (ms / 1000) * timeScale }),
    ]);
    onSwipe(items[index], dir);
    x.set(0);
    y.set(0);
    setIndex((i) => i + 1);
    flying.current = false;
  };

  useImperativeHandle(ref, () => ({ swipe: (d) => fly(d, d === "right" ? 1400 : -1400) }));

  const left = items.length - index;
  return (
    <div ref={box} className="relative h-full w-full">
      {Array.from({ length: Math.min(3, left) }, (_, k) => k)
        .reverse()
        .map((k) =>
          k > 0 ? (
            <BackCard key={index + k} depth={k} lift={lift}>
              {render(items[index + k])}
            </BackCard>
          ) : (
            <motion.div
              key={index}
              drag={inScroll ? "x" : true}
              dragMomentum={false}
              onDrag={() => {
                const over = Math.abs(x.get()) > width() * THRESHOLD;
                if (over !== armed.current) {
                  armed.current = over;
                  if (over) haptic("mediumImpact");
                }
              }}
              onDragEnd={(_, info) => {
                const fling = Math.abs(info.velocity.x) > 900 && Math.sign(info.velocity.x) === Math.sign(x.get());
                if (armed.current || fling) fly(x.get() >= 0 ? "right" : "left", info.velocity.x);
                else {
                  animate(x, 0, { ...spring, velocity: info.velocity.x });
                  animate(y, 0, { ...spring, velocity: info.velocity.y });
                }
              }}
              style={{ x, y, rotate, transformOrigin: "50% 160%" }}
              className={`absolute inset-0 cursor-grab select-none active:cursor-grabbing ${inScroll ? "touch-pan-y" : "touch-none"}`}
              role="group"
              aria-roledescription="카드"
            >
              {render(items[index])}
              <motion.span style={{ opacity: like }} className="absolute left-6 top-7 -rotate-[14deg] rounded-[10px] border-[3px] border-[#16C784] px-3 py-0.5 text-[26px] font-black text-[#16C784]" aria-hidden>
                {likeLabel}
              </motion.span>
              <motion.span style={{ opacity: pass }} className="absolute right-6 top-7 rotate-[14deg] rounded-[10px] border-[3px] border-[#F04452] px-3 py-0.5 text-[26px] font-black text-[#F04452]" aria-hidden>
                {passLabel}
              </motion.span>
            </motion.div>
          ),
        )}
    </div>
  );
}) as <T>(p: {
  items: T[];
  render: (item: T) => ReactNode;
  onSwipe: (item: T, dir: "left" | "right") => void;
  likeLabel?: string;
  passLabel?: string;
  inScroll?: boolean;
} & { ref?: React.Ref<DeckHandle> }) => ReactNode;

function BackCard({ depth, lift, children }: { depth: number; lift: ReturnType<typeof useMotionValue<number>>; children: ReactNode }) {
  const d = useTransform(lift, (l) => depth - Math.min(1, l));
  const y = useTransform(d, (v) => 14 * v);
  const scale = useTransform(d, (v) => 1 - 0.05 * v);
  return (
    <motion.div style={{ y, scale }} className="pointer-events-none absolute inset-0" aria-hidden>
      {children}
    </motion.div>
  );
}
