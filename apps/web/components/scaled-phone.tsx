"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { HAPTIC_COLOR, type HapticType } from "@/lib/haptics";
import { PHONE_H, PHONE_W, PhoneFrame } from "@/components/phone";

/** 남은 공간에 맞춰 폰 목업을 축소하고, 드래그 좌표를 같은 배율로 보정한다. */
/** quiet: 햅틱 알림을 띄우지 않는다(비교용 Before 화면처럼 햅틱이 없어야 하는 자리). */
export function ScaledPhone({ children, quiet }: { children: ReactNode; quiet?: boolean }) {
  const area = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.8);
  // 크기를 재기 전에 화면을 그리면, 맞춰지는 동안 안의 목록이 미끄러져 보인다.
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const s = Math.min(1, (el.clientHeight - 24) / (PHONE_H + 24), (el.clientWidth - 40) / (PHONE_W + 24));
      setScale(Math.max(0.4, s));
      setReady(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={area} className="relative flex min-h-0 w-full flex-1 items-center justify-center">
      {!quiet && <HapticToast />}
      <div style={{ width: (PHONE_W + 24) * scale, height: (PHONE_H + 24) * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          {/* 목업이 scale 로 축소돼 있으므로 드래그 좌표를 같은 배율로 보정해 1:1 손맛을 유지 */}
          <MotionConfig transformPagePoint={(pt) => ({ x: pt.x / scale, y: pt.y / scale })}>
            <PhoneFrame>{ready && children}</PhoneFrame>
          </MotionConfig>
        </div>
      </div>
    </div>
  );
}

// 진동 종류를 처음 보는 사람도 알아듣게. (코드 이름은 개발자용 설명에 있다)
const HAPTIC_KO: Record<HapticType, string> = {
  selectionClick: "진동 · 톡",
  lightImpact: "진동 · 가볍게",
  mediumImpact: "진동 · 보통",
  heavyImpact: "진동 · 강하게",
};

/** 데스크톱에서는 진동 대신 어떤 햅틱이 울렸는지 보여준다. */
function HapticToast() {
  const [events, setEvents] = useState<{ k: number; type: HapticType }[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    const on = (e: Event) => {
      const type = (e as CustomEvent<HapticType>).detail;
      const k = ++seq.current;
      setEvents((ev) => [...ev.slice(-2), { k, type }]);
      setTimeout(() => setEvents((ev) => ev.filter((x) => x.k !== k)), 1100);
    };
    window.addEventListener("tactile-haptic", on);
    return () => window.removeEventListener("tactile-haptic", on);
  }, []);
  return (
    <div className="pointer-events-none absolute right-6 top-4 z-10 flex flex-col items-end gap-1.5">
      <AnimatePresence>
        {events.map((e) => (
          <motion.div
            key={e.k}
            initial={{ opacity: 0, y: -6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold shadow-md"
          >
            <span className="size-2 rounded-full" style={{ background: HAPTIC_COLOR[e.type] }} />
            {HAPTIC_KO[e.type]}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
