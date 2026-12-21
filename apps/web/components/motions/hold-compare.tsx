"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";

/**
 * 누르고 있는 동안만 원본(전)을 보여 주고, 손을 떼면 바뀐 모습(후)으로 돌아온다. 누를 때 lightImpact.
 * 키보드는 스페이스를 누르고 있는 동안, 스크린리더는 버튼 하나로 켜고 끈다(aria-pressed).
 * 동작 줄이기면 서서히 바뀌지 않고 바로 바뀐다.
 */
export function HoldCompare({
  before,
  after,
  label,
  beforeLabel = "원본",
  afterLabel = "적용",
  height = 260,
}: {
  before: ReactNode;
  after: ReactNode;
  label: string;
  beforeLabel?: string;
  afterLabel?: string;
  height?: number;
}) {
  const reduce = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const down = (e?: { isPrimary: boolean }) => {
    if (e && !e.isPrimary) return setHolding(false); // 두 번째 손가락이 닿으면 벌려서 확대하려는 것
    if (holding) return;
    haptic("lightImpact");
    setHolding(true);
  };
  const up = () => setHolding(false);
  const dur = reduce ? 0 : 0.18;
  return (
    <button
      type="button"
      aria-pressed={holding}
      aria-label={`${label}. 누르고 있으면 ${beforeLabel}`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      onKeyDown={(e) => {
        if (e.key === " ") {
          e.preventDefault();
          down();
        }
      }}
      onKeyUp={(e) => e.key === " " && up()}
      onClick={(e) => {
        // 스크린리더의 두 번 탭(포인터 없이 오는 클릭)은 켜고 끄기로 쓴다
        if (e.detail === 0) setHolding((h) => !h);
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="relative block w-full touch-none select-none overflow-hidden rounded-[24px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
      style={{ height }}
    >
      <div className="absolute inset-0">{after}</div>
      <AnimatePresence initial={false}>
        {holding && (
          <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur }}>
            {before}
          </motion.div>
        )}
      </AnimatePresence>
      <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[12px] font-semibold text-white">{holding ? beforeLabel : afterLabel}</span>
      {!holding && <span className="absolute inset-x-0 bottom-3 text-center text-[12px] font-medium text-white/90 drop-shadow">누르고 있으면 {beforeLabel}</span>}
    </button>
  );
}
