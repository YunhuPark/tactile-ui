"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type SnappingSheetHandle = { dismiss: () => Promise<void>; snapTo: (i: number) => void };

const FLING = 700; // px/s

export function SnappingSheet({
  detents = [0.3, 0.6, 0.9],
  initial = 0,
  modal = false,
  onDismiss,
  onDetent,
  scroll = false,
  children,
  ref,
}: {
  detents?: number[];
  initial?: number;
  /** 모달: 바깥 탭/아래로 던지기로 닫히고, 열릴 때 아래에서 올라온다. */
  modal?: boolean;
  onDismiss?: () => void;
  onDetent?: (index: number) => void;
  /** 내용이 시트보다 길면 안에서 스크롤한다 */
  scroll?: boolean;
  children: ReactNode;
  ref?: Ref<SnappingSheetHandle>;
}) {
  const spring = useSpring();
  const wrap = useRef<HTMLDivElement>(null);
  const [H, setH] = useState(0);
  const y = useMotionValue(10_000); // 시트 top 오프셋(px)
  const index = useRef(initial);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const top = (d: number) => H * (1 - d);
  const maxD = detents[detents.length - 1];

  useEffect(() => {
    if (!H) return;
    const target = H * (1 - detents[index.current]);
    if (modal && y.get() >= H) {
      // 여는 버튼이 이미 lightImpact 를 냈으므로 여기서는 울리지 않는다(같은 순간 1회 원칙).
      animate(y, target, spring);
    } else y.set(target);
    // H 가 바뀔 때만 재배치
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H]);

  function snapTo(i: number, velocity = 0) {
    const changed = i !== index.current;
    index.current = i;
    if (changed) onDetent?.(i);
    animate(y, top(detents[i]), { ...spring, velocity }).then(() => {
      if (changed) haptic("selectionClick");
    });
  }

  async function dismiss(velocity = 0) {
    await animate(y, H, { ...spring, velocity });
    onDismiss?.();
  }

  useImperativeHandle(ref, () => ({ dismiss: () => dismiss(), snapTo: (i) => snapTo(i) }));

  function onDragEnd(velocityY: number) {
    const vel = -velocityY; // 위쪽이 +
    const cur = 1 - y.get() / H;
    let target: number;
    if (vel > FLING) {
      target = detents.findIndex((d) => d > cur + 0.02);
      if (target < 0) target = detents.length - 1;
    } else if (vel < -FLING) {
      target = detents.findLastIndex((d) => d < cur - 0.02);
      if (target < 0) {
        if (modal) return void dismiss(velocityY);
        target = 0;
      }
    } else {
      target = detents.reduce((best, d, i) => (Math.abs(d - cur) < Math.abs(detents[best] - cur) ? i : best), 0);
      if (modal && cur < detents[0] * 0.55) return void dismiss(velocityY);
    }
    snapTo(target, velocityY);
  }

  // 60% 위로 올라갈 때만 어둡게(상시 시트) / 모달은 열린 정도에 비례
  const scrim = useTransform(y, (v) => {
    if (!H) return 0;
    const d = 1 - v / H;
    if (modal) return Math.min(1, Math.max(0, d / detents[0])) * 0.35;
    return Math.min(1, Math.max(0, (d - 0.6) / 0.3)) * 0.4;
  });

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      <motion.div
        style={{ opacity: scrim }}
        className={`absolute inset-0 bg-black ${modal ? "pointer-events-auto" : ""}`}
        onClick={() => (modal ? dismiss() : snapTo(0))}
      />
      {H > 0 && (
        <motion.div
          drag="y"
          dragConstraints={{ top: top(maxD), bottom: modal ? H : top(detents[0]) }}
          dragElastic={0.16}
          dragMomentum={false}
          onDragEnd={(_, info) => onDragEnd(info.velocity.y)}
          style={{ y, height: H * maxD + 60 }}
          className="pointer-events-auto absolute inset-x-0 top-0 touch-none rounded-t-[24px] bg-white shadow-[0_-10px_40px_rgba(0,0,0,.14)]"
        >
          <div className="flex justify-center py-2.5">
            <div className="h-[5px] w-9 rounded-full bg-black/15" />
          </div>
          {scroll ? <SheetScroll height={H * detents[initial] - 25}>{children}</SheetScroll> : children}
        </motion.div>
      )}
    </div>
  );
}

/** 시트 안 스크롤. 넘칠 때만 끌기를 가져가고, 넘치지 않으면 어디를 끌어도 시트가 움직인다. */
function SheetScroll({ height, children }: { height: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const down = (e: PointerEvent) => {
      if (el.scrollHeight <= el.clientHeight + 1) return;
      // 슬라이더·바퀴·밀기 버튼·글 칸은 제 손짓을 직접 받는다
      for (let t = e.target as Element | null; t && t !== el; t = t.parentElement) {
        if (/none|pan-y/.test(getComputedStyle(t).touchAction) || t.matches("input, textarea")) return;
      }
      e.stopPropagation(); // 시트를 끌지 않는다
      if (e.pointerType !== "mouse" || e.button !== 0) return; // 손가락은 브라우저가 스크롤한다
      const y0 = e.clientY;
      const s0 = el.scrollTop;
      const move = (m: PointerEvent) => (el.scrollTop = s0 - (m.clientY - y0));
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    el.addEventListener("pointerdown", down);
    return () => el.removeEventListener("pointerdown", down);
  }, []);
  return (
    <div ref={box} className="no-scrollbar overflow-y-auto overscroll-contain pb-6" style={{ maxHeight: height, touchAction: "pan-y" }}>
      {children}
    </div>
  );
}
