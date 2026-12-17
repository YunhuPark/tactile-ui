"use client";

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type IntroPage = { art: ReactNode; title: string; text: string };

/** 처음 켰을 때 앱을 소개하는 몇 장. 그림이 글보다 늦게 따라와 깊이가 생긴다. 화면 전체를 덮는 자리 안에 놓는다. */
export function OnboardingIntro({ pages, onDone, startLabel = "시작하기" }: { pages: IntroPage[]; onDone: () => void; startLabel?: string }) {
  const spring = useSpring();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(375);
  const [page, setPage] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const now = useRef(0);
  const x = useMotionValue(0);
  const last = pages.length - 1;
  const at = useTransform(x, (v) => -v / width);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth);
      x.set(-now.current * el.clientWidth);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [x]);

  function go(i: number, velocity = 0) {
    const next = Math.max(0, Math.min(last, i));
    if (next !== now.current) {
      now.current = next;
      setPage(next);
      haptic("selectionClick");
    }
    animate(x, -next * width, { ...spring, velocity: Math.max(-1500, Math.min(1500, velocity)) });
  }
  const leave = () => {
    haptic("mediumImpact");
    setLeaving(true);
  };

  return (
    <motion.div
      ref={box}
      role="group"
      aria-label="앱 소개"
      className="absolute inset-0 z-[56] flex flex-col overflow-hidden bg-white"
      initial={false}
      animate={leaving ? { opacity: 0, scale: 1.06 } : { opacity: 1, scale: 1 }}
      transition={spring}
      onAnimationComplete={() => leaving && onDone()}
      style={{ pointerEvents: leaving ? "none" : undefined }}
    >
      <div className="flex h-[102px] shrink-0 items-end justify-end px-3">
        {page < last && (
          <button type="button" onClick={leave} className="h-11 px-3 text-[15px] font-medium text-black/45">
            건너뛰기
          </button>
        )}
      </div>
      <motion.div
        drag="x"
        dragMomentum={false}
        dragConstraints={{ left: -last * width, right: 0 }}
        dragElastic={0.2}
        onDragEnd={(_, i) => {
          const flick = i.velocity.x < -400 || i.offset.x < -width / 3 ? 1 : i.velocity.x > 400 || i.offset.x > width / 3 ? -1 : 0;
          go(now.current + flick, i.velocity.x);
        }}
        className="flex min-h-0 flex-1 cursor-grab touch-pan-y select-none active:cursor-grabbing"
        style={{ x, width: width * pages.length }}
      >
        {pages.map((p, i) => (
          <Page key={i} page={p} i={i} at={at} width={width} hidden={i !== page} />
        ))}
      </motion.div>
      <div className="mb-6 flex justify-center gap-1.5" role="img" aria-label={`${pages.length}장 중 ${page + 1}번째`}>
        {pages.map((p, i) => (
          <Dot key={i} at={at} i={i} />
        ))}
      </div>
      <div className="px-5 pb-12">
        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => (page < last ? go(page + 1) : leave())} className="h-14 w-full overflow-hidden rounded-[18px] bg-[var(--brand)] text-[17px] font-bold text-white">
          <motion.span key={String(page === last)} initial={{ y: 18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="block">
            {page < last ? "다음" : startLabel}
          </motion.span>
        </motion.button>
      </div>
    </motion.div>
  );
}

function Page({ page, i, at, width, hidden }: { page: IntroPage; i: number; at: MotionValue<number>; width: number; hidden: boolean }) {
  const far = useTransform(at, (v) => i - v); // 0 = 지금 보는 장, 1 = 오른쪽 장
  const artX = useTransform(far, (f) => f * width * 0.4);
  const scale = useTransform(far, (f) => 1 - Math.min(1, Math.abs(f)) * 0.3);
  const opacity = useTransform(far, (f) => 1 - Math.min(1, Math.abs(f) * 1.4));
  return (
    <div aria-hidden={hidden} className="flex shrink-0 flex-col items-center justify-center px-8 text-center" style={{ width }}>
      <motion.div style={{ x: artX, scale }}>{page.art}</motion.div>
      <motion.div style={{ opacity }}>
        <h2 className="mt-10 text-balance break-keep text-[26px] font-bold leading-snug tracking-tight">{page.title}</h2>
        <p className="mt-3 text-balance break-keep text-[16px] leading-relaxed text-black/55">{page.text}</p>
      </motion.div>
    </div>
  );
}

function Dot({ at, i }: { at: MotionValue<number>; i: number }) {
  const near = useTransform(at, (v) => 1 - Math.min(1, Math.abs(v - i)));
  const width = useTransform(near, [0, 1], [6, 22]);
  return (
    <motion.span className="relative block h-1.5 overflow-hidden rounded-full bg-black/15" style={{ width }}>
      <motion.span className="absolute inset-0" style={{ opacity: near, background: "var(--brand)" }} />
    </motion.span>
  );
}
