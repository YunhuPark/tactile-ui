"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

const TRIGGER = 72;
const MAX = 140;
/** 고무줄 곡선: 처음엔 손가락을 거의 따라오다 MAX 에 점근 */
const rubber = (raw: number) => (1 - 1 / (raw / MAX + 1)) * MAX; // 약 150px 당기면 임계점(72)

/** 스크롤 영역의 당김을 듣는다. onRefresh 가 없으면 아무 일도 하지 않는다. */
export function usePullRefresh(scroller: RefObject<HTMLDivElement | null>, onRefresh?: () => Promise<void>) {
  const spring = useSpring();
  const timeScale = useTimeScale();
  const pull = useMotionValue(0);
  const [refreshing, setRefreshing] = useState(false);
  const drag = useRef<{ y: number; scale: number } | null>(null);
  const armed = useRef(false);

  // 최신 상태를 이벤트 핸들러(네이티브 touch 리스너)에서 읽기 위한 ref
  const live = useRef({ refreshing, spring, onRefresh, timeScale });
  useEffect(() => {
    live.current = { refreshing, spring, onRefresh, timeScale };
  });

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;

    const begin = (y: number) => {
      if (!live.current.onRefresh || live.current.refreshing || el.scrollTop > 0) return;
      // 폰 목업이 CSS 로 축소돼 있으면 손가락 이동량을 원래 크기로 환산한다.
      drag.current = { y, scale: el.getBoundingClientRect().height / el.offsetHeight || 1 };
    };
    const move = (y: number, e: Event) => {
      const d = drag.current;
      if (!d) return;
      const raw = (y - d.y) / d.scale;
      if (raw <= 0) {
        pull.set(0);
        return;
      }
      if (e.cancelable) e.preventDefault();
      const shown = rubber(raw);
      pull.set(shown);
      const over = shown >= TRIGGER;
      if (over && !armed.current) haptic("mediumImpact");
      armed.current = over;
    };
    const end = async () => {
      if (!drag.current) return;
      drag.current = null;
      const { spring, onRefresh } = live.current;
      if (pull.get() >= TRIGGER) {
        armed.current = false;
        setRefreshing(true);
        animate(pull, TRIGGER, spring);
        try {
          await onRefresh?.();
        } finally {
          haptic("lightImpact");
          setRefreshing(false);
          animate(pull, 0, spring);
        }
      } else {
        armed.current = false;
        animate(pull, 0, spring);
      }
    };

    const ts = (e: TouchEvent) => begin(e.touches[0].clientY);
    const tm = (e: TouchEvent) => move(e.touches[0].clientY, e);
    const md = (e: PointerEvent) => e.pointerType === "mouse" && begin(e.clientY);
    const mm = (e: PointerEvent) => e.pointerType === "mouse" && move(e.clientY, e);
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("pointerdown", md);
    window.addEventListener("pointermove", mm);
    window.addEventListener("pointerup", end);
    return () => {
      el.removeEventListener("touchstart", ts);
      el.removeEventListener("touchmove", tm);
      el.removeEventListener("touchend", end);
      el.removeEventListener("pointerdown", md);
      window.removeEventListener("pointermove", mm);
      window.removeEventListener("pointerup", end);
    };
  }, [pull, scroller]);

  async function refreshNow() {
    if (refreshing || !onRefresh) return;
    setRefreshing(true);
    animate(pull, TRIGGER, spring);
    try {
      await onRefresh();
    } finally {
      haptic("lightImpact");
      setRefreshing(false);
      animate(pull, 0, spring);
    }
  }

  return { pull, refreshing, refreshNow };
}

/** 당긴 만큼 그려지는 동그라미 */
export function PullRing({ pull, refreshing }: { pull: MotionValue<number>; refreshing: boolean }) {
  const timeScale = useTimeScale();
  const progress = useTransform(pull, [0, TRIGGER], [0, 1], { clamp: true });
  const arc = useTransform(progress, (p) => p * 0.9);
  const spinningArc = useMotionValue(0.8);
  const turn = useTransform(progress, (p) => p * 180);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-30 grid place-items-center"
      style={{ height: pull, opacity: progress }}
    >
      <motion.svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        style={{ rotate: refreshing ? undefined : turn }}
        animate={refreshing ? { rotate: 360 } : undefined}
        transition={refreshing ? { repeat: Infinity, ease: "linear", duration: 0.8 * timeScale } : undefined}
      >
        <motion.circle
          cx="13"
          cy="13"
          r="11"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2.8"
          strokeLinecap="round"
          style={{ pathLength: refreshing ? spinningArc : arc, rotate: -90, originX: "50%", originY: "50%" }}
        />
      </motion.svg>
    </motion.div>
  );
}

export function RubberBandRefresh({
  onRefresh,
  children,
  className,
}: {
  onRefresh: () => Promise<void>;
  children: ReactNode;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const { pull, refreshing, refreshNow } = usePullRefresh(scroller, onRefresh);
  return (
    <div className={`relative min-h-0 flex-1 ${className ?? ""}`}>
      <PullRing pull={pull} refreshing={refreshing} />
      <div
        ref={scroller}
        className="no-scrollbar h-full select-none overflow-y-auto"
        style={{ overscrollBehavior: "contain" }}
      >
        <motion.div style={{ y: pull }}>{children}</motion.div>
      </div>
      <button type="button" onClick={refreshNow} className="sr-only">
        새로고침
      </button>
    </div>
  );
}
