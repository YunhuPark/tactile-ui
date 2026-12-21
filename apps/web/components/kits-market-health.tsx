"use client";

import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { ParallaxCard } from "@/components/motions/parallax-card";
import { PinchZoom } from "@/components/motions/pinch-zoom";
import { ScrubbingChart, type ChartPoint } from "@/components/motions/scrubbing-chart";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";
import { SpringToggle } from "@/components/motions/spring-toggle";
import { StickyTabSync } from "@/components/motions/sticky-tab-sync";
import { SwipeActionRow } from "@/components/motions/swipe-action-row";

/* ───────────── Local Commerce & Market Kit ───────────── */

type Product = { id: string; title: string; place: string; price: number; emoji: string; bg: string; options: string[] };
const PRODUCTS: Product[] = [
  { id: "chair", title: "원목 의자 2개", place: "역삼동 · 3분 전", price: 35000, emoji: "🪑", bg: "#FFE9D6", options: ["1개만", "2개 모두"] },
  { id: "plant", title: "몬스테라 화분 (중)", place: "논현동 · 12분 전", price: 18000, emoji: "🪴", bg: "#E3F6E8", options: ["화분 포함", "식물만"] },
  { id: "camera", title: "필름 카메라 · 작동 확인", place: "삼성동 · 1시간 전", price: 120000, emoji: "📷", bg: "#E6ECF8", options: ["본체", "본체 + 필름 3롤"] },
  { id: "bike", title: "접이식 자전거", place: "대치동 · 어제", price: 90000, emoji: "🚲", bg: "#FFF2C7", options: ["기본"] },
  { id: "lamp", title: "단스탠드 조명", place: "역삼동 · 어제", price: 15000, emoji: "💡", bg: "#F1E6FF", options: ["전구 색", "주광색"] },
];
const won = (v: number) => `${v.toLocaleString("ko-KR")}원`;

/** 찜이 켜질 때 통통 튀는 하트 (Bouncy 400/18) */
function Heart({ on, size = 20 }: { on: boolean; size?: number }) {
  const ts = useTimeScale() > 1 ? 0.2 : 1;
  return (
    <motion.span
      aria-hidden
      key={on ? "on" : "off"}
      initial={on ? { scale: 0.5 } : false}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 400 * ts * ts, damping: 18 * ts }}
      className="inline-block leading-none"
      style={{ fontSize: size, color: on ? "var(--brand)" : "#B0B8C1" }}
    >
      {on ? "♥" : "♡"}
    </motion.span>
  );
}

function Toast({ text }: { text: string }) {
  return text ? (
    <div role="status" className="absolute inset-x-0 bottom-24 z-50 mx-auto w-fit max-w-[85%] rounded-full bg-black/80 px-4 py-2 text-center text-[13px] text-white">
      {text}
    </div>
  ) : null;
}

