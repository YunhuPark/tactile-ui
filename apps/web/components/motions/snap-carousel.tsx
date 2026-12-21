"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/** 다음 장이 살짝 보이고 한 장씩 걸리는 가로 카드 */
export function SnapCarousel<T>({
  items,
  keyOf,
  renderItem,
  height = 200,
  gap = 10,
  radius = 24,
  label = "사진",
  peek = 0.88,
}: {
  items: T[];
  keyOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  height?: number;
  gap?: number;
  radius?: number;
  label?: string;
  /** 한 장이 차지하는 너비 비율. 1 보다 작으면 다음 장이 살짝 보인다 */
  peek?: number;
}) {
  const spring = useSpring();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(375);
  const [index, setIndex] = useState(0);
  const now = useRef(0);
  const x = useMotionValue(0);
  const item = width * peek;
  const last = items.length - 1;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth);
      x.set(-now.current * el.clientWidth * peek);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [x, peek]);

  /** 가운데에 온 장이 바뀌는 순간마다 한 번 */
  function mark(i: number) {
    const next = Math.max(0, Math.min(last, i));
    if (next === now.current) return;
    now.current = next;
    setIndex(next);
    haptic("selectionClick");
  }
  function go(i: number, velocity = 0) {
    const next = Math.max(0, Math.min(last, i));
    mark(next);
    animate(x, -next * item, { ...spring, velocity: Math.max(-1500, Math.min(1500, velocity)) });
  }

  const start = useRef(0);
  return (
    <div>
      <div ref={box} className="overflow-hidden" style={{ height }}>
        <motion.div
          drag="x"
          dragDirectionLock
          dragMomentum={false}
          dragConstraints={{ left: -last * item, right: 0 }}
          dragElastic={0.2}
          onDragStart={() => (start.current = Math.round(-x.get() / item))}
          onDrag={() => mark(Math.round(-x.get() / item))}
          onDragEnd={(_, i) => {
            // 빠르게 튕기면 조금만 밀어도 다음 장으로, 한 번에 한 장씩만.
            const flick = i.velocity.x < -400 ? 1 : i.velocity.x > 400 ? -1 : 0;
            const to = flick ? start.current + flick : Math.round(-x.get() / item);
            go(Math.max(start.current - 1, Math.min(start.current + 1, to)), i.velocity.x);
          }}
          className="flex h-full touch-pan-y cursor-grab active:cursor-grabbing"
          style={{ x, paddingLeft: (width - item) / 2, width: "max-content" }}
        >
          {items.map((d, i) => (
            <Slide key={keyOf(d)} x={x} i={i} item={item} gap={gap} radius={radius}>
              {renderItem(d, i)}
            </Slide>
          ))}
        </motion.div>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={items.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${index + 1} / ${items.length}`}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          go(now.current + (e.key === "ArrowRight" ? 1 : -1));
        }}
        className="mx-auto mt-1 flex h-6 w-fit items-center gap-1.5 rounded-full px-3"
      >
        {items.map((d, i) => (
          <Dot key={keyOf(d)} x={x} i={i} item={item} />
        ))}
      </div>
    </div>
  );
}

function Slide({ x, i, item, gap, radius, children }: { x: MotionValue<number>; i: number; item: number; gap: number; radius: number; children: ReactNode }) {
  // 가운데에서 멀어질수록 조금 작아진다.
  const scale = useTransform(x, (v) => 1 - Math.min(1, Math.abs(-v / item - i)) * 0.06);
  return (
    <motion.div className="h-full shrink-0 select-none" style={{ scale, width: item, paddingInline: gap / 2 }}>
      <div className="h-full overflow-hidden" style={{ borderRadius: radius }}>
        {children}
      </div>
    </motion.div>
  );
}

function Dot({ x, i, item }: { x: MotionValue<number>; i: number; item: number }) {
  const near = useTransform(x, (v) => 1 - Math.min(1, Math.abs(-v / item - i)));
  const width = useTransform(near, [0, 1], [6, 20]);
  return (
    <motion.span className="relative block h-1.5 overflow-hidden rounded-full bg-black/15" style={{ width }}>
      <motion.span className="absolute inset-0" style={{ opacity: near, background: "var(--brand)" }} />
    </motion.span>
  );
}
