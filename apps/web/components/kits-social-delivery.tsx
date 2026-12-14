"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { CardDeck, type DeckHandle } from "@/components/motions/card-deck";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { ContextMenu } from "@/components/motions/context-menu";
import { FloatingPill, type PillContent } from "@/components/motions/floating-pill";
import { MorphingButton } from "@/components/motions/morphing-button";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";

/* ───────────── Social & Discovery Deck Kit ───────────── */

type Profile = { id: string; name: string; age: number; tags: string; emoji: string; bg: string; likesMe: boolean };
const PROFILES: Profile[] = [
  { id: "jiwoo", name: "지우", age: 27, tags: "러닝 · 카페 투어", emoji: "🏃‍♀️", bg: "#FFE3D3", likesMe: true },
  { id: "minjun", name: "민준", age: 29, tags: "보드게임 · 재즈", emoji: "🎷", bg: "#DDE8FF", likesMe: false },
  { id: "seoyeon", name: "서연", age: 26, tags: "사진 · 여행", emoji: "📷", bg: "#E5F8EC", likesMe: true },
  { id: "doyun", name: "도윤", age: 31, tags: "요리 · 캠핑", emoji: "🏕️", bg: "#F1E6FF", likesMe: false },
  { id: "haeun", name: "하은", age: 28, tags: "필라테스 · 전시", emoji: "🎨", bg: "#FFF2C7", likesMe: true },
];

export function SocialKit() {
  const deck = useRef<DeckHandle>(null);
  const confetti = useRef<ConfettiHandle>(null);
  const timeScale = useTimeScale();
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(PROFILES.length);
  const [matches, setMatches] = useState<Profile[]>([]);
  const [banner, setBanner] = useState<Profile | null>(null);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const empty = left === 0;
  // Bouncy & Playful 페르소나 (400/18)
  const s = timeScale > 1 ? 0.2 : 1;
  const bouncy = { type: "spring" as const, stiffness: 400 * s * s, damping: 18 * s };

  const onSwipe = (p: Profile, dir: "left" | "right") => {
    setLeft((x) => x - 1);
    if (dir !== "right" || !p.likesMe) return;
    setMatches((xs) => [p, ...xs]);
    setBanner(p);
    confetti.current?.burst();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setBanner(null), 2600 * timeScale);
  };
  const say = (t: string) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 1600);
  };

  return (
    <ScreenRoot>
      <StatusBar />
      <div className="relative flex min-h-0 flex-1 flex-col pb-10" style={{ background: "#F7F7F9" }}>
        <h1 className="px-5 pb-2 pt-3 text-[28px] font-extrabold tracking-tight">발견</h1>
        <div className="flex h-[84px] shrink-0 items-center gap-3 overflow-x-auto px-5">
          {matches.length === 0 ? (
            <span className="text-[14px] text-black/45">서로 좋아요를 누르면 여기에 모여요</span>
          ) : (
            matches.map((p) => (
              <XRay key={p.id} label="ContextMenu">
                <ContextMenu
                  label={`${p.name} 매칭`}
                  actions={[
                    { label: "메시지 보내기", icon: <span aria-hidden>💬</span>, onSelect: () => say(`${p.name}님과 대화를 시작했어요`) },
                    {
                      label: "매칭 취소",
                      icon: <span aria-hidden>💔</span>,
                      destructive: true,
                      onSelect: () => {
                        haptic("mediumImpact");
                        setMatches((xs) => xs.filter((x) => x.id !== p.id));
                      },
                    },
                  ]}
                >
                  <motion.div layout initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={bouncy} className="flex flex-col items-center">
                    <div className="grid size-14 place-items-center rounded-full border-2 text-[26px]" style={{ background: p.bg, borderColor: "var(--brand)" }}>
                      {p.emoji}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold">{p.name}</div>
                  </motion.div>
                </ContextMenu>
              </XRay>
            ))
          )}
        </div>
        <div className="min-h-0 flex-1 px-5 pt-2">
          {empty ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="text-[40px]">🌙</div>
              <div className="mt-2 text-[17px] font-bold">오늘의 추천을 모두 봤어요</div>
              <button
                type="button"
                className="mt-4 text-[14px] text-black/45 underline"
                onClick={() => {
                  setRound((x) => x + 1);
                  setLeft(PROFILES.length);
                  setMatches([]);
                }}
              >
                다시 해보기
              </button>
            </div>
          ) : (
            <XRay label="SwipeCardDeck" className="h-full">
              <CardDeck
                key={round}
                ref={deck}
                items={PROFILES}
                onSwipe={onSwipe}
                render={(p) => (
                  <div className="flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_8px_24px_rgba(0,0,0,.08)]">
                    <div className="grid flex-1 place-items-center text-[96px]" style={{ background: p.bg }}>
                      {p.emoji}
                    </div>
                    <div className="p-5">
                      <div className="text-[24px] font-extrabold">
                        {p.name} <span className="font-semibold text-black/45">{p.age}</span>
                      </div>
                      <div className="mt-1 text-[15px] text-black/55">{p.tags}</div>
                    </div>
                  </div>
                )}
              />
            </XRay>
          )}
        </div>
        <div className="mt-5 flex justify-center gap-7">
          {(
            [
              ["패스", "✕", "left", "#F04452"],
              ["좋아요", "♥", "right", "var(--brand)"],
            ] as const
          ).map(([label, icon, dir, color]) => (
            <motion.button
              key={dir}
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={bouncy}
              aria-label={label}
              disabled={empty}
              onClick={() => deck.current?.swipe(dir)}
              className="grid h-16 w-16 place-items-center rounded-full bg-white text-[26px] shadow-[0_4px_12px_rgba(0,0,0,.08)] disabled:opacity-30"
              style={{ color }}
            >
              {icon}
            </motion.button>
          ))}
        </div>

        <AnimatePresence>
          {banner && (
            <motion.button
              type="button"
              key={banner.id}
              aria-label="매칭 알림 닫기"
              className="absolute inset-0 z-30 grid place-items-center bg-black/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setBanner(null)}
            >
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                transition={bouncy}
                className="w-[280px] rounded-[28px] bg-white px-6 pb-6 pt-7 text-center"
              >
                <div className="flex items-center justify-center gap-2">
                  <div className="grid size-16 place-items-center rounded-full bg-[#F2F4F6] text-[30px]">🙂</div>
                  <span className="text-[26px]" style={{ color: "var(--brand)" }}>
                    ♥
                  </span>
                  <div className="grid size-16 place-items-center rounded-full text-[30px]" style={{ background: banner.bg }}>
                    {banner.emoji}
                  </div>
                </div>
                <div className="mt-4 text-[24px] font-black" style={{ color: "var(--brand)" }}>
                  서로 좋아요!
                </div>
                <div className="mt-1 text-[15px] text-black/55">{banner.name}님과 매칭됐어요</div>
              </motion.div>
            </motion.button>
          )}
        </AnimatePresence>
        {toast && (
          <div role="status" className="absolute inset-x-0 bottom-28 z-20 mx-auto w-fit rounded-full bg-black/80 px-4 py-2 text-[13px] text-white">
            {toast}
          </div>
        )}
      </div>
      <XRay label="ConfettiBurst">
        <Confetti ref={confetti} />
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Delivery & Live Status Kit ───────────── */

