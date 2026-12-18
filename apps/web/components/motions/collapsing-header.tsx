"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef, type ReactNode, type RefObject } from "react";
import { PullRing, usePullRefresh } from "./rubber-band-refresh";

const EXPANDED = 120;
const COLLAPSED = 52;
const RANGE = EXPANDED - COLLAPSED;

/** 큰 타이틀 → 상단 바 가운데 타이틀로 줄어드는 스크롤 화면. */
export function CollapsingScreen({
  title,
  subtitle,
  background = "#ffffff",
  onRefresh,
  scrollerRef,
  children,
}: {
  title: string;
  subtitle?: string;
  background?: string;
  /** 있으면 맨 위에서 당겨 새로고침할 수 있다 */
  onRefresh?: () => Promise<void>;
  /** 안쪽 요소가 스크롤 위치를 함께 쓸 때(깊이감 있는 카드) */
  scrollerRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const own = useRef<HTMLDivElement>(null);
  const scroller = scrollerRef ?? own;
  const { scrollY } = useScroll({ container: scroller });
  const { pull, refreshing, refreshNow } = usePullRefresh(scroller, onRefresh);
  const p = useTransform(scrollY, [0, RANGE], [0, 1], { clamp: true });
  const height = useTransform(p, [0, 1], [EXPANDED, COLLAPSED]);
  const fontSize = useTransform(p, [0, 1], [30, 17]);
  const left = useTransform(p, [0, 1], ["0%", "50%"]);
  const x = useTransform(p, [0, 1], ["0%", "-50%"]);
  const marginLeft = useTransform(p, [0, 1], [20, 0]);
  const bottom = useTransform(p, [0, 1], [12, 15]);
  const subOpacity = useTransform(p, [0, 0.45], [1, 0]);

  return (
    <div className="relative min-h-0 flex-1">
      {onRefresh && <PullRing pull={pull} refreshing={refreshing} />}
      <motion.header style={{ height, background, y: pull }} className="absolute inset-x-0 top-0 z-20 overflow-hidden">
        <motion.div style={{ left, x, marginLeft, bottom }} className="absolute whitespace-nowrap">
          {subtitle && (
            <motion.div style={{ opacity: subOpacity }} className="mb-0.5 text-[14px] text-black/45">
              {subtitle}
            </motion.div>
          )}
          <motion.h1 style={{ fontSize }} className="font-bold leading-tight tracking-[-0.02em]">
            {title}
          </motion.h1>
        </motion.div>
        <motion.div style={{ opacity: p }} className="absolute inset-x-0 bottom-0 h-px bg-black/10" />
      </motion.header>
      <div
        ref={scroller}
        className={`no-scrollbar absolute inset-0 overflow-y-auto overflow-x-hidden ${onRefresh ? "select-none overscroll-contain" : ""}`}
        style={{ paddingTop: EXPANDED, background }}
      >
        <motion.div style={{ y: pull }}>{children}</motion.div>
      </div>
      {onRefresh && (
        <button type="button" onClick={refreshNow} className="sr-only">
          새로고침
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}
