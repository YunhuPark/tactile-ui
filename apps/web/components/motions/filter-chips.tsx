"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/** 여러 개를 함께 켤 수 있는 필터 버튼. 켜면 체크가 밀고 들어오며 옆 버튼이 비켜선다. 아무것도 안 켜면 '전체'. */
export function FilterChips({
  labels,
  selected,
  onChange,
  allLabel = "전체",
  inset = 16,
}: {
  labels: string[];
  selected: number[];
  onChange: (next: number[]) => void;
  allLabel?: string;
  /** 줄 양끝 여백 */
  inset?: number;
}) {
  const toggle = (i: number) => onChange(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort((a, b) => a - b));
  return (
    <div role="group" aria-label="필터" className="no-scrollbar flex overflow-x-auto" style={{ paddingInline: inset - 4 }}>
      <Chip label={allLabel} on={selected.length === 0} check={false} onTap={() => selected.length > 0 && onChange([])} />
      {labels.map((l, i) => (
        <Chip key={l} label={l} on={selected.includes(i)} check onTap={() => toggle(i)} />
      ))}
    </div>
  );
}

function Chip({ label, on, check, onTap }: { label: string; on: boolean; check: boolean; onTap: () => void }) {
  const spring = useSpring();
  return (
    // 보이는 높이는 36px, 손가락이 닿는 높이는 44px
    <button
      type="button"
      aria-pressed={on}
      onClick={() => {
        haptic("selectionClick");
        onTap();
      }}
      className="group h-11 shrink-0 px-1"
    >
      <span
        className="flex h-9 items-center rounded-full px-3.5 text-[14px] font-semibold transition-[background-color,color,scale] duration-150 group-active:scale-95"
        style={on ? { background: "var(--brand)", color: "white" } : { background: "white", color: "#4E5968" }}
      >
        {check && (
          <motion.span initial={false} animate={{ width: on ? 20 : 0, opacity: on ? 1 : 0 }} transition={spring} className="inline-flex overflow-hidden" aria-hidden>
            <motion.svg initial={false} animate={{ scale: on ? 1 : 0.3 }} transition={spring} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </motion.svg>
          </motion.span>
        )}
        {label}
      </span>
    </button>
  );
}

/** 고른 필터(trigger)가 바뀔 때마다 새 결과가 아래에서 살짝 떠오르며 자리 잡는다. */
export function FilterFade({ trigger, children }: { trigger: string; children: ReactNode }) {
  const spring = useSpring();
  const y = useMotionValue(0);
  const opacity = useMotionValue(1);
  const last = useRef(trigger);
  useEffect(() => {
    if (last.current === trigger) return;
    last.current = trigger;
    y.set(14);
    opacity.set(0);
    animate(y, 0, spring);
    animate(opacity, 1, spring);
  }, [trigger, spring, y, opacity]);
  return <motion.div style={{ y, opacity }}>{children}</motion.div>;
}
