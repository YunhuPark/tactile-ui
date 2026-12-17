"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

const PAD = 4;
const HEIGHT = 48;
const SEG_H = HEIGHT - PAD * 2;

/**
 * 끈적하게 늘어나는 선택 탭. 인디케이터의 앞쪽 가장자리는 빠르게, 뒤쪽은 늦게 따라와
 * 이동 중에 늘어나고 가운데 목이 가늘어졌다가 끊어지듯 안착한다.
 * 목은 트랙 색 타원 두 개로 위·아래를 파내어 근사한다(Flutter·RN 템플릿과 같은 물리값).
 */
export function GooeySegmented({
  labels,
  selected,
  onChange,
  trackColor = "#EFF1F4",
  segmentRefs,
}: {
  labels: string[];
  selected: number;
  onChange: (next: number) => void;
  /** 트랙(바탕 줄) 색. 목을 파내는 타원도 이 색이라 실제 바탕과 같아야 한다 */
  trackColor?: string;
  /** 칸마다 짚을 때 칸 버튼을 담아 주는 자리(labels 와 같은 순서). 안내 말풍선처럼 칸 위치를 잴 때 쓴다 */
  segmentRefs?: { current: (HTMLButtonElement | null)[] };
}) {
  const spring = useSpring();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // 인디케이터의 두 가장자리 위치(칸 단위). 쉴 때는 오른쪽 - 왼쪽 = 1.
  const left = useMotionValue(selected);
  const right = useMotionValue(selected + 1);
  const first = useRef(true);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    setWidth(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // 앞쪽은 뻣뻣하게(빠르게), 뒤쪽은 느슨하게(늦게). Flutter·RN 판과 같은 비율.
    const lead = { ...spring, stiffness: spring.stiffness * 1.8, damping: spring.damping * 0.95 };
    const trail = { ...spring, stiffness: spring.stiffness * 0.5, damping: spring.damping * 0.85 };
    const movingRight = selected + 0.5 >= (left.get() + right.get()) / 2;
    const a = animate(left, selected, movingRight ? trail : lead);
    const b = animate(right, selected + 1, movingRight ? lead : trail);
    return () => {
      a.stop();
      b.stop();
    };
  }, [selected, spring, left, right]);

  const segW = width > 0 ? (width - PAD * 2) / labels.length : 0;
  const stretch = useTransform(() => right.get() - left.get()); // 1 = 쉴 때, 그 이상 = 늘어남
  const center = useTransform(() => (left.get() + right.get()) / 2);
  const indLeft = useTransform(() => PAD + left.get() * segW);
  const indWidth = useTransform(() => stretch.get() * segW);
  const indTop = useTransform(() => PAD + Math.min(1, Math.max(0, stretch.get() - 1)) * 3);
  const indHeight = useTransform(() => SEG_H - Math.min(1, Math.max(0, stretch.get() - 1)) * 6);
  const neckH = useTransform(() => Math.min(1, Math.max(0, stretch.get() - 1)) * SEG_H * 0.6);
  const neckW = useTransform(() => stretch.get() * segW * 0.62);
  const neckLeft = useTransform(() => PAD + center.get() * segW - neckW.get() / 2);
  const neckTopY = useTransform(() => PAD - neckH.get() / 2);
  const neckBottomY = useTransform(() => HEIGHT - PAD - neckH.get() / 2);

  const select = (i: number) => {
    if (i === selected) return; // 같은 탭 다시 누름: 콜백도 햅틱도 없다
    haptic("selectionClick");
    onChange(i);
  };

  return (
    <div
      ref={box}
      role="tablist"
      className="relative flex rounded-full"
      style={{ height: HEIGHT, padding: PAD, background: trackColor }}
    >
      {segW > 0 && (
        <>
          <motion.div
            aria-hidden
            className="absolute rounded-full"
            style={{ left: indLeft, width: indWidth, top: indTop, height: indHeight, background: "var(--brand)" }}
          />
          {/* 목 파내기: 위·아래 가운데를 트랙 색 타원으로 덮어 오목한 허리를 만든다 */}
          <motion.div aria-hidden className="pointer-events-none absolute rounded-full" style={{ left: neckLeft, width: neckW, height: neckH, top: neckTopY, background: trackColor }} />
          <motion.div aria-hidden className="pointer-events-none absolute rounded-full" style={{ left: neckLeft, width: neckW, height: neckH, top: neckBottomY, background: trackColor }} />
        </>
      )}
      {labels.map((label, i) => (
        <button
          key={label}
          ref={(el) => {
            if (segmentRefs) segmentRefs.current[i] = el;
          }}
          type="button"
          role="tab"
          aria-selected={i === selected}
          onClick={() => select(i)}
          className="relative flex flex-1 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
          style={{ minHeight: SEG_H }}
        >
          <GooeyLabel label={label} index={i} center={center} selected={i === selected} />
        </button>
      ))}
    </div>
  );
}

function GooeyLabel({ label, index, center, selected }: { label: string; index: number; center: MotionValue<number>; selected: boolean }) {
  // 인디케이터가 덮은 만큼만 흰 글자로 — 이동 중에도 읽힌다.
  // 선택 상태는 굵기로도 구분해 색만으로 알리지 않는다.
  // 스프링이 안착 근처에서 멈춰도 순백이 되도록, 중심 거리 0.1칸 이내
  // 구간은 흰색으로 스냅한다(Flutter·RN 템플릿과 같은 기준).
  const color = useTransform(
    center,
    [index + 0.15, index + 0.4, index + 0.6, index + 0.85],
    ["#4E5968", "#FFFFFF", "#FFFFFF", "#4E5968"],
  );
  return (
    <motion.span className="truncate text-[14px]" style={{ color, fontWeight: selected ? 700 : 600 }}>
      {label}
    </motion.span>
  );
}