export function MarketKit() {
  const list = useRef<HTMLDivElement>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Product | null>(null);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const spring = useSpring();

  const say = (t: string) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2000);
  };
  const toggle = (p: Product) => {
    haptic("lightImpact");
    setLiked((s) => {
      const n = new Set(s);
      if (n.has(p.id)) n.delete(p.id);
      else n.add(p.id);
      return n;
    });
  };

  return (
    <ScreenRoot>
      <div className="bg-white">
        <StatusBar />
      </div>
      <div ref={list} className="no-scrollbar relative flex-1 overflow-y-auto bg-white pb-14">
        <h1 className="px-5 pb-2 pt-3 text-[26px] font-extrabold tracking-tight">역삼동</h1>
        <div className="px-5">
          <XRay label="ParallaxCard">
            <ParallaxCard
              container={list}
              height={160}
              background={
                <div className="relative h-full w-full" style={{ background: "linear-gradient(135deg, #FFB36B, var(--brand))" }}>
                  <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[88px]" aria-hidden>
                    🧺
                  </span>
                </div>
              }
            >
              <div className="flex h-full flex-col justify-end p-5 text-white">
                <div className="text-[22px] font-extrabold">이번 주말 동네 장터</div>
                <div className="text-[14px]">토요일 10시 · 역삼 어린이공원</div>
              </div>
            </ParallaxCard>
          </XRay>
        </div>
        <XRay label="SwipeActionRow" className="mt-2">
          {PRODUCTS.map((p) => (
            <SwipeActionRow
              key={p.id}
              label={`${p.title}, ${won(p.price)}`}
              actions={[
                { label: liked.has(p.id) ? "찜 해제" : "찜", color: "var(--brand)", icon: <span aria-hidden>♥</span>, onAction: () => toggle(p) },
                { label: "채팅", color: "#4E5968", icon: <span aria-hidden>💬</span>, onAction: () => say(`${p.title} 판매자와 채팅을 시작했어요`) },
              ]}
            >
              <button type="button" onClick={() => setOpen(p)} className="flex w-full items-center gap-3.5 bg-white px-5 py-3 text-left">
                <div className="grid size-[84px] shrink-0 place-items-center rounded-[14px] text-[40px]" style={{ background: p.bg }}>
                  {p.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold">{p.title}</div>
                  <div className="text-[13px] text-black/45">{p.place}</div>
                  <div className="mt-1 text-[16px] font-extrabold">{won(p.price)}</div>
                </div>
                <Heart on={liked.has(p.id)} />
              </button>
            </SwipeActionRow>
          ))}
        </XRay>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            key={open.id}
            className="absolute inset-0 z-30 flex flex-col bg-white"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={spring}
          >
            <ProductDetail product={open} liked={liked.has(open.id)} onLike={() => toggle(open)} onBack={() => setOpen(null)} onDone={say} />
          </motion.div>
        )}
      </AnimatePresence>
      <Toast text={toast} />
      <HomeIndicator />
    </ScreenRoot>
  );
}

function ProductDetail({
  product: p,
  liked,
  onLike,
  onBack,
  onDone,
}: {
  product: Product;
  liked: boolean;
  onLike: () => void;
  onBack: () => void;
  onDone: (msg: string) => void;
}) {
  const sheet = useRef<SnappingSheetHandle>(null);
  const timeScale = useTimeScale();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [option, setOption] = useState(p.options[0]);
  const [buying, setBuying] = useState(false);

  const buy = async () => {
    setBuying(true);
    await new Promise((r) => setTimeout(r, 800 * timeScale));
    setBuying(false);
    haptic("heavyImpact");
    await sheet.current?.dismiss();
    onDone(`${p.title} · ${option} 구매를 요청했어요`);
  };

  return (
    <>
      <StatusBar />
      <div className="flex h-12 shrink-0 items-center px-2">
        <button type="button" aria-label="뒤로" onClick={onBack} className="grid size-10 place-items-center text-[22px]">
          ‹
        </button>
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <XRay label="PinchZoom" className="relative aspect-square w-full">
          <PinchZoom label={`${p.title} 사진`}>
            <div className="grid h-full w-full place-items-center text-[150px]" style={{ background: p.bg }}>
              {p.emoji}
            </div>
          </PinchZoom>
        </XRay>
        <div className="px-5 pb-8 pt-5">
          <div className="text-[13px] text-black/45">{p.place}</div>
          <div className="mt-1.5 text-[22px] font-extrabold">{p.title}</div>
          <div className="mt-1.5 text-[20px] font-extrabold">{won(p.price)}</div>
          <p className="mt-4 text-[15px] leading-relaxed text-black/60">
            사진을 두 손가락으로 벌리거나 두 번 눌러 자세히 볼 수 있어요. 직거래는 공개된 장소에서 해 주세요.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t border-black/5 px-3 pb-10 pt-2">
        <button type="button" aria-label={liked ? "찜 해제" : "찜하기"} onClick={onLike} className="grid size-12 place-items-center">
          <Heart on={liked} size={28} />
        </button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            haptic("lightImpact");
            setSheetOpen(true);
          }}
          className="h-[54px] flex-1 rounded-[14px] text-[17px] font-bold text-white"
          style={{ background: "var(--brand)" }}
        >
          옵션 선택
        </motion.button>
      </div>
      {sheetOpen && (
        <XRay label="SnappingSheet" className="absolute inset-0 z-40">
          <SnappingSheet ref={sheet} modal detents={[0.45, 0.85]} onDismiss={() => setSheetOpen(false)}>
            <div className="px-5 pb-8">
              <div className="text-[20px] font-extrabold">옵션 선택</div>
              <div role="radiogroup" aria-label="옵션" className="mt-4 space-y-2.5">
                {p.options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={o === option}
                    onClick={() => {
                      if (o === option) return;
                      haptic("selectionClick");
                      setOption(o);
                    }}
                    className="flex w-full items-center justify-between rounded-[14px] px-4 py-4 text-left text-[16px] font-semibold transition-colors"
                    style={{
                      border: o === option ? "2px solid var(--brand)" : "1px solid #E5E8EB",
                      background: o === option ? "color-mix(in srgb, var(--brand) 6%, white)" : "white",
                    }}
                  >
                    {o}
                    {o === option && <span style={{ color: "var(--brand)" }}>✓</span>}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={buying}
                onClick={buy}
                className="mt-5 grid h-[54px] w-full place-items-center rounded-[14px] text-[17px] font-bold text-white disabled:opacity-80"
                style={{ background: "var(--brand)" }}
              >
                {buying ? <span className="size-5 animate-spin rounded-full border-[2.5px] border-white border-t-transparent" aria-label="구매 요청 중" /> : `${won(p.price)} 구매하기`}
              </button>
            </div>
          </SnappingSheet>
        </XRay>
      )}
    </>
  );
}

