"use client";

import { motion } from "motion/react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type PillContent = { icon: string; title: string; detail?: string; progress?: number; done?: boolean };

/** 화면 위쪽에 떠 있는 알약. 크기는 스프링(400/26)으로 모핑된다. */
export function FloatingPill({
  content,
  expanded,
  onToggle,
}: {
  content: PillContent | null;
  expanded: boolean;
  onToggle: () => void;
}) {
  const s = useTimeScale() > 1 ? 0.2 : 1;
  const spring = { type: "spring" as const, stiffness: 400 * s * s, damping: 26 * s };
  const size = !content ? { width: 80, height: 30 } : expanded ? { width: 340, height: 96 } : { width: 210, height: 38 };
  const label = content ? [content.title, content.detail].filter(Boolean).join(", ") : "";

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[52px] z-40 flex justify-center">
      <motion.button
        type="button"
        aria-live="polite"
        aria-expanded={expanded}
        aria-label={label}
        tabIndex={content ? 0 : -1}
        onClick={() => {
          haptic("lightImpact");
          onToggle();
        }}
        initial={false}
        animate={{ ...size, opacity: content ? 1 : 0, borderRadius: Math.min(size.height / 2, 28) }}
        transition={{ ...spring, opacity: { duration: 0.16 } }}
        className="pointer-events-auto overflow-hidden bg-black px-3.5 text-left text-white"
        style={{ pointerEvents: content ? "auto" : "none" }}
      >
        {content &&
          (expanded ? (
            <motion.div key="open" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }} className="w-[312px]">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-full text-[18px]" style={{ background: "color-mix(in srgb, var(--brand) 22%, transparent)" }}>
                  {content.done ? "✓" : content.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-bold">{content.title}</div>
                  {content.detail && <div className="truncate text-[13px] text-white/60">{content.detail}</div>}
                </div>
              </div>
              {content.progress !== undefined && (
                <div className="mt-2.5 h-[5px] overflow-hidden rounded-full bg-white/25">
                  <motion.div className="h-full rounded-full" style={{ background: "var(--brand)" }} animate={{ width: `${content.progress * 100}%` }} transition={{ duration: 0.4 }} />
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="compact" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex w-[182px] items-center gap-2">
              <span className="text-[15px]">{content.done ? "✅" : content.icon}</span>
              <span className="flex-1 truncate text-[13px] font-semibold">{content.title}</span>
              {content.progress !== undefined && !content.done && (
                <svg width="16" height="16" viewBox="0 0 20 20" className="-rotate-90" aria-hidden>
                  <circle cx="10" cy="10" r="8" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="3" />
                  <motion.circle cx="10" cy="10" r="8" fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" animate={{ pathLength: content.progress }} />
                </svg>
              )}
            </motion.div>
          ))}
      </motion.button>
    </div>
  );
}