type Stage = "ordered" | "accepted" | "cooking" | "onTheWay" | "arrived";
const STAGES: Stage[] = ["ordered", "accepted", "cooking", "onTheWay", "arrived"];
const STAGE_TITLE: Record<Stage, string> = {
  ordered: "주문 전",
  accepted: "주문 접수",
  cooking: "조리 중",
  onTheWay: "배달 중",
  arrived: "도착했어요",
};
const TRACK: { stage: Stage; progress: number; detail: string }[] = [
  { stage: "accepted", progress: 0.1, detail: "가게에서 주문을 확인했어요" },
  { stage: "cooking", progress: 0.3, detail: "18분 후 도착 예정" },
  { stage: "onTheWay", progress: 0.55, detail: "라이더가 출발했어요 · 9분" },
  { stage: "onTheWay", progress: 0.8, detail: "거의 다 왔어요 · 3분" },
  { stage: "arrived", progress: 1, detail: "맛있게 드세요!" },
];
// 지도 경로(가게 → 집), viewBox 0..100 × 0..100. 시트가 기본 62% 를 덮으므로 위쪽 38% 안에 둔다.
const ROUTE = [
  [16, 10],
  [16, 20],
  [60, 20],
  [60, 30],
  [84, 30],
] as const;

function routeAt(t: number) {
  const seg = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
  let left = seg.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i]) {
      const k = seg[i] === 0 ? 0 : left / seg[i];
      return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * k, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * k];
    }
    left -= seg[i];
  }
  return [...ROUTE[ROUTE.length - 1]];
}