/* ───────────── Health & Habit Tracker Kit ───────────── */

const STEPS: ChartPoint[] = [
  { label: "월", value: 6420 },
  { label: "화", value: 8120 },
  { label: "수", value: 5310 },
  { label: "목", value: 10250 },
  { label: "금", value: 7480 },
  { label: "토", value: 12890 },
  { label: "일", value: 9030 },
];
const SLEEP: ChartPoint[] = [
  { label: "월", value: 6.5 },
  { label: "화", value: 7.2 },
  { label: "수", value: 5.8 },
  { label: "목", value: 7.9 },
  { label: "금", value: 6.1 },
  { label: "토", value: 8.4 },
  { label: "일", value: 7.6 },
];
const HABITS = [
  { id: "water", label: "물 8잔 마시기", emoji: "💧" },
  { id: "stretch", label: "아침 스트레칭 10분", emoji: "🧘" },
  { id: "walk", label: "점심 산책", emoji: "🚶" },
  { id: "vitamin", label: "비타민 챙기기", emoji: "💊" },
  { id: "phone", label: "자기 전 휴대폰 내려놓기", emoji: "📵" },
];
const GOAL = 10000;
const comma = (v: number) => Math.round(v).toLocaleString("ko-KR");
const hours = (v: number) => {
  const h = Math.floor(v);
  const m = Math.round((v - h) * 60);
  return m ? `${h}시간 ${m}분` : `${h}시간`;
};

function HealthCard({ title, value, caption, live, children }: { title: string; value: string; caption: string; live?: boolean; children: React.ReactNode }) {
  return (
    <div className="mx-4 mt-3 rounded-[24px] bg-white px-5 pb-4 pt-[18px]">
      <div className="text-[14px] text-black/45">{title}</div>
      <div className="mt-0.5 text-[30px] font-extrabold tabular-nums">{value}</div>
      <div aria-live={live ? "polite" : undefined} className="text-[14px] font-semibold" style={{ color: "var(--brand)" }}>
        {caption}
      </div>
      <div className="mt-3.5">{children}</div>
    </div>
  );
}

