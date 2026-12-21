"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { playDemo, type Demo } from "@/lib/demo";
import type { Show } from "@/lib/demos";
import { useScreen } from "@/components/phone";

/** 폰 화면 안에 놓아 두면 demo 를 돌린다. demo 가 null 이 되거나 화면이 사라지면 멈춘다. */
export function DemoPlayer({ demo, onEnd }: { demo?: Demo | null; onEnd?: () => void }) {
  const { node } = useScreen();
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (!node || !demo) return;
    const stop = new AbortController();
    playDemo(node, demo, stop.signal).then((how) => {
      if (stop.signal.aborted) return;
      node.closest<HTMLElement>("[data-stage]")?.setAttribute("data-ended", how);
      end.current?.();
    });
    return () => stop.abort();
  }, [node, demo]);
  return null;
}

export type Playing = Show & {
  /** 어느 버튼을 눌렀는지 */
  key: string;
  text: ReactNode;
  on: boolean;
};

/** 폰 화면 하나를 다루는 상태: 보고 있는 탭, 처음부터 다시 켜기, 기법 시연. area 는 폰이 놓인 칸 */
export function useStage(area: RefObject<HTMLElement | null>, first?: Omit<Playing, "on"> | null) {
  const [run, setRun] = useState(0);
  const [tab, setTab] = useState(first?.tab ?? 0);
  const [now, setNow] = useState<Playing | null>(first ? { ...first, on: !!first.demo } : null);
  /** 좁은 화면에서는 폰이 목록 위에 있으니 거기로 데려간다 */
  const toPhone = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    area.current?.scrollIntoView({ block: "start" });
  };
  return {
    run,
    tab,
    setTab,
    now,
    toPhone,
    /** 그 기법이 있는 화면을 처음 상태로 켜고 시연을 돌린다 */
    play: (x: Omit<Playing, "on">) => {
      setRun((r) => r + 1);
      setTab(x.tab);
      setNow({ ...x, on: !!x.demo });
      toPhone();
    },
    replay: () => {
      if (!now) return;
      setRun((r) => r + 1);
      setTab(now.tab);
      setNow({ ...now, on: !!now.demo });
    },
    /** 손을 떼고 지금 화면에 둔다 */
    stop: () => setNow((n) => n && { ...n, on: false }),
    reset: () => {
      setRun((r) => r + 1);
      setTab(0);
      setNow(null);
    },
  };
}
export type Stage = ReturnType<typeof useStage>;

const pill = "flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[15px] font-bold shadow-sm";

/** 폰 바로 위에 놓는 버튼 줄 */
export function StageBar({ playing, onStop, onReplay, onReset, children }: { playing?: boolean; onStop?: () => void; onReplay?: () => void; onReset?: () => void; children?: ReactNode }) {
  return (
    <div className="z-10 mt-3 flex min-h-11 shrink-0 items-center justify-center gap-2">
      {onReset && (
        <button onClick={onReset} className={`${pill} border border-black/15 bg-white text-[#191F28] hover:bg-black/[.03]`}>
          <span aria-hidden>↺</span> 초기화
        </button>
      )}
      {playing ? (
        <button onClick={onStop} className={`${pill} bg-[#191F28] text-white hover:bg-black`}>
          <span aria-hidden>■</span> 시연 멈추기
        </button>
      ) : (
        onReplay && (
          <button onClick={onReplay} className={`${pill} bg-[#191F28] text-white hover:bg-black`}>
            <span aria-hidden>▶</span> 다시 보기
          </button>
        )
      )}
      {children}
    </div>
  );
}

/** 폰 아래 한 줄: 지금 무엇을 보여 주는지 */
export function StageCaption({ now }: { now: Playing | null }) {
  return (
    <p aria-live="polite" className={`mx-4 mb-4 mt-1 shrink-0 rounded-2xl px-4 py-2.5 text-center text-[15px] font-semibold ${now ? "bg-[#191F28] text-white" : "invisible"}`}>
      {now ? now.text : "·"}
    </p>
  );
}
