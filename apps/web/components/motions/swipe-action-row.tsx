"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type SwipeAction = { label: string; color: string; icon: ReactNode; onAction: () => void };

const ACTION_W = 76;
const FULL = 0.6;
/** 손을 뗄 때 속도를 스프링에 넘기되, 과도한 오버슈트를 막기 위해 제한 */
const clampV = (v: number) => Math.max(-1500, Math.min(1500, v));

export function SwipeActionRow({
  children,
  actions,
  fullSwipe = true,
  label,
}: {
  children: ReactNode;
  actions: SwipeAction[];
  fullSwipe?: boolean;
  /** 스크린리더용 행 설명 */
  label: string;
}) {
  const spring = useSpring();
  const row = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(343);
  const [full, setFull] = useState(false);
  const armed = useRef(false);
  const dragged = useRef(false);
  const x = useMotionValue(0);
  const open = -ACTION_W * actions.length;
  const reveal = useTransform(x, (v) => Math.min(width, Math.max(0, -v)));

  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function run(a: SwipeAction) {
    haptic("heavyImpact");
    a.onAction();
  }

  function close() {
    setFull(false);
    animate(x, 0, spring);
  }

  return (
    <div ref={row} className="relative overflow-hidden" aria-label={label} role="group">
      <motion.div className="absolute inset-y-0 right-0 flex" style={{ width: reveal }}>
        {actions.map((a, i) => (
          <button
            key={a.label}
            type="button"
            onClick={() => {
              run(a);
              close();
            }}
            className="flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden text-[12px] font-semibold text-white focus:outline-none"
            style={{
              background: a.color,
              flexBasis: 0,
              flexGrow: full && i > 0 ? 0 : 1,
              transition: "flex-grow .16s ease-out",
            }}
          >
            {a.icon}
            <span className="whitespace-nowrap">{a.label}</span>
          </button>
        ))}
      </motion.div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: fullSwipe ? -width : open, right: 0 }}
        dragElastic={{ left: fullSwipe ? 0 : 0.25, right: 0.2 }}
        dragMomentum={false}
        onPointerDownCapture={() => (dragged.current = false)}
        onDragStart={() => (dragged.current = true)}
        // 민 직후나 열린 채로 누른 클릭이 안쪽 카드까지 눌러 버리지 않게 막는다.
        onClickCapture={(e) => {
          if (!dragged.current && x.get() === 0) return;
          e.stopPropagation();
          if (!dragged.current) close();
        }}
        onDrag={() => {
          if (!fullSwipe) return;
          const over = -x.get() >= width * FULL;
          if (over !== armed.current) {
            armed.current = over;
            setFull(over);
            if (over) haptic("mediumImpact");
          }
        }}
        onDragEnd={(_, info) => {
          if (fullSwipe && armed.current) {
            armed.current = false;
            animate(x, -width, { ...spring, velocity: clampV(info.velocity.x) });
            run(actions[0]);
            return;
          }
          const v = info.velocity.x;
          const shouldOpen = v < -400 || (v <= 400 && x.get() < open / 2);
          animate(x, shouldOpen ? open : 0, { ...spring, velocity: clampV(v) });
        }}
        style={{ x }}
        className="relative touch-pan-y bg-white"
      >
        {children}
      </motion.div>
      {/* 키보드·스크린리더 대체 수단 */}
      <div className="sr-only">
        {actions.map((a) => (
          <button key={a.label} type="button" onClick={() => run(a)}>
            {label} {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
