"use client";

import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useTimeScale } from "@/lib/physics";

/** 곧 나타날 내용과 같은 모양의 자리. globals.css 의 .skeleton 이 빛을 흘린다. */
export function SkeletonBox({ className = "", style, circle }: { className?: string; style?: CSSProperties; circle?: boolean }) {
  const ts = useTimeScale();
  return (
    <div
      aria-hidden
      className={`skeleton ${circle ? "rounded-full" : "rounded-[10px]"} ${className}`}
      style={{ animationDuration: `${1.4 * ts}s`, ...style }}
    />
  );
}

/** 문단 자리. 마지막 줄은 짧게. */
export function SkeletonText({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={`flex flex-col gap-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBox key={i} className="h-3.5 !rounded-full" style={{ width: i === lines - 1 && lines > 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}

/** 로딩 자리 ↔ 실제 내용을 크로스페이드(+살짝 떠오름)로 바꾼다. */
export function SkeletonSwitcher({ loading, skeleton, children }: { loading: boolean; skeleton: ReactNode; children: ReactNode }) {
  const ts = useTimeScale();
  return (
    <div className="relative" aria-busy={loading}>
      <AnimatePresence initial={false} mode="popLayout">
        {loading ? (
          <motion.div key="sk" role="status" aria-label="불러오는 중" exit={{ opacity: 0 }} transition={{ duration: 0.2 * ts }}>
            {skeleton}
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 * ts, ease: [0.215, 0.61, 0.355, 1] }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
