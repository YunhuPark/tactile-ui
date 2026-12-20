"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { XRay } from "@/components/phone";
import { ExpandableTile } from "@/components/motions/expandable-tile";
import { ScanFrame } from "@/components/motions/scan-frame";
import { StreamingText } from "@/components/motions/streaming-text";
import { grad, useBox } from "@/components/frames/kit";

/** 카메라 화면 틀: 틀에 맞추고 찍으면 찾은 자리에서 결과가 올라온다(식물·자동차·번역) */

function PlantScene() {
  return (
    <div className="absolute inset-0" style={{ background: grad("#3F4A3C", "#1B2119", 180) }}>
      {[
        [30, 28, 70, -30],
        [52, 22, 80, 20],
        [40, 44, 90, -60],
        [58, 42, 70, 50],
      ].map(([l, t, s, r], j) => (
        <div key={j} className="absolute rounded-[50%_50%_50%_0]" style={{ left: `${l}%`, top: `${t}%`, width: s, height: s * 1.1, background: grad("#4ADE80", "#166534"), transform: `rotate(${r}deg)` }} />
      ))}
      <div className="absolute bottom-[12%] left-1/2 h-[18%] w-[30%] -translate-x-1/2 rounded-b-[24px] bg-[#9A3412]" />
    </div>
  );
}

function CarScene() {
  return (
    <div className="absolute inset-0" style={{ background: grad("#334155", "#0F172A", 180) }}>
      <div className="absolute inset-x-[10%] top-[30%] h-[40%] rounded-[28px] bg-[#E2E8F0]" />
      <div className="absolute left-[16%] top-[36%] size-10 rounded-full bg-[#FDE68A]" />
      <div className="absolute right-[16%] top-[36%] size-10 rounded-full bg-[#FDE68A]" />
      <div className="absolute left-1/2 top-[52%] grid h-[11%] w-[48%] -translate-x-1/2 place-items-center rounded-[6px] border-2 border-black bg-white text-[20px] font-extrabold tracking-wider text-black">12가 3456</div>
    </div>
  );
}

const LINES = [
  { en: "Today's Special", ko: "오늘의 추천", top: 30, size: 22 },
  { en: "Mushroom Risotto", ko: "버섯 리소토", top: 44, size: 16 },
  { en: "Grilled Salmon", ko: "연어 구이", top: 54, size: 16 },
  { en: "Lemon Tart", ko: "레몬 타르트", top: 64, size: 16 },
];

