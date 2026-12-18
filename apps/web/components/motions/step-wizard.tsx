"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type WizardStep = {
  title: string;
  content: ReactNode;
  /** false 면 '다음'이 눌리지 않는다(아직 고르지 않음 등) */
  ready?: boolean;
};

/**
 * 한 화면에 한 질문. 위 진행 막대가 스프링으로 차오르고, 질문은 옆으로 밀려 바뀐다
 * (앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서). 단계가 바뀔 때 selectionClick.
 * 마지막 단계에는 '다음' 대신 finish(보통 확정 버튼)를 둔다.
 */
export function StepWizard({
  steps,
  finish,
  color = "var(--brand)",
}: {
  steps: WizardStep[];
  finish: ReactNode;
  color?: string;
}) {
  const spring = useSpring();
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const last = steps.length - 1;
  const go = (to: number) => {
    if (to < 0 || to > last || to === i) return;
    haptic("selectionClick");
    setDir(to > i ? 1 : -1);
    setI(to);
  };
  const step = steps[i];

  return (
    <div>
      <div className="flex items-center gap-3">
        <div
          className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-black/[.08]"
          role="progressbar"
          aria-label="진행"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={i + 1}
        >
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: color }}
            initial={false}
            animate={{ width: `${((i + 1) / steps.length) * 100}%` }}
            transition={spring}
          />
        </div>
        <span className="text-[13px] font-semibold tabular-nums text-black/45">
          {i + 1}/{steps.length}
        </span>
      </div>
      <div className="relative mt-4 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            variants={{
              in: (d: number) => ({ x: `${d * 100}%`, opacity: 0 }),
              at: { x: 0, opacity: 1 },
              out: (d: number) => ({ x: `${d * -100}%`, opacity: 0 }),
            }}
            initial="in"
            animate="at"
            exit="out"
            transition={spring}
          >
            <div className="text-[20px] font-bold leading-snug" aria-live="polite">
              {step.title}
            </div>
            <div className="mt-3">{step.content}</div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-6 flex items-center gap-2">
        {i > 0 && (
          <button
            type="button"
            onClick={() => go(i - 1)}
            className="h-12 rounded-[14px] bg-black/[.05] px-5 text-[15px] font-semibold"
          >
            이전
          </button>
        )}
        <div className="flex-1">
          {i < last ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={step.ready === false}
              onClick={() => go(i + 1)}
              className="h-12 w-full rounded-[14px] text-[15px] font-bold text-white disabled:opacity-40"
              style={{ background: color }}
            >
              다음
            </motion.button>
          ) : (
            finish
          )}
        </div>
      </div>
    </div>
  );
}
