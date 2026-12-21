"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePhysics } from "@/lib/physics";

type ScreenCtx = { node: HTMLElement | null; framed: boolean };
const ScreenContext = createContext<ScreenCtx>({ node: null, framed: true });
export const useScreen = () => useContext(ScreenContext);

/** false 면 실기기 프리뷰: 가짜 상태바 대신 safe-area 를 쓴다. */
export const FramedContext = createContext(true);

/** 앱 화면의 루트. 오버레이(Hero 상세, 시트)가 이 노드로 포털된다. */
export function ScreenRoot({ children }: { children: ReactNode }) {
  const framed = useContext(FramedContext);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  useMouseSwipeScroll(node);
  return (
    <ScreenContext.Provider value={{ node, framed }}>
      <div ref={setNode} className="absolute inset-0 isolate flex flex-col overflow-hidden bg-white text-[#191F28]">
        {children}
      </div>
    </ScreenContext.Provider>
  );
}

/**
 * 마우스로도 옆으로 넘기는 줄(카드 줄, 칩 줄)을 끌어 넘기게 한다. 폰에선 손가락이 하는 일을
 * 웹 데모에서도 똑같이 느끼게. 제 손짓을 직접 받는 부품(touch-action 이 none·pan-y)은 건드리지 않는다.
 */
function useMouseSwipeScroll(root: HTMLElement | null) {
  useEffect(() => {
    if (!root) return;
    const scroller = (t: Element | null) => {
      for (let el = t; el && el !== root; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (cs.touchAction === "none" || cs.touchAction === "pan-y") return null;
        if (el.matches("input, textarea, select, [contenteditable]")) return null;
        if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 1) return el as HTMLElement;
      }
      return null;
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      const el = scroller(e.target as Element);
      if (!el) return;
      const x0 = e.clientX;
      const s0 = el.scrollLeft;
      let moved = false;
      const move = (m: PointerEvent) => {
        const dx = m.clientX - x0;
        if (!moved) {
          if (Math.abs(dx) < 6) return;
          moved = true;
          el.style.scrollSnapType = "none";
          el.style.scrollBehavior = "auto";
          root.style.userSelect = "none";
          getSelection()?.removeAllRanges();
        }
        el.scrollLeft = s0 - dx;
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        if (!moved) return;
        el.style.scrollSnapType = "";
        el.style.scrollBehavior = "";
        root.style.userSelect = "";
        // 끌고 놓은 자리의 카드가 눌린 걸로 치지 않는다
        const eat = (c: MouseEvent) => {
          c.stopPropagation();
          c.preventDefault();
        };
        window.addEventListener("click", eat, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", eat, { capture: true }), 0);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    root.addEventListener("pointerdown", down);
    return () => root.removeEventListener("pointerdown", down);
  }, [root]);
}

export function StatusBar({ dark = false }: { dark?: boolean }) {
  const { framed } = useScreen();
  if (!framed) return <div style={{ height: "env(safe-area-inset-top)" }} className="shrink-0" />;
  return (
    <div
      className={`relative z-30 flex h-[50px] shrink-0 items-end justify-between px-8 pb-2 text-[15px] font-semibold ${dark ? "text-white" : ""}`}
    >
      <span>9:41</span>
      <span className="flex items-center gap-1.5 text-[13px]">
        5G
        <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden>
          <rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="16" height="8" rx="1.5" fill="currentColor" />
          <rect x="22.5" y="4" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4" />
        </svg>
      </span>
    </div>
  );
}

export function HomeIndicator() {
  const { framed } = useScreen();
  if (!framed) return <div style={{ height: "env(safe-area-inset-bottom)" }} className="shrink-0" />;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 z-[60] flex justify-center">
      <div className="h-[5px] w-[134px] rounded-full bg-black/80" />
    </div>
  );
}

export const PHONE_W = 375;
export const PHONE_H = 812;

export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative rounded-[58px] bg-[#0b0d10] p-[12px] shadow-[0_40px_80px_-20px_rgba(15,23,42,.45),inset_0_0_0_2px_#2a2e35]"
      style={{ width: PHONE_W + 24, height: PHONE_H + 24 }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[46px] bg-white">
        <div className="pointer-events-none absolute left-1/2 top-[11px] z-[70] h-[34px] w-[118px] -translate-x-1/2 rounded-full bg-black" />
        {children}
      </div>
    </div>
  );
}

/** X-Ray 모드에서 모션 부품의 경계와 이름을 보여준다. */
export function XRay({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  const { p } = usePhysics();
  return (
    <div data-part={label} data-xray={p.xray ? label : undefined} className={className}>
      {children}
    </div>
  );
}