function MenuScene({ found }: { found: boolean }) {
  return (
    <div className="absolute inset-0" style={{ background: grad("#57534E", "#1C1917", 180) }}>
      <div className="absolute inset-x-[16%] top-[22%] h-[56%] rotate-[-2deg] rounded-[8px] bg-[#FAF7F0] shadow-xl" />
      {LINES.map((l, j) => (
        <div key={l.en} className="absolute inset-x-[20%] rotate-[-2deg] text-center" style={{ top: `${l.top}%` }}>
          <AnimatePresence mode="wait" initial={false}>
            {found ? (
              <motion.span key="ko" className="inline-block rounded bg-[#FFF3BF] px-1.5 font-bold text-[#1C1917]" style={{ fontSize: l.size }} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1, transition: { delay: j * 0.12 } }}>
                {l.ko}
              </motion.span>
            ) : (
              <motion.span key="en" className="inline-block font-serif text-[#292524]" style={{ fontSize: l.size }} exit={{ opacity: 0 }}>
                {l.en}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

type Kind = "식물" | "자동차" | "번역";
const CFG: Record<Kind, { hint: string; found: string; color: string }> = {
  식물: { hint: "잎이 틀 안에 들어오게 맞춰 주세요", found: "몬스테라 같아요", color: "#40C057" },
  자동차: { hint: "번호판을 틀에 맞춰 주세요", found: "번호판을 찾았어요", color: "#4DABF7" },
  번역: { hint: "글자를 틀 안에 맞춰 주세요", found: "4줄을 찾았어요", color: "#FCC419" },
};

export function ScanCamera({ id }: { id: string }) {
  const kind = (id in CFG ? id : "식물") as Kind;
  const cfg = CFG[kind];
  const { ref, H } = useBox();
  const [phase, setPhase] = useState<"aim" | "scan" | "found">("aim");
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const shoot = () => {
    if (phase !== "aim") return;
    haptic("lightImpact");
    setPhase("scan");
    timer.current = setTimeout(() => {
      haptic("mediumImpact");
      setPhase("found");
    }, 1300);
  };
  const reset = () => {
    setPhase("aim");
    setOpen(false);
  };
  const scene: ReactNode = kind === "식물" ? <PlantScene /> : kind === "자동차" ? <CarScene /> : <MenuScene found={phase === "found"} />;
  const frameH = Math.max(300, H - 220);
  return (
    <div ref={ref} className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-black text-white">
      <div className="flex justify-between px-4 py-2 text-[14px]">
        <span className="font-semibold">{kind === "식물" ? "식물 찾기" : kind === "자동차" ? "번호판 찾기" : "카메라 번역 · 영어 → 한국어"}</span>
        <span className="opacity-60">⚡ 자동</span>
      </div>
      <div className="px-3">
        <XRay label="ScanFrame">
          <ScanFrame found={phase === "found"} hint={phase === "scan" ? "찾는 중…" : cfg.hint} foundLabel={cfg.found} height={frameH} color={cfg.color}>
            {scene}
          </ScanFrame>
        </XRay>
      </div>
      <div className="mt-auto flex items-center justify-center gap-10 pb-5 pt-4">
        <span className="size-11 rounded-[10px]" style={{ background: grad("#495057", "#212529") }} />
        <motion.button type="button" aria-label="찍기" whileTap={{ scale: 0.88 }} onClick={phase === "found" ? reset : shoot} className="grid size-[74px] place-items-center rounded-full border-4 border-white">
          <motion.span className="size-[58px] rounded-full bg-white" animate={{ scale: phase === "scan" ? 0.7 : 1, background: phase === "found" ? cfg.color : "#fff" }} />
        </motion.button>
        <span className="grid size-11 place-items-center rounded-full bg-white/15 text-[18px]">↻</span>
      </div>
      <AnimatePresence>
        {phase === "found" && (
          <motion.div
            className="absolute inset-x-3 bottom-[110px] z-10"
            initial={{ y: 60, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            {kind === "식물" && (
              <XRay label="ContainerTransform">
                <motion.button
                  type="button"
                  layout
                  onClick={() => {
                    haptic("lightImpact");
                    setOpen((o) => !o);
                  }}
                  className="w-full overflow-hidden rounded-[20px] bg-white text-left text-[#191F28]"
                >
                  <motion.div layout className="flex items-center gap-3 p-3">
                    <span className="size-14 shrink-0 rounded-[12px]" style={{ background: grad("#4ADE80", "#166534") }} />
                    <div className="flex-1">
                      <div className="text-[12px] text-black/45">도감 카드 · 일치율 94%</div>
                      <div className="text-[18px] font-extrabold">몬스테라</div>
                    </div>
                    <span className="text-black/40">{open ? "접기" : "자세히"}</span>
                  </motion.div>
                  {open && (
                    <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-3 gap-2 px-3 pb-3 text-center text-[13px]">
                      {[
                        ["💧", "물", "주 1번"],
                        ["☀️", "빛", "밝은 그늘"],
                        ["🌡️", "온도", "18~27°"],
                      ].map(([e, k, v]) => (
                        <div key={k} className="rounded-[12px] bg-[#F1F8F1] py-2.5">
                          <div className="text-[20px]">{e}</div>
                          <div className="text-black/45">{k}</div>
                          <div className="font-bold">{v}</div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </motion.button>
              </XRay>
            )}
            {kind === "자동차" && (
              <div className="rounded-[20px] bg-white p-3 text-[#191F28]">
                <div className="flex items-center gap-3">
                  <span className="rounded-[8px] border-2 border-black px-2 py-1 text-[16px] font-extrabold">12가 3456</span>
                  <div className="flex-1 text-[14px] font-semibold">흰색 소형 SUV · 2021년식</div>
                </div>
                <div className="mt-2">
                  <XRay label="ExpandableTile">
                    <ExpandableTile title="정비 기록 3건 · 보험 만기 D-42">
                      <ul className="space-y-1 text-[13px] text-black/60">
                        <li>2026.10 엔진오일 교체</li>
                        <li>2026.06 타이어 앞 2개</li>
                        <li>2025.12 정기 점검</li>
                      </ul>
                    </ExpandableTile>
                  </XRay>
                </div>
              </div>
            )}
            {kind === "번역" && (
              <div className="rounded-[20px] bg-white p-4 text-[15px] leading-relaxed text-[#191F28]">
                <div className="mb-1 text-[12px] font-bold text-black/40">번역</div>
                <XRay label="StreamingText">
                  <StreamingText text="오늘의 추천 — 버섯 리소토, 연어 구이, 레몬 타르트. 리소토는 채식 메뉴예요." charsPerSecond={28} />
                </XRay>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