/** 습관 완료율 링. Fluid(180/24) 스프링으로 따라간다. */
function HabitRing({ done, total }: { done: number; total: number }) {
  const ts = useTimeScale() > 1 ? 0.2 : 1;
  const t = useMotionValue(done / total);
  const C = 2 * Math.PI * 27;
  const dash = useMotionValue(C * (1 - done / total));
  useEffect(() => {
    const c = animate(t, done / total, { type: "spring", stiffness: 180 * ts * ts, damping: 24 * ts, onUpdate: (v) => dash.set(C * (1 - Math.min(1, v))) });
    return () => c.stop();
  }, [done, total, t, dash, C, ts]);
  return (
    <div role="img" aria-label={`오늘 습관 ${total}개 중 ${done}개 완료`} className="relative size-16">
      <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden>
        <circle cx="32" cy="32" r="27" fill="none" strokeWidth="8" stroke="color-mix(in srgb, var(--brand) 15%, transparent)" />
        <motion.circle cx="32" cy="32" r="27" fill="none" strokeWidth="8" strokeLinecap="round" stroke="var(--brand)" strokeDasharray={C} style={{ strokeDashoffset: dash }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-[14px] font-extrabold" aria-hidden>
        {Math.round((done / total) * 100)}%
      </div>
    </div>
  );
}

export function HealthKit() {
  const [done, setDone] = useState<Set<string>>(new Set(["water"]));
  const [stepI, setStepI] = useState<number | null>(null);
  const [sleepI, setSleepI] = useState<number | null>(null);
  const step = STEPS[stepI ?? STEPS.length - 1];
  const night = SLEEP[sleepI ?? SLEEP.length - 1];
  const all = done.size === HABITS.length;

  const toggle = (id: string, v: boolean) => {
    const n = new Set(done);
    if (v) n.add(id);
    else n.delete(id);
    // 토글 자체는 selectionClick. 마지막 하나를 채운 순간만 크게.
    if (n.size === HABITS.length && !all) haptic("heavyImpact");
    setDone(n);
  };

  return (
    <ScreenRoot>
      <div style={{ background: "#F7F8FA" }}>
        <StatusBar />
      </div>
      <XRay label="StickyTabSync" className="relative flex min-h-0 flex-1 flex-col">
        <StickyTabSync
          className="flex-1 bg-[#F7F8FA]"
          header={
            <div className="flex items-center px-5 pb-2 pt-3">
              <div className="flex-1">
                <h1 className="text-[28px] font-extrabold tracking-tight">요약</h1>
                <div className="text-[14px] text-black/45">이번 주 기록</div>
              </div>
              <HabitRing done={done.size} total={HABITS.length} />
            </div>
          }
          sections={[
            {
              label: "걸음",
              content: (
                <HealthCard
                  title={stepI === null ? "오늘 걸음" : `${step.label}요일 걸음`}
                  value={`${comma(step.value)}걸음`}
                  caption={step.value >= GOAL ? "목표 달성 🎉" : `목표까지 ${comma(GOAL - step.value)}걸음`}
                >
                  <XRay label="ScrubbingChart">
                    <ScrubbingChart points={STEPS} format={(v) => `${comma(v)}걸음`} onScrub={setStepI} label="이번 주 걸음 수" />
                  </XRay>
                </HealthCard>
              ),
            },
            {
              label: "수면",
              content: (
                <HealthCard
                  title={sleepI === null ? "지난밤 수면" : `${night.label}요일 수면`}
                  value={hours(night.value)}
                  caption={night.value >= 7 ? "충분히 잤어요" : "조금 부족해요"}
                >
                  <ScrubbingChart points={SLEEP} format={hours} onScrub={setSleepI} label="이번 주 수면 시간" />
                </HealthCard>
              ),
            },
            {
              label: "습관",
              content: (
                <HealthCard
                  title="오늘의 습관"
                  value={`${done.size} / ${HABITS.length}`}
                  caption={all ? "오늘 습관을 모두 지켰어요 🎉" : `남은 습관 ${HABITS.length - done.size}개`}
                  live
                >
                  {HABITS.map((h) => (
                    <div key={h.id} className="flex items-center gap-3 py-2">
                      <span className="text-[22px]" aria-hidden>
                        {h.emoji}
                      </span>
                      <span className={`flex-1 text-[16px] transition-colors ${done.has(h.id) ? "text-black/40 line-through" : ""}`}>{h.label}</span>
                      <XRay label="SpringToggle">
                        <SpringToggle value={done.has(h.id)} onChange={(v) => toggle(h.id, v)} label={h.label} />
                      </XRay>
                    </div>
                  ))}
                </HealthCard>
              ),
            },
          ]}
        />
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}
