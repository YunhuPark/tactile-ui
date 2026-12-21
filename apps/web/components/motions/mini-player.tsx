"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/**
 * 화면 아래에 붙는 작은 재생 막대. 누르면 같은 자리에서 큰 재생 화면으로 스프링 확장하고, 다시 누르면 접힌다.
 * 재생·멈춤은 lightImpact, 펼침·접힘은 selectionClick. 재생 중에는 아래 막대가 차오른다.
 * 동작 줄이기면 펼침이 순간 전환된다.
 */
export function MiniPlayer({
  title,
  subtitle,
  seconds = 180,
  color = "var(--brand)",
}: {
  title: string;
  subtitle: string;
  /** 한 곡(편) 길이 */
  seconds?: number;
  color?: string;
}) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setAt((x) => (x + 1) % seconds), 1000);
    return () => clearInterval(id);
  }, [playing, seconds]);

  const toggle = () => {
    haptic("lightImpact");
    setPlaying((p) => !p);
  };
  const expand = () => {
    haptic("selectionClick");
    setOpen((o) => !o);
  };
  const t = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const tr = reduce ? { duration: 0 } : spring;
  const playBtn = (big: boolean) => (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      onClick={toggle}
      aria-label={playing ? "멈춤" : "재생"}
      className={`grid shrink-0 place-items-center rounded-full text-white ${big ? "h-16 w-16 text-[24px]" : "h-10 w-10 text-[15px]"}`}
      style={{ background: color }}
    >
      {playing ? "❚❚" : "▶︎"}
    </motion.button>
  );

  const info = {
    type: "button" as const,
    onClick: expand,
    "aria-expanded": open,
    "aria-label": `${title}, ${playing ? "재생 중" : "멈춤"}. 눌러서 ${open ? "접기" : "펼치기"}`,
  };
  const art = (cls: string) => <motion.div layoutId="mini-art" transition={tr} className={cls} style={{ background: `linear-gradient(135deg, ${color}, #1B2A4A)` }} />;

  // 펼치기 버튼과 재생 버튼은 겹치지 않게 나란히 둔다(겹치면 키보드·스크린리더가 안쪽 버튼에 닿지 못한다)
  return (
    <motion.div
      layout
      transition={tr}
      className="relative overflow-hidden bg-white shadow-[0_8px_24px_-10px_rgba(15,23,42,.35)]"
      style={{ borderRadius: open ? 28 : 18 }}
    >
      {open ? (
        <motion.div layout="position" transition={tr} className="flex flex-col items-center px-6 pb-6 pt-5">
          <button {...info} className="flex w-full flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]">
            {art("aspect-square w-full max-w-[220px] rounded-[22px]")}
            <span className="mt-4 text-center text-[19px] font-bold">{title}</span>
            <span className="text-[14px] text-black/45">{subtitle}</span>
          </button>
          <div className="mt-4 w-full">
            <div className="h-1.5 overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full" style={{ width: `${(at / seconds) * 100}%`, background: color }} />
            </div>
            <div className="mt-1 flex justify-between text-[12px] tabular-nums text-black/45">
              <span>{t(at)}</span>
              <span>{t(seconds)}</span>
            </div>
          </div>
          <div className="mt-3">{playBtn(true)}</div>
        </motion.div>
      ) : (
        <motion.div layout="position" transition={tr} className="flex items-center gap-3 p-2.5 pr-3">
          <button {...info} className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]">
            {art("h-11 w-11 shrink-0 rounded-[12px]")}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{title}</span>
              <span className="block truncate text-[13px] text-black/45">{subtitle}</span>
            </span>
          </button>
          {playBtn(false)}
          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/5">
            <div className="h-full" style={{ width: `${(at / seconds) * 100}%`, background: color }} />
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
