"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/** 누른 자리에서 펼쳐지는 칸. 접힌 내용은 화면에서 빠져 스크린리더도 읽지 않는다. */
export function ExpandableTile({ title, children }: { title: string; children: ReactNode }) {
  const spring = useSpring();
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl bg-white">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          haptic("selectionClick");
          setOpen((x) => !x);
        }}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left text-[15px] font-semibold"
      >
        {title}
        <motion.svg animate={{ rotate: open ? 180 : 0 }} transition={spring} initial={false} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-black/35" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </motion.svg>
      </button>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring} className="overflow-hidden">
              <div className="px-4 pb-[18px] text-[14px] leading-relaxed text-black/60">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
