"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

type Undo = { id: number; message: string; onUndo: () => void };

/** 되돌리기 알림의 상태. show 를 부르면 4초 동안 뜬다. */
export function useUndo(duration = 4000) {
  const timeScale = useTimeScale();
  const [undo, setUndo] = useState<Undo | null>(null);
  const n = useRef(0);
  const hide = useCallback(() => setUndo(null), []);
  const stay = duration * timeScale;
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(hide, stay);
    return () => clearTimeout(t);
  }, [undo, stay, hide]);
  const show = (message: string, onUndo: () => void) => setUndo({ id: ++n.current, message, onUndo });
  return { undo, show, hide, stay };
}

/** 아래에서 올라와 남은 시간을 보여 주는 되돌리기 알림. 가장 가까운 relative 상자 아래쪽에 뜬다. */
export function UndoSnackbar({ state: { undo, hide, stay }, bottom = 12 }: { state: ReturnType<typeof useUndo>; bottom?: number }) {
  const spring = useSpring();
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 bottom-0 z-40 overflow-hidden px-3 pt-4" style={{ paddingBottom: bottom }}>
      <AnimatePresence>
        {undo && (
          <motion.div
            key="undo"
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={spring}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 1 }}
            onDragEnd={(_, i) => {
              if (i.velocity.y > 300 || i.offset.y > 28) hide();
            }}
            className="pointer-events-auto relative flex h-14 touch-none items-center overflow-hidden rounded-2xl bg-[#191F28] pl-[18px] pr-1.5 text-white shadow-[0_8px_24px_rgba(0,0,0,.2)]"
          >
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{undo.message}</span>
            <button
              type="button"
              onClick={() => {
                haptic("mediumImpact");
                hide();
                undo.onUndo();
              }}
              className="h-12 min-w-[72px] shrink-0 px-3 text-[15px] font-bold"
              style={{ color: "color-mix(in srgb, var(--brand) 55%, white)" }}
            >
              되돌리기
            </button>
            <motion.span
              key={undo.id}
              aria-hidden
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: stay / 1000, ease: "linear" }}
              className="absolute inset-x-0 bottom-0 h-[3px] origin-left"
              style={{ background: "color-mix(in srgb, var(--brand) 55%, white)" }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
