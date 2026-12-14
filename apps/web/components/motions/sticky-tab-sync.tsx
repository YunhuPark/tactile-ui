"use client";

import { animate, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

export type TabSection = { label: string; content: ReactNode };
const BAR = 48;

/** 스크롤 컨테이너 + 위에 붙는 탭 바. 보이는 섹션에 맞춰 밑줄이 스프링으로 미끄러진다. */
export function StickyTabSync({ sections, header, className = "" }: { sections: TabSection[]; header?: ReactNode; className?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const jumping = useRef(false);
  const spring = useSpring();
  const ts = useTimeScale();

  const select = useCallback((i: number) => {
    if (i === activeRef.current) return;
    activeRef.current = i;
    haptic("selectionClick");
    setActive(i);
  }, []);

  const offsetOf = (i: number) => (refs.current[i]?.offsetTop ?? 0) - BAR;

  const onScroll = () => {
    const el = scroller.current;
    if (!el || jumping.current) return;
    let next = 0;
    sections.forEach((_, i) => {
      if (offsetOf(i) <= el.scrollTop + 1) next = i;
    });
    if (el.scrollTop >= el.scrollHeight - el.clientHeight - 1) next = sections.length - 1;
    select(next);
  };

  const jumpTo = async (i: number) => {
    const el = scroller.current;
    if (!el) return;
    select(i);
    jumping.current = true;
    const to = Math.min(offsetOf(i), el.scrollHeight - el.clientHeight);
    await animate(el.scrollTop, to, {
      duration: 0.42 * ts,
      ease: [0.215, 0.61, 0.355, 1],
      onUpdate: (v) => (el.scrollTop = v),
    });
    jumping.current = false;
  };

  // 선택된 탭이 탭 줄 가운데쯤 오도록.
  useEffect(() => {
    const t = tabs.current[active];
    const s = strip.current;
    if (!t || !s) return;
    const to = Math.max(0, t.offsetLeft + t.offsetWidth / 2 - s.clientWidth / 2);
    animate(s.scrollLeft, to, { duration: 0.3 * ts, ease: "easeOut", onUpdate: (v) => (s.scrollLeft = v) });
  }, [active, ts]);

  return (
    <div ref={scroller} onScroll={onScroll} className={`no-scrollbar relative overflow-y-auto ${className}`}>
      {header}
      <div className="sticky top-0 z-10 border-b border-black/[.08] bg-white">
        <div ref={strip} role="tablist" className="no-scrollbar flex overflow-x-auto px-2" style={{ height: BAR }}>
          {sections.map((s, i) => (
            <button
              key={s.label}
              ref={(n) => {
                tabs.current[i] = n;
              }}
              role="tab"
              type="button"
              aria-selected={i === active}
              onClick={() => jumpTo(i)}
              className="relative shrink-0 px-3.5 text-[15px] transition-colors"
              style={{ color: i === active ? "#191F28" : "#8B95A1", fontWeight: i === active ? 700 : 500 }}
            >
              {s.label}
              {i === active && (
                <motion.span layoutId="tab-underline" transition={spring} className="absolute inset-x-2.5 bottom-0 h-[3px] rounded-full" style={{ background: "var(--brand)" }} />
              )}
            </button>
          ))}
        </div>
      </div>
      {sections.map((s, i) => (
        <section
          key={s.label}
          ref={(n) => {
            refs.current[i] = n;
          }}
          aria-label={s.label}
        >
          {s.content}
        </section>
      ))}
      <div style={{ height: "50%" }} aria-hidden />
    </div>
  );
}