function DeliveryMap({ progress }: { progress: number }) {
  const timeScale = useTimeScale();
  const t = useMotionValue(progress);
  useEffect(() => {
    const c = animate(t, progress, { duration: 0.9 * timeScale, ease: [0.65, 0, 0.35, 1] });
    return () => c.stop();
  }, [progress, t, timeScale]);
  const left = useTransform(t, (v) => `${routeAt(v)[0]}%`);
  const top = useTransform(t, (v) => `${routeAt(v)[1]}%`);
  const pts = ROUTE.map((p) => p.join(",")).join(" ");
  return (
    <div className="absolute inset-0" role="img" aria-label="배달 지도" style={{ background: "#EEF1F4" }}>
      <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <g key={i} stroke="white" strokeWidth="2.2" vectorEffect="non-scaling-stroke">
            <line x1="0" x2="100" y1={i * 15} y2={i * 15} strokeWidth="14" vectorEffect="non-scaling-stroke" />
            <line y1="0" y2="100" x1={i * 20} x2={i * 20} strokeWidth="14" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        <polyline points={pts} fill="none" stroke="var(--brand)" strokeOpacity=".35" strokeWidth="6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {[
        [ROUTE[0], "🍜"],
        [ROUTE[ROUTE.length - 1], "🏠"],
      ].map(([p, e]) => (
        <div
          key={e as string}
          className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[14px] shadow-sm"
          style={{ left: `${(p as readonly number[])[0]}%`, top: `${(p as readonly number[])[1]}%` }}
        >
          {e as string}
        </div>
      ))}
      <motion.div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left, top }}>
        <div className="grid size-10 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--brand) 25%, transparent)" }}>
          <div className="grid size-7 place-items-center rounded-full text-[14px]" style={{ background: "var(--brand)" }}>
            🛵
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function DeliveryKit() {
  const sheet = useRef<SnappingSheetHandle>(null);
  const timeScale = useTimeScale();
  const spring = useSpring();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [status, setStatus] = useState<{ stage: Stage; progress: number; detail: string }>({ stage: "ordered", progress: 0, detail: "" });
  const [pill, setPill] = useState<PillContent | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const ordered = status.stage !== "ordered";

  const track = () => {
    timers.current.forEach(clearTimeout);
    let prev: Stage = "ordered";
    timers.current = TRACK.map((u, i) =>
      setTimeout(() => {
        setStatus(u);
        if (u.stage === "arrived") {
          haptic("heavyImpact");
          setPill({ icon: "🛵", title: STAGE_TITLE.arrived, detail: u.detail, progress: 1, done: true });
          setExpanded(true);
          sheet.current?.snapTo(1);
          timers.current.push(
            setTimeout(() => {
              setPill(null);
              setExpanded(false);
            }, 3000 * timeScale),
          );
          return;
        }
        if (u.stage !== prev) haptic("selectionClick");
        prev = u.stage;
        setPill({ icon: "🛵", title: STAGE_TITLE[u.stage], detail: u.detail, progress: u.progress });
      }, (700 + i * 2000) * timeScale),
    );
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setStatus({ stage: "ordered", progress: 0, detail: "" });
    setPill(null);
    setExpanded(false);
    setRound((x) => x + 1);
  };

  return (
    <ScreenRoot>
      <DeliveryMap progress={["onTheWay", "arrived"].includes(status.stage) ? status.progress : 0} />
      <div className="relative">
        <StatusBar />
      </div>
      <XRay label="FloatingPillHost">
        <FloatingPill content={pill} expanded={expanded} onToggle={() => setExpanded((x) => !x)} />
      </XRay>
      <XRay label="SnappingSheet" className="absolute inset-0 z-40">
        <SnappingSheet key={round} ref={sheet} detents={[0.34, 0.62, 0.9]} initial={1}>
          <div className="px-5 pb-8">
            <div aria-live="polite" className="text-[24px] font-extrabold">
              {ordered ? STAGE_TITLE[status.stage] : "Tactile 분식"}
            </div>
            <div className="mt-1 text-[15px] text-black/55">{ordered ? status.detail : "배달 25~35분 · 배달비 무료"}</div>
            {ordered ? (
              <div className="mt-5 space-y-4">
                {STAGES.slice(1).map((s) => {
                  const on = STAGES.indexOf(s) <= STAGES.indexOf(status.stage);
                  return (
                    <div key={s} className="flex items-center gap-3">
                      <motion.div
                        className="grid size-[26px] place-items-center rounded-full text-[14px] text-white"
                        animate={{ backgroundColor: on ? "var(--brand)" : "#E5E8EB", scale: on ? 1 : 0.9 }}
                        transition={spring}
                      >
                        {on ? "✓" : ""}
                      </motion.div>
                      <span className={`text-[16px] ${s === status.stage ? "font-bold" : ""} ${on ? "" : "text-black/30"}`}>{STAGE_TITLE[s]}</span>
                    </div>
                  );
                })}
                {status.stage === "arrived" && (
                  <button type="button" onClick={reset} className="pt-2 text-[14px] text-black/45 underline">
                    다시 주문해 보기
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="mt-5 space-y-3 text-[16px]">
                  <div>진한 사골 칼국수 × 1</div>
                  <div>고기 왕만두 × 1</div>
                </div>
                <div className="my-5 h-px bg-black/8" />
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-[16px] text-black/55">결제 금액</span>
                  <span className="text-[20px] font-extrabold">18,000원</span>
                </div>
                <XRay label="MorphingActionButton">
                  <MorphingButton
                    label="18,000원 주문하기"
                    successLabel="주문 완료"
                    onPress={async () => {
                      await new Promise((r) => setTimeout(r, 1200 * timeScale));
                      track();
                    }}
                  />
                </XRay>
              </>
            )}
          </div>
        </SnappingSheet>
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}
