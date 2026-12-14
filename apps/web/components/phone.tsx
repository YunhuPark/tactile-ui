"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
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
  return (
    <ScreenContext.Provider value={{ node, framed }}>
      <div ref={setNode} className="absolute inset-0 isolate flex flex-col overflow-hidden bg-white text-[#191F28]">
        {children}
      </div>
    </ScreenContext.Provider>
  );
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
    <div data-xray={p.xray ? label : undefined} className={className}>
      {children}
    </div>
  );
}
