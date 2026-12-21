"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import type { ItemId } from "@/lib/catalog";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { CollapsingScreen, Skeleton } from "@/components/motions/collapsing-header";
import { HeroTxList, signed, type Tx } from "@/components/motions/hero-cards";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";
import { MorphingButton } from "@/components/motions/morphing-button";
import { RubberBandRefresh } from "@/components/motions/rubber-band-refresh";
import { SpringToggle } from "@/components/motions/spring-toggle";
import { SwipeActionRow } from "@/components/motions/swipe-action-row";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { HapticSlider, HapticStepper } from "@/components/motions/haptic-slider";
import { ScrubbingChart } from "@/components/motions/scrubbing-chart";
import { PinInput, type PinInputHandle } from "@/components/motions/tactile-keypad";
import { CardDeck, type DeckHandle } from "@/components/motions/card-deck";
import { ContextMenu } from "@/components/motions/context-menu";
import { FloatingPill, type PillContent } from "@/components/motions/floating-pill";
import { MagneticFab } from "@/components/motions/magnetic-fab";
import { SkeletonBox, SkeletonSwitcher, SkeletonText } from "@/components/motions/skeleton-shimmer";
import { ContainerTransform } from "@/components/motions/container-transform";
import { StickyTabSync } from "@/components/motions/sticky-tab-sync";
import { PinchZoom } from "@/components/motions/pinch-zoom";
import { ScrollytellingBento } from "@/components/motions/scrollytelling-bento";
import { ParallaxCard } from "@/components/motions/parallax-card";
import { StackedCardModal } from "@/components/motions/stacked-card-modal";
import { CoachMark, type CoachStep } from "@/components/motions/coach-mark";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { FilterChips, FilterFade } from "@/components/motions/filter-chips";
import { OnboardingIntro, type IntroPage } from "@/components/motions/onboarding-intro";
import { WheelPicker } from "@/components/motions/wheel-picker";
import { ExpandableTile } from "@/components/motions/expandable-tile";
import { ReorderList, moveItem } from "@/components/motions/reorder-list";
import { ShakeField, type ShakeFieldHandle } from "@/components/motions/shake-field";
import { SnapCarousel } from "@/components/motions/snap-carousel";
import { UndoSnackbar, useUndo } from "@/components/motions/undo-snackbar";
import { GooeySegmented } from "@/components/motions/gooey-segmented";
import { FanCardStack } from "@/components/motions/fan-card-stack";
import { ProgressRing } from "@/components/motions/progress-ring";
import { LiveTracker } from "@/components/motions/live-tracker";
import { StepWizard } from "@/components/motions/step-wizard";
import { FlipCard } from "@/components/motions/flip-card";
import { StreamingText } from "@/components/motions/streaming-text";
import { ValueFlash } from "@/components/motions/value-flash";
import { BreathingCircle } from "@/components/motions/breathing-circle";
import { FloatingHearts } from "@/components/motions/floating-hearts";
import { MiniPlayer } from "@/components/motions/mini-player";
import { DragPin } from "@/components/motions/drag-pin";
import { ScanFrame } from "@/components/motions/scan-frame";
import { HoldCompare } from "@/components/motions/hold-compare";
import { PageTurn } from "@/components/motions/page-turn";
import { DeliveryKit, SocialKit } from "@/components/kits-social-delivery";
import { HealthKit, MarketKit } from "@/components/kits-market-health";
import { AiKit, MediaKit } from "@/components/kits-media-ai";

const BG = "#F2F4F6";

const TXS: Tx[] = [
  { id: 1, name: "모퉁이카페 역삼점", amount: -6500, date: "오늘 08:12", emoji: "☕" },
  { id: 2, name: "월급", amount: 3200000, date: "12월 10일", emoji: "💰" },
  { id: 3, name: "한빛마트", amount: -42800, date: "12월 9일", emoji: "📦" },
  { id: 4, name: "김하늘", amount: -30000, date: "12월 8일", emoji: "🙂" },
  { id: 5, name: "골목편의점", amount: -3200, date: "12월 8일", emoji: "🏪" },
  { id: 6, name: "무비플러스", amount: -17000, date: "12월 7일", emoji: "🎬" },
];

export function Press({ children, onClick, primary, colors }: { children: React.ReactNode; onClick: () => void; primary?: boolean; colors?: { bg: string; ink: string } }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={() => {
        haptic("lightImpact");
        onClick();
      }}
      className="h-12 flex-1 rounded-[14px] text-[15px] font-bold"
      style={
        colors
          ? { background: colors.bg, color: colors.ink }
          : primary
          ? { background: "var(--brand)", color: "white" }
          : { background: "color-mix(in srgb, var(--brand) 10%, white)", color: "var(--brand)" }
      }
    >
      {children}
    </motion.button>
  );
}

/* ───────────── Starter Kit: Fintech & Wallet ───────────── */

function FintechKit() {
  const [balance, setBalance] = useState(1284500);
  const [loading, setLoading] = useState(true);
  const [txs, setTxs] = useState(TXS);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <ScreenRoot>
      <div className="shrink-0" style={{ background: BG }}>
        <StatusBar />
      </div>
      <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
        <CollapsingScreen title="내 자산" subtitle="Tactile 뱅크" background={BG}>
          <div className="px-4 pb-8">
            <div className="rounded-[24px] bg-white p-5">
              <div className="text-[14px] text-black/50">입출금 통장</div>
              <XRay label="RollingCounter" className="mt-1.5 min-h-[40px]">
                {loading ? (
                  <Skeleton className="h-9 w-52" />
                ) : (
                  <RollingCounter value={balance} suffix="원" className="text-[30px] font-extrabold tracking-[-0.02em]" />
                )}
              </XRay>
              <div className="mt-4 flex gap-2">
                <Press primary onClick={() => setSending(true)}>
                  송금
                </Press>
                <Press onClick={() => setBalance((b) => b + 50000)}>채우기 +5만</Press>
              </div>
            </div>
            <h2 className="mb-2 mt-6 px-1 text-[17px] font-bold">최근 내역</h2>
            <XRay label="HeroCard">
              {loading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white p-4">
                      <Skeleton className="size-10 rounded-full" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-14" />
                      </div>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>
              ) : (
                <HeroTxList txs={txs} />
              )}
            </XRay>
          </div>
        </CollapsingScreen>
      </XRay>
      <nav className="relative z-10 flex h-[84px] shrink-0 border-t border-black/5 bg-white/95 pb-6 backdrop-blur">
        {[
          ["홈", "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"],
          ["혜택", "M4 8h16v4H4zM6 12v8h12v-8M12 8v12M12 8c-2-4-6-3-5-1s5 1 5 1zm0 0c2-4 6-3 5-1s-5 1-5 1z"],
          ["전체", "M4 6h16M4 12h16M4 18h16"],
        ].map(([label, d], i) => (
          <button
            key={label}
            onClick={() => {
              if (i !== tab) haptic("selectionClick");
              setTab(i);
            }}
            className="flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium"
            style={{ color: i === tab ? "var(--brand)" : "rgba(0,0,0,.35)" }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d={d} />
            </svg>
            {label}
          </button>
        ))}
      </nav>
      {sending && (
        <SendSheet
          onClose={() => setSending(false)}
          onSent={(amount) => {
            setBalance((b) => b - amount);
            setTxs((t) => [{ id: Date.now(), name: "김하늘", amount: -amount, date: "방금", emoji: "🙂" }, ...t]);
          }}
        />
      )}
      <HomeIndicator />
    </ScreenRoot>
  );
}

function SendSheet({ onClose, onSent }: { onClose: () => void; onSent: (amount: number) => void }) {
  const [amount, setAmount] = useState(30000);
  const sheet = useRef<SnappingSheetHandle>(null);
  return (
    <XRay label="SnappingSheet" className="absolute inset-0 z-40">
      <SnappingSheet ref={sheet} modal detents={[0.55, 0.9]} onDismiss={onClose}>
        <div className="flex flex-col px-5 pt-1">
          <div className="text-[15px] text-black/50">김하늘님에게</div>
          <RollingCounter value={amount} suffix="원" className="mt-1 text-[34px] font-extrabold tracking-tight" />
          <div className="mt-4 flex gap-2">
            {[10000, 50000, 100000].map((s) => (
              <motion.button
                key={s}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  haptic("selectionClick");
                  setAmount((a) => a + s);
                }}
                className="rounded-full bg-black/[.05] px-3.5 py-2 text-[14px] font-semibold"
              >
                +{s / 10000}만
              </motion.button>
            ))}
          </div>
          <XRay label="SlideToAct" className="mt-8">
            <SlideToAct
              label="밀어서 송금하기"
              doneLabel="송금 완료"
              onComplete={async () => {
                await new Promise((r) => setTimeout(r, 450));
                onSent(amount);
                await sheet.current?.dismiss();
              }}
            />
          </XRay>
        </div>
      </SnappingSheet>
    </XRay>
  );
}

/* ───────────── 개별 모션 데모 ───────────── */

function RollingDemo() {
  const [v, setV] = useState(1284500);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col items-center justify-center px-6" style={{ background: BG }}>
        <div className="text-[15px] text-black/50">총 자산</div>
        <XRay label="RollingCounter" className="mt-2">
          <RollingCounter value={v} suffix="원" className="text-[40px] font-extrabold tracking-[-0.02em]" />
        </XRay>
        <div className="mt-10 grid w-full grid-cols-2 gap-2">
          <Press primary onClick={() => setV((x) => x + 1000)}>+1,000</Press>
          <Press onClick={() => setV((x) => Math.max(0, x - 50000))}>−50,000</Press>
          <Press onClick={() => setV((x) => x + 12345)}>+12,345</Press>
          <Press onClick={() => setV(Math.floor(Math.random() * 99_999_999))}>랜덤</Press>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function SlideDemo() {
  const [k, setK] = useState(0);
  const [paid, setPaid] = useState(false);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col px-5 pb-12" style={{ background: BG }}>
        <div className="mt-16 rounded-[24px] bg-white p-6 text-center">
          <div className="text-[15px] text-black/50">결제 금액</div>
          <div className="mt-1 text-[32px] font-extrabold">12,900원</div>
          <div className="mt-1 text-[14px] text-black/40">Tactile 커피 · 아이스 라떼 외 1</div>
        </div>
        <div className="flex-1" />
        {paid && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => {
              setPaid(false);
              setK((x) => x + 1);
            }}
            className="mb-4 text-[14px] text-black/45 underline"
          >
            다시 해보기
          </motion.button>
        )}
        <XRay label="SlideToAct">
          <SlideToAct key={k} label="밀어서 결제하기" doneLabel="결제 완료" onComplete={() => setPaid(true)} />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function SheetDemo() {
  const [detent, setDetent] = useState(0);
  return (
    <ScreenRoot>
      <div className="absolute inset-0 bg-[#E8EEF5]">
        <svg className="absolute inset-0 h-full w-full opacity-60" aria-hidden>
          <defs>
            <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M44 0H0v44" fill="none" stroke="#cfd8e3" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <path d="M40 700 C 120 520, 240 560, 300 380 S 330 200, 200 120" fill="none" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 10" />
          <circle cx="200" cy="120" r="10" fill="var(--brand)" />
        </svg>
      </div>
      <div className="relative">
        <StatusBar />
      </div>
      <div className="relative mx-4 mt-2 rounded-2xl bg-white/90 px-4 py-3 text-[14px] font-semibold shadow-sm backdrop-blur">
        현재 스냅: {["30%", "60%", "90%"][detent]}
      </div>
      <XRay label="SnappingSheet" className="absolute inset-0 z-40">
        <SnappingSheet onDetent={setDetent}>
          <div className="px-5">
            <div className="text-[19px] font-bold">배달 중 · 12분 후 도착</div>
            <div className="mt-1 text-[14px] text-black/45">라이더가 가게에서 출발했어요</div>
            <div className="mt-5 space-y-3">
              {["주문 접수", "조리 중", "배달 출발", "도착 예정"].map((s, i) => (
                <div key={s} className="flex items-center gap-3">
                  <div
                    className="size-3 rounded-full"
                    style={{ background: i < 3 ? "var(--brand)" : "rgba(0,0,0,.12)" }}
                  />
                  <div className="text-[15px]">{s}</div>
                </div>
              ))}
            </div>
          </div>
        </SnappingSheet>
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function HeaderDemo() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1400);
    return () => clearTimeout(t);
  }, []);
  return (
    <ScreenRoot>
      <StatusBar />
      <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
        <CollapsingScreen title="설정" subtitle="Tactile 계정">
          <div className="divide-y divide-black/5 px-5 pb-10">
            {Array.from({ length: 22 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 py-3.5">
                {loading ? (
                  <>
                    <Skeleton className="size-8 rounded-[10px]" />
                    <Skeleton className="h-3.5 w-40" />
                  </>
                ) : (
                  <>
                    <div
                      className="size-8 rounded-[10px]"
                      style={{ background: `color-mix(in srgb, var(--brand) ${20 + ((i * 13) % 60)}%, white)` }}
                    />
                    <div className="text-[15px]">설정 항목 {i + 1}</div>
                  </>
                )}
              </div>
            ))}
          </div>
        </CollapsingScreen>
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function HeroDemo() {
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-10" style={{ background: BG }}>
        <h1 className="px-1 pb-3 pt-3 text-[28px] font-bold tracking-tight">거래 내역</h1>
        <XRay label="HeroCard">
          <HeroTxList txs={TXS} />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Phase 3 · 묶음 1 ───────────── */

const NOTICES = [
  { id: 1, from: "하늘뱅크", text: "12월 이자 1,284원이 들어왔어요", time: "방금", emoji: "🏦" },
  { id: 2, from: "한빛마트", text: "주문하신 상품이 배송을 시작했어요", time: "10분 전", emoji: "📦" },
  { id: 3, from: "김하늘", text: "점심값 12,000원 보냈어요", time: "1시간 전", emoji: "🙂" },
  { id: 4, from: "카드", text: "이번 달 카드값이 확정됐어요", time: "어제", emoji: "💳" },
  { id: 5, from: "보안", text: "새 기기에서 로그인했어요", time: "어제", emoji: "🔐" },
];

const Icon = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function SwipeDemo() {
  const [items, setItems] = useState(NOTICES);
  const [archived, setArchived] = useState(0);
  const remove = (id: number) => setItems((xs) => xs.filter((x) => x.id !== id));
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto pb-10" style={{ background: BG }}>
        <h1 className="px-5 pb-3 pt-3 text-[28px] font-bold tracking-tight">알림</h1>
        <XRay label="SwipeActionRow">
          <div className="mx-4 overflow-hidden rounded-[20px] bg-white">
            {items.map((n, i) => (
              <motion.div key={n.id} layout exit={{ height: 0 }}>
                <SwipeActionRow
                  label={`${n.from} 알림`}
                  actions={[
                    { label: "삭제", color: "#F04452", icon: <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />, onAction: () => remove(n.id) },
                    {
                      label: "보관",
                      color: "#8B95A1",
                      icon: <Icon d="M3 5h18v4H3zM5 9v10h14V9M10 13h4" />,
                      onAction: () => {
                        setArchived((x) => x + 1);
                        remove(n.id);
                      },
                    },
                  ]}
                >
                  <div className={`flex items-center gap-3 px-4 py-3.5 ${i > 0 ? "border-t border-black/5" : ""}`}>
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F2F4F6] text-[18px]">{n.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] text-black/45">{n.from}</div>
                      <div className="truncate text-[15px] font-semibold">{n.text}</div>
                    </div>
                    <div className="shrink-0 text-[12px] text-black/35">{n.time}</div>
                  </div>
                </SwipeActionRow>
              </motion.div>
            ))}
            {items.length === 0 && <div className="py-12 text-center text-[14px] text-black/40">알림을 모두 정리했어요</div>}
          </div>
        </XRay>
        <div className="mt-4 flex items-center justify-between px-6 text-[13px] text-black/45">
          <span>보관함 {archived}개</span>
          {items.length < NOTICES.length && (
            <button
              type="button"
              className="underline"
              onClick={() => {
                setItems(NOTICES);
                setArchived(0);
              }}
            >
              다시 해보기
            </button>
          )}
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function MorphDemo() {
  const [fail, setFail] = useState(false);
  const [k, setK] = useState(0);
  const failRef = useRef(fail);
  useEffect(() => {
    failRef.current = fail;
  }, [fail]);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col px-5 pb-12" style={{ background: BG }}>
        <div className="mt-16 rounded-[24px] bg-white p-6 text-center">
          <div className="text-[15px] text-black/50">결제 금액</div>
          <div className="mt-1 text-[32px] font-extrabold">34,500원</div>
          <div className="mt-1 text-[14px] text-black/40">Tactile 마켓 · 무선 이어폰 케이스</div>
        </div>
        <label className="mt-4 flex items-center justify-between rounded-[18px] bg-white px-5 py-4 text-[15px] font-semibold">
          실패 시뮬레이션
          <SpringToggle value={fail} onChange={setFail} label="실패 시뮬레이션" />
        </label>
        <div className="flex-1" />
        <button type="button" onClick={() => setK((x) => x + 1)} className="mb-4 text-[14px] text-black/45 underline">
          처음으로
        </button>
        <XRay label="MorphingActionButton">
          <MorphingButton
            key={k}
            label="34,500원 결제하기"
            successLabel="결제 완료"
            onPress={() =>
              new Promise<void>((ok, no) => setTimeout(() => (failRef.current ? no(new Error("fail")) : ok()), 1400))
            }
          />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const SETTINGS = [
  { key: "push", label: "푸시 알림", desc: "입출금·혜택 소식을 바로 받아요" },
  { key: "night", label: "야간 알림 끄기", desc: "밤 9시부터 아침 8시까지 조용히" },
  { key: "face", label: "Face ID 로 로그인", desc: "비밀번호 대신 얼굴로" },
  { key: "hide", label: "잔액 숨기기", desc: "홈 화면에서 금액을 가려요" },
] as const;

function ToggleDemo() {
  const [on, setOn] = useState<Record<string, boolean>>({ push: true, night: false, face: true, hide: false });
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto pb-10" style={{ background: BG }}>
        <h1 className="px-5 pb-3 pt-3 text-[28px] font-bold tracking-tight">설정</h1>
        <XRay label="SpringToggle">
          <div className="mx-4 overflow-hidden rounded-[20px] bg-white">
            {SETTINGS.map((s, i) => (
              <div key={s.key} className={`flex items-center gap-3 px-5 py-4 ${i > 0 ? "border-t border-black/5" : ""}`}>
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-semibold">{s.label}</div>
                  <div className="text-[13px] text-black/45">{s.desc}</div>
                </div>
                <SpringToggle
                  value={on[s.key]}
                  label={s.label}
                  disabled={s.key === "night" && !on.push}
                  onChange={(v) => setOn((o) => ({ ...o, [s.key]: v }))}
                />
              </div>
            ))}
          </div>
        </XRay>
        <p className="px-6 pt-3 text-[13px] text-black/40">푸시 알림을 끄면 야간 알림 설정은 비활성화돼요.</p>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function RefreshDemo() {
  const [txs, setTxs] = useState(TXS.slice(0, 5));
  const [n, setN] = useState(0);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
        <h1 className="px-5 pb-3 pt-3 text-[28px] font-bold tracking-tight">입출금 내역</h1>
      </div>
      <XRay label="RubberBandRefresh" className="flex min-h-0 flex-1 flex-col">
        <RubberBandRefresh
          className="bg-[#F2F4F6]"
          onRefresh={async () => {
            await new Promise((r) => setTimeout(r, 1300));
            setN((x) => x + 1);
            setTxs((xs) => [{ id: Date.now(), name: `새 입금 ${n + 1}`, amount: 10000 * (n + 1), date: "방금", emoji: "✨" }, ...xs]);
          }}
        >
          <div className="mx-4 overflow-hidden rounded-[20px] bg-white pb-1">
            {txs.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3.5">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-[#F2F4F6] text-[18px]">{t.emoji}</div>
                <div className="flex-1">
                  <div className="text-[15px] font-semibold">{t.name}</div>
                  <div className="text-[13px] text-black/40">{t.date}</div>
                </div>
                <div className="text-[15px] font-bold" style={{ color: (t.amount ?? 0) > 0 ? "var(--brand)" : undefined }}>
                  {signed(t.amount ?? 0)}
                </div>
              </div>
            ))}
          </div>
          <div className="h-[420px]" />
        </RubberBandRefresh>
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Phase 3 · 묶음 2 ───────────── */

function KeypadDemo() {
  const pin = useRef<PinInputHandle>(null);
  const [ok, setOk] = useState(false);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col justify-end px-6 pb-10">
        {ok ? (
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-auto mt-40 text-center">
            <div className="text-[48px]">🔓</div>
            <div className="mt-2 text-[20px] font-bold">잠금이 풀렸어요</div>
            <button type="button" onClick={() => setOk(false)} className="mt-6 text-[14px] text-black/45 underline">
              다시 해보기
            </button>
          </motion.div>
        ) : (
          <XRay label="PinInput">
            <PinInput
              ref={pin}
              onCompleted={(code) =>
                setTimeout(() => (code === "123456" ? setOk(true) : pin.current?.shake()), 250)
              }
            />
          </XRay>
        )}
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function SliderDemo() {
  const [amount, setAmount] = useState(30000);
  const [people, setPeople] = useState(2);
  const each = Math.round(amount / people / 10) * 10;
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex-1 px-4 pb-10" style={{ background: BG }}>
        <h1 className="px-1 pb-3 pt-3 text-[28px] font-bold tracking-tight">더치페이</h1>
        <div className="rounded-[24px] bg-white p-5">
          <div className="text-[14px] text-black/50">모은 금액</div>
          <div className="mt-1 text-[28px] font-extrabold">{amount.toLocaleString()}원</div>
          <XRay label="HapticSlider">
            <HapticSlider
              value={amount}
              onChange={setAmount}
              min={0}
              max={100000}
              step={5000}
              label="모은 금액"
              format={(v) => `${(v / 10000).toFixed(1)}만원`}
            />
          </XRay>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-[24px] bg-white p-5">
          <div>
            <div className="text-[14px] text-black/50">인원</div>
            <div className="text-[16px] font-semibold">{people}명</div>
          </div>
          <XRay label="HapticStepper">
            <HapticStepper value={people} onChange={setPeople} min={1} max={8} label="인원" />
          </XRay>
        </div>
        <div className="mt-3 rounded-[24px] bg-white p-5 text-center">
          <div className="text-[14px] text-black/50">한 사람당</div>
          <div className="mt-1 text-[32px] font-extrabold" style={{ color: "var(--brand)" }}>
            {each.toLocaleString()}원
          </div>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const STEPS = [
  { label: "월", value: 4200 },
  { label: "화", value: 6100 },
  { label: "수", value: 3000 },
  { label: "목", value: 8800 },
  { label: "금", value: 5000 },
  { label: "토", value: 11200 },
  { label: "일", value: 7400 },
];

function ChartDemo() {
  const [i, setI] = useState<number | null>(null);
  const shown = STEPS[i ?? STEPS.length - 1];
  const avg = Math.round(STEPS.reduce((a, p) => a + p.value, 0) / STEPS.length);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex-1 px-5 pb-10">
        <div className="pt-6 text-[15px] text-black/50">{i === null ? "오늘 걸음 수" : `${shown.label}요일 걸음 수`}</div>
        <div className="mt-1 text-[36px] font-extrabold tabular-nums">
          {shown.value.toLocaleString()}
          <span className="ml-1 text-[18px] font-bold text-black/45">보</span>
        </div>
        <div className="mt-1 text-[14px] text-black/40">주간 평균 {avg.toLocaleString()}보</div>
        <div className="mt-8">
          <XRay label="ScrubbingChart">
            <ScrubbingChart points={STEPS} label="주간 걸음 수" format={(v) => `${v.toLocaleString()}보`} onScrub={setI} />
          </XRay>
        </div>
        <div className="mt-2 flex justify-between px-1 text-[12px] text-black/40">
          {STEPS.map((p, k) => (
            <span key={p.label} style={{ color: k === i ? "var(--brand)" : undefined, fontWeight: k === i ? 700 : undefined }}>
              {p.label}
            </span>
          ))}
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const GOAL = 8;

function ConfettiDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  const [cups, setCups] = useState(5);
  const done = cups >= GOAL;
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col items-center px-6 pb-12" style={{ background: BG }}>
        <div className="mt-16 text-[15px] text-black/50">오늘의 물 마시기</div>
        <div className="mt-1 text-[40px] font-extrabold">
          {Math.min(cups, GOAL)} <span className="text-black/30">/ {GOAL}잔</span>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-3">
          {Array.from({ length: GOAL }, (_, k) => (
            <motion.div
              key={k}
              initial={false}
              animate={{ scale: k < cups ? 1 : 0.9, opacity: k < cups ? 1 : 0.35 }}
              className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-[26px]"
            >
              💧
            </motion.div>
          ))}
        </div>
        {done && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-[17px] font-bold" style={{ color: "var(--brand)" }}>
            오늘 목표 달성! 🎉
          </motion.div>
        )}
        <div className="flex-1" />
        <div className="flex w-full gap-2">
          {done ? (
            <Press primary onClick={() => setCups(5)}>
              다시 해보기
            </Press>
          ) : (
            <Press
              primary
              onClick={() => {
                const next = cups + 1;
                setCups(next);
                if (next === GOAL) confetti.current?.burst();
              }}
            >
              물 한 잔 마시기
            </Press>
          )}
        </div>
      </div>
      <XRay label="ConfettiBurst">
        <Confetti ref={confetti} />
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Phase 3 · 묶음 3 ───────────── */

type Person = { name: string; age: number; tag: string; emoji: string; bg: string };
const PEOPLE: Person[] = [
  { name: "지우", age: 27, tag: "러닝 · 카페 투어", emoji: "🏃‍♀️", bg: "#FFE3D3" },
  { name: "민준", age: 29, tag: "보드게임 · 재즈", emoji: "🎷", bg: "#DDE8FF" },
  { name: "서연", age: 26, tag: "사진 · 여행", emoji: "📷", bg: "#E5F8EC" },
  { name: "도윤", age: 31, tag: "요리 · 캠핑", emoji: "🏕️", bg: "#F1E6FF" },
  { name: "하은", age: 28, tag: "필라테스 · 전시", emoji: "🎨", bg: "#FFF2C7" },
];

function DeckDemo() {
  const deck = useRef<DeckHandle>(null);
  const [k, setK] = useState(0);
  const [liked, setLiked] = useState(0);
  const [left, setLeft] = useState(PEOPLE.length);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col px-5 pb-10" style={{ background: BG }}>
        <div className="flex items-center justify-between pb-3 pt-3">
          <h1 className="text-[28px] font-bold tracking-tight">발견</h1>
          <span className="text-[14px] text-black/45">좋아요 {liked}</span>
        </div>
        <div className="relative flex-1">
          {left === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="text-[40px]">🌙</div>
              <div className="mt-2 text-[17px] font-bold">오늘의 추천을 모두 봤어요</div>
              <button
                type="button"
                className="mt-4 text-[14px] text-black/45 underline"
                onClick={() => {
                  setK((x) => x + 1);
                  setLeft(PEOPLE.length);
                  setLiked(0);
                }}
              >
                다시 해보기
              </button>
            </div>
          ) : (
            <XRay label="SwipeCardDeck" className="h-full">
              <CardDeck
                key={k}
                ref={deck}
                items={PEOPLE}
                onSwipe={(_, d) => {
                  if (d === "right") setLiked((x) => x + 1);
                  setLeft((x) => x - 1);
                }}
                render={(p) => (
                  <div className="flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_8px_24px_rgba(0,0,0,.08)]">
                    <div className="grid flex-1 place-items-center text-[96px]" style={{ background: p.bg }}>
                      {p.emoji}
                    </div>
                    <div className="p-5">
                      <div className="text-[24px] font-extrabold">
                        {p.name} <span className="font-semibold text-black/45">{p.age}</span>
                      </div>
                      <div className="mt-1 text-[15px] text-black/55">{p.tag}</div>
                    </div>
                  </div>
                )}
              />
            </XRay>
          )}
        </div>
        <div className="mt-5 flex justify-center gap-6">
          <motion.button type="button" whileTap={{ scale: 0.9 }} aria-label="패스" onClick={() => deck.current?.swipe("left")} className="grid h-16 w-16 place-items-center rounded-full bg-white text-[26px] text-[#F04452] shadow-[0_4px_12px_rgba(0,0,0,.08)]">
            ✕
          </motion.button>
          <motion.button type="button" whileTap={{ scale: 0.9 }} aria-label="좋아요" onClick={() => deck.current?.swipe("right")} className="grid h-16 w-16 place-items-center rounded-full bg-white text-[26px] text-[#16C784] shadow-[0_4px_12px_rgba(0,0,0,.08)]">
            ♥
          </motion.button>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const CHAT = [
  { id: 1, me: false, text: "오늘 저녁 7시 괜찮아요?" },
  { id: 2, me: true, text: "좋아요! 역삼역 2번 출구에서 봬요" },
  { id: 3, me: false, text: "넵 도착하면 연락드릴게요 🙂" },
  { id: 4, me: true, text: "아 그리고 예약은 제가 해둘게요" },
  { id: 5, me: false, text: "감사해요! 그럼 이따 봬요" },
];

function MenuDemo() {
  const [msgs, setMsgs] = useState(CHAT);
  const [note, setNote] = useState("");
  const say = (t: string) => {
    setNote(t);
    setTimeout(() => setNote(""), 1400);
  };
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
        <div className="border-b border-black/5 pb-3 text-center text-[17px] font-bold">김하늘</div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-2 px-4 pb-12" style={{ background: BG }}>
        <XRay label="TactileContextMenu" className="flex flex-col gap-2">
          {msgs.map((m) => (
            <div key={m.id} className={m.me ? "self-end" : "self-start"}>
              <ContextMenu
                label={m.text}
                actions={[
                  { label: "답장", icon: <span aria-hidden>↩︎</span>, onSelect: () => say("답장을 시작했어요") },
                  { label: "복사", icon: <span aria-hidden>⧉</span>, onSelect: () => say("복사했어요") },
                  { label: "삭제", icon: <span aria-hidden>🗑</span>, destructive: true, onSelect: () => setMsgs((xs) => xs.filter((x) => x.id !== m.id)) },
                ]}
              >
                <div
                  className="max-w-[250px] rounded-[16px] px-4 py-2.5 text-[15px]"
                  style={m.me ? { background: "var(--brand)", color: "white" } : { background: "white" }}
                >
                  {m.text}
                </div>
              </ContextMenu>
            </div>
          ))}
        </XRay>
        <div className="h-5 text-center text-[13px] text-black/45" aria-live="polite">
          {note}
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const DELIVERY: { at: number; progress: number; detail: string }[] = [
  { at: 0, progress: 0.15, detail: "가게에서 주문을 확인했어요" },
  { at: 1800, progress: 0.4, detail: "조리 중 · 18분 후 도착" },
  { at: 3600, progress: 0.7, detail: "라이더가 출발했어요 · 9분 후 도착" },
  { at: 5400, progress: 0.92, detail: "곧 도착해요 · 2분" },
];

function PillDemo() {
  const [content, setContent] = useState<PillContent | null>(null);
  const [expanded, setExpanded] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const timeScale = useTimeScale();
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const order = () => {
    timers.current.forEach(clearTimeout);
    timers.current = DELIVERY.map((s) =>
      setTimeout(() => setContent({ icon: "🛵", title: "배달 중", detail: s.detail, progress: s.progress }), s.at * timeScale),
    );
    timers.current.push(
      setTimeout(() => {
        haptic("heavyImpact");
        setContent({ icon: "🛵", title: "도착했어요", detail: "맛있게 드세요!", progress: 1, done: true });
        setExpanded(true);
      }, 7200 * timeScale),
      setTimeout(() => {
        setContent(null);
        setExpanded(false);
      }, 10200 * timeScale),
    );
  };
  return (
    <ScreenRoot>
      <StatusBar />
      <XRay label="FloatingPillHost">
        <FloatingPill content={content} expanded={expanded} onToggle={() => setExpanded((x) => !x)} />
      </XRay>
      <div className="flex flex-1 flex-col px-5 pb-12 pt-[60px]" style={{ background: BG }}>
        <div className="rounded-[24px] bg-white p-5">
          <div className="text-[40px]">🍜</div>
          <div className="mt-2 text-[20px] font-bold">진한 사골 칼국수</div>
          <div className="mt-1 text-[14px] text-black/45">Tactile 분식 · 배달 25~35분</div>
          <div className="mt-3 text-[22px] font-extrabold">11,000원</div>
        </div>
        <div className="flex-1" />
        <div className="flex">
          <Press primary onClick={order}>
            {content ? "다시 주문하기" : "주문하기"}
          </Press>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function FabDemo() {
  const [posts, setPosts] = useState(["오늘 한강 러닝 5km 완주! 🏃", "새로 생긴 베이글 집 추천해요", "주말에 전시 보러 갈 사람?", "드디어 이사 끝 📦", "고양이가 키보드를 점령함 🐈"]);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar relative flex-1 overflow-y-auto px-4 pb-24" style={{ background: BG }}>
        <h1 className="px-1 pb-3 pt-3 text-[28px] font-bold tracking-tight">동네 피드</h1>
        <div className="flex flex-col gap-2.5">
          {posts.map((p, i) => (
            <div key={p + i} className="rounded-[20px] bg-white p-4 text-[15px]">
              {p}
            </div>
          ))}
        </div>
      </div>
      <XRay label="MagneticFab">
        <MagneticFab label="새 글 쓰기" onPress={() => setPosts((xs) => ["방금 쓴 새 글 ✍️", ...xs])}>
          ✎
        </MagneticFab>
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Phase 3 · 묶음 4 ───────────── */

const NEWS = [
  { emoji: "📈", bg: "#E8F3FF", title: "코스피, 외국인 매수에 2,900선 회복", sub: "경제 · 12분 전" },
  { emoji: "🌧️", bg: "#EEF1F5", title: "주말 전국 비… 일요일 오후부터 그쳐", sub: "날씨 · 30분 전" },
  { emoji: "⚽", bg: "#E5F8EC", title: "대표팀, 평가전 3-1 역전승", sub: "스포츠 · 1시간 전" },
];

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  const ts = useTimeScale();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = () => {
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLoading(false), 1800 * ts);
  };
  useEffect(() => {
    timer.current = setTimeout(() => setLoading(false), 1800 * ts);
    return () => clearTimeout(timer.current);
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-5 pb-12" style={{ background: BG }}>
        <div className="flex items-center justify-between pb-3 pt-3">
          <h1 className="text-[28px] font-bold tracking-tight">오늘의 소식</h1>
          <motion.button type="button" whileTap={{ scale: 0.92 }} onClick={load} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-black/60">
            새로고침
          </motion.button>
        </div>
        <XRay label="SkeletonSwitcher">
          <SkeletonSwitcher
            loading={loading}
            skeleton={
              <div className="flex flex-col gap-3">
                <div className="rounded-[24px] bg-white p-4">
                  <SkeletonBox className="h-[150px] w-full !rounded-[16px]" />
                  <SkeletonText lines={2} className="mt-4" />
                </div>
                {[0, 1].map((i) => (
                  <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white p-4">
                    <SkeletonBox className="h-14 w-14 shrink-0 !rounded-[14px]" />
                    <SkeletonText lines={2} className="flex-1" />
                  </div>
                ))}
              </div>
            }
          >
            <div className="flex flex-col gap-3">
              <div className="rounded-[24px] bg-white p-4">
                <div className="grid h-[150px] place-items-center rounded-[16px] text-[64px]" style={{ background: NEWS[0].bg }}>
                  {NEWS[0].emoji}
                </div>
                <div className="mt-4 text-[17px] font-bold leading-snug">{NEWS[0].title}</div>
                <div className="mt-1 text-[13px] text-black/45">{NEWS[0].sub}</div>
              </div>
              {NEWS.slice(1).map((n) => (
                <div key={n.title} className="flex items-center gap-3 rounded-[20px] bg-white p-4">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-[14px] text-[28px]" style={{ background: n.bg }}>
                    {n.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold leading-snug">{n.title}</div>
                    <div className="mt-0.5 text-[13px] text-black/45">{n.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </SkeletonSwitcher>
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const PROMPTS = ["이번 주 일정 정리해 줘", "회의록을 세 줄로 요약", "영어 메일 답장 초안", "오늘 할 일 우선순위"];

function TransformDemo() {
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col px-5 pb-12" style={{ background: BG }}>
        <h1 className="pb-1 pt-6 text-[28px] font-bold tracking-tight">무엇을 도와드릴까요?</h1>
        <p className="pb-6 text-[15px] text-black/45">Tactile 어시스턴트</p>
        <XRay label="ContainerTransform">
          <ContainerTransform
            label="어시스턴트에게 물어보기"
            radius={20}
            closed={
              <div className="flex h-14 items-center gap-2.5 px-4 text-[16px] text-black/40">
                <span aria-hidden>✦</span> 무엇이든 물어보세요
              </div>
            }
            open={(close) => (
              <div className="flex h-full flex-col">
                <div className="h-[47px]" />
                <div className="flex items-center gap-2 px-3 pb-2">
                  <button type="button" onClick={close} aria-label="닫기" className="grid h-11 w-11 place-items-center rounded-full text-[22px] hover:bg-black/5">
                    ←
                  </button>
                  <input placeholder="무엇이든 물어보세요" className="h-11 flex-1 rounded-[14px] bg-[#F2F4F6] px-4 text-[16px] outline-none" />
                </div>
                <div className="px-5 pt-4 text-[13px] font-semibold text-black/45">이렇게 물어볼 수 있어요</div>
                <div className="flex flex-col gap-2 px-5 pt-3">
                  {PROMPTS.map((p) => (
                    <button key={p} type="button" className="rounded-[14px] bg-[#F2F4F6] px-4 py-3 text-left text-[15px]">
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          />
        </XRay>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {["📅 일정", "📝 메모", "✉️ 메일", "✅ 할 일"].map((t) => (
            <div key={t} className="rounded-[20px] bg-white p-4 text-[15px] font-semibold">
              {t}
            </div>
          ))}
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const MENU: { label: string; items: [string, string, string][] }[] = [
  { label: "추천", items: [["🍜", "진한 사골 칼국수", "11,000원"], ["🥟", "고기 왕만두 (6개)", "7,000원"], ["🍲", "얼큰 수제비", "10,000원"]] },
  { label: "면류", items: [["🍜", "바지락 칼국수", "11,000원"], ["🍝", "들깨 칼국수", "12,000원"], ["🥢", "비빔국수", "9,000원"], ["🍜", "잔치국수", "8,000원"]] },
  { label: "밥류", items: [["🍚", "보리밥 정식", "10,000원"], ["🍙", "참치 주먹밥", "4,000원"], ["🍛", "제육 덮밥", "10,500원"]] },
  { label: "사이드", items: [["🥟", "김치 만두 (6개)", "7,000원"], ["🍳", "계란말이", "6,000원"], ["🥗", "도토리묵 무침", "9,000원"]] },
  { label: "음료", items: [["🥤", "콜라", "2,000원"], ["🍵", "식혜", "3,000원"]] },
];

function StickyDemo() {
  return (
    <ScreenRoot>
      <div className="bg-white">
        <StatusBar />
      </div>
      <XRay label="StickyTabSync" className="flex min-h-0 flex-1 flex-col">
        <StickyTabSync
          className="flex-1 bg-white"
          header={
            <div className="px-5 pb-5 pt-2">
              <div className="grid h-[120px] place-items-center rounded-[20px] text-[56px]" style={{ background: "#FFF2E5" }}>
                🍜
              </div>
              <div className="mt-4 text-[24px] font-extrabold">Tactile 분식</div>
              <div className="mt-1 text-[14px] text-black/45">⭐ 4.9 · 배달 25~35분 · 최소주문 12,000원</div>
            </div>
          }
          sections={MENU.map((m) => ({
            label: m.label,
            content: (
              <div className="px-5 pb-4 pt-5">
                <h2 className="pb-2 text-[19px] font-bold">{m.label}</h2>
                {m.items.map(([e, n, p]) => (
                  <div key={n} className="flex items-center gap-3 border-b border-black/[.05] py-3.5 last:border-0">
                    <div className="grid h-14 w-14 place-items-center rounded-[14px] bg-[#F2F4F6] text-[28px]">{e}</div>
                    <div>
                      <div className="text-[16px] font-semibold">{n}</div>
                      <div className="mt-0.5 text-[14px] text-black/55">{p}</div>
                    </div>
                  </div>
                ))}
              </div>
            ),
          }))}
        />
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function ZoomDemo() {
  const [pct, setPct] = useState(100);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex flex-1 flex-col" style={{ background: BG }}>
        <XRay label="PinchZoom" className="relative aspect-square w-full bg-white">
          <PinchZoom label="상품 사진: 니트 스웨터" onScale={(v) => setPct(Math.round(v * 100))}>
            <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
              <defs>
                <pattern id="knit" width="10" height="10" patternUnits="userSpaceOnUse">
                  <rect width="10" height="10" fill="#F4E3C8" />
                  <path d="M0 0 L5 6 L10 0 M0 5 L5 11 L10 5" fill="none" stroke="#D9B98B" strokeWidth="1.2" />
                </pattern>
              </defs>
              <rect width="200" height="200" fill="#FAF6F0" />
              <path d="M60 40 L85 30 Q100 42 115 30 L140 40 L172 78 L150 96 L140 84 L140 170 L60 170 L60 84 L50 96 L28 78 Z" fill="url(#knit)" stroke="#C9A574" strokeWidth="1.5" />
              <path d="M85 30 Q100 50 115 30" fill="none" stroke="#C9A574" strokeWidth="3" />
              <text x="100" y="128" textAnchor="middle" fontSize="7" fill="#A88457" fontFamily="sans-serif">
                TACTILE · WOOL 100%
              </text>
              <text x="100" y="138" textAnchor="middle" fontSize="3" fill="#A88457" fontFamily="sans-serif">
                hand finished · size M · made with care
              </text>
            </svg>
          </PinchZoom>
          <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-semibold tabular-nums text-white" aria-hidden>
            {pct}%
          </div>
        </XRay>
        <div className="flex-1 px-5 pt-5">
          <div className="text-[14px] text-black/45">Tactile 니트</div>
          <div className="mt-1 text-[22px] font-bold">울 100% 케이블 스웨터</div>
          <div className="mt-2 text-[24px] font-extrabold">59,000원</div>
          <p className="mt-3 text-[14px] leading-relaxed text-black/55">사진을 두 번 탭하면 원단 결까지 확대돼요. 라벨의 작은 글씨도 확인해 보세요.</p>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Phase 3 · 묶음 5 ───────────── */

const STORY = [
  { title: "모으기", body: "흩어진 계좌를 한 곳에서 봐요", emoji: "🏦", color: "#E8F3FF" },
  { title: "나누기", body: "월급날 목적별 통장으로 자동 분배", emoji: "🧺", color: "#E5F8EC" },
  { title: "불리기", body: "남는 돈은 하루만 맡겨도 이자", emoji: "🌱", color: "#FFF4D6" },
  { title: "지키기", body: "낯선 결제는 바로 알려 드려요", emoji: "🛡️", color: "#F1E6FF" },
];

function BentoDemo() {
  const [made, setMade] = useState(false);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <XRay label="ScrollytellingBento" className="flex min-h-0 flex-1 flex-col">
        <ScrollytellingBento
          className="flex-1"
          stepExtent={300}
          header={
            <div className="px-5 pb-2 pt-4">
              <div className="text-[14px] font-semibold" style={{ color: "var(--brand)" }}>
                Tactile 통장
              </div>
              <h1 className="mt-1 text-[26px] font-extrabold leading-tight">돈 관리,
                <br />네 단계면 끝</h1>
              <p className="mt-2 text-[14px] text-black/45">아래로 스크롤해 보세요</p>
            </div>
          }
          steps={STORY.map((x) => ({
            title: x.title,
            body: x.body,
            color: x.color,
            tile: (
              <div className="flex h-full flex-col justify-between p-4">
                <span className="text-[40px]">{x.emoji}</span>
                <span className="text-[16px] font-bold">{x.title}</span>
              </div>
            ),
          }))}
          footer={
            <div className="px-5 pb-14 pt-4">
              <Press
                primary
                onClick={() => {
                  haptic("heavyImpact");
                  setMade(!made);
                }}
              >
                {made ? "통장을 만들었어요 ✓" : "통장 만들기"}
              </Press>
            </div>
          }
        />
      </XRay>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const PLACES = [
  { name: "제주 협재", sub: "에메랄드빛 바다", from: "#5FD4C4", to: "#1E8FB8", emoji: "🏝️" },
  { name: "설악산", sub: "단풍이 절정이에요", from: "#F7A25B", to: "#B5462F", emoji: "🍁" },
  { name: "경주 대릉원", sub: "밤 산책 명소", from: "#3B3F7A", to: "#151735", emoji: "🌙" },
  { name: "강릉 안목", sub: "커피 거리", from: "#C9A27E", to: "#6E4B32", emoji: "☕" },
  { name: "부산 해운대", sub: "여름 바다", from: "#56B7F5", to: "#1D5FBF", emoji: "🌊" },
  { name: "전주 한옥마을", sub: "골목 따라 걷기", from: "#9BC27A", to: "#3F6E35", emoji: "🏯" },
];

function ParallaxDemo() {
  const list = useRef<HTMLDivElement>(null);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div ref={list} className="no-scrollbar relative flex-1 overflow-y-auto px-5 pb-14" style={{ background: BG }}>
        <h1 className="pb-3 pt-3 text-[28px] font-bold tracking-tight">이번 주말 어디 갈까</h1>
        <XRay label="ParallaxCard" className="flex flex-col gap-4">
          {PLACES.map((p) => (
            <ParallaxCard
              key={p.name}
              container={list}
              height={200}
              background={
                <div className="relative h-full w-full" style={{ background: `linear-gradient(160deg, ${p.from}, ${p.to})` }}>
                  <span className="absolute left-1/2 top-[38%] -translate-x-1/2 text-[110px] opacity-90">{p.emoji}</span>
                  <span className="absolute left-[12%] top-[18%] h-16 w-16 rounded-full bg-white/15" />
                  <span className="absolute right-[10%] top-[58%] h-24 w-24 rounded-full bg-white/10" />
                </div>
              }
            >
              <div className="flex h-full flex-col justify-end bg-gradient-to-t from-black/45 to-transparent p-5 text-white">
                <div className="text-[22px] font-extrabold">{p.name}</div>
                <div className="text-[14px] text-white/80">{p.sub}</div>
              </div>
            </ParallaxCard>
          ))}
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function ModalDemo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("김하늘");
  const [draft, setDraft] = useState(name);
  return (
    <ScreenRoot>
      <XRay label="StackedCardModal" className="flex min-h-0 flex-1 flex-col">
        <StackedCardModal
          open={open}
          onClose={() => setOpen(false)}
          sheet={
            <div className="flex flex-col px-5 pb-10">
              <div className="flex items-center justify-between pb-4 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="text-[16px] text-black/50">
                  취소
                </button>
                <div className="text-[17px] font-bold">프로필 편집</div>
                <button
                  type="button"
                  onClick={() => {
                    setName(draft || name);
                    haptic("lightImpact");
                    setOpen(false);
                  }}
                  className="text-[16px] font-bold"
                  style={{ color: "var(--brand)" }}
                >
                  저장
                </button>
              </div>
              <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[#F2F4F6] text-[44px]">🐻</div>
              <label className="mt-6 text-[13px] font-semibold text-black/45" htmlFor="nick">
                닉네임
              </label>
              <input id="nick" value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-2 h-12 rounded-[14px] bg-[#F2F4F6] px-4 text-[16px] outline-none" />
              <label className="mt-5 text-[13px] font-semibold text-black/45" htmlFor="bio">
                소개
              </label>
              <textarea id="bio" defaultValue="러닝과 커피를 좋아해요" rows={3} className="mt-2 resize-none rounded-[14px] bg-[#F2F4F6] px-4 py-3 text-[16px] outline-none" />
            </div>
          }
        >
          <StatusBar />
          <div className="flex flex-1 flex-col px-5 pb-12" style={{ background: BG }}>
            <h1 className="pb-5 pt-3 text-[28px] font-bold tracking-tight">내 정보</h1>
            <div className="flex items-center gap-4 rounded-[24px] bg-white p-5">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#F2F4F6] text-[32px]">🐻</div>
              <div>
                <div className="text-[19px] font-bold">{name}</div>
                <div className="text-[14px] text-black/45">러닝과 커피를 좋아해요</div>
              </div>
            </div>
            <div className="mt-3 flex flex-col divide-y divide-black/5 rounded-[24px] bg-white">
              {["알림 설정", "결제 수단", "보안"].map((t) => (
                <div key={t} className="px-5 py-4 text-[16px]">
                  {t}
                </div>
              ))}
            </div>
            <div className="flex-1" />
            <div className="flex">
              <Press
                primary
                onClick={() => {
                  setDraft(name);
                  setOpen(true);
                }}
              >
                프로필 편집
              </Press>
            </div>
          </div>
          <HomeIndicator />
        </StackedCardModal>
      </XRay>
    </ScreenRoot>
  );
}

/* ───────────── Starter Kit: Security & Onboarding Auth ───────────── */

const AUTH_STEPS = 4;
const TERMS = [
  { key: "service", label: "서비스 이용약관 (필수)", required: true },
  { key: "privacy", label: "개인정보 수집·이용 (필수)", required: true },
  { key: "marketing", label: "혜택 소식 받기 (선택)", required: false },
] as const;

function AuthKit() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [agree, setAgree] = useState<Record<string, boolean>>({ service: false, privacy: false, marketing: false });
  const [pin, setPin] = useState("");
  const confirm = useRef<PinInputHandle>(null);
  const spring = useSpring();
  const go = (n: number) => {
    haptic("selectionClick");
    setDir(n > step ? 1 : -1);
    setStep(n);
  };
  const all = Object.values(agree).every(Boolean);
  const ok = TERMS.filter((t) => t.required).every((t) => agree[t.key]);
  const done = step === AUTH_STEPS;
  const reset = () => {
    setAgree({ service: false, privacy: false, marketing: false });
    setPin("");
    setDir(-1);
    setStep(0);
  };

  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex h-14 shrink-0 items-center px-2">
        <button
          type="button"
          aria-label="이전 단계"
          onClick={() => go(step - 1)}
          className="grid h-12 w-12 place-items-center text-[22px]"
          style={{ visibility: step > 0 && !done ? "visible" : "hidden" }}
        >
          ‹
        </button>
        <XRay label="StepProgressBar" className="flex-1">
          <div className="h-1.5 rounded-full bg-black/[.08]" role="progressbar" aria-valuemin={1} aria-valuemax={AUTH_STEPS} aria-valuenow={Math.min(step + 1, AUTH_STEPS)} aria-label={`${AUTH_STEPS}단계 중 ${Math.min(step + 1, AUTH_STEPS)}단계`}>
            <motion.div className="h-full rounded-full" style={{ background: "var(--brand)" }} initial={false} animate={{ width: `${(Math.min(step + 1, AUTH_STEPS) / AUTH_STEPS) * 100}%` }} transition={spring} />
          </div>
        </XRay>
        <div className="w-12" />
      </div>
      <div className="relative flex-1 overflow-hidden">
        <motion.div
          key={step}
          initial={{ x: dir * 60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.28, ease: [0.33, 1, 0.68, 1] }}
          className="absolute inset-0 flex flex-col px-6 pb-10"
        >
          {step === 0 && (
            <>
              <h1 className="pt-6 text-[26px] font-extrabold">약관에 동의해 주세요</h1>
              <div className="mt-7 flex items-center justify-between py-2 text-[18px] font-bold">
                모두 동의
                <SpringToggle value={all} label="모두 동의" onChange={(v) => setAgree({ service: v, privacy: v, marketing: v })} />
              </div>
              <div className="my-3 h-px bg-black/[.08]" />
              {TERMS.map((t) => (
                <div key={t.key} className="flex items-center justify-between py-2 text-[16px] font-medium">
                  {t.label}
                  <SpringToggle value={agree[t.key]} label={t.label} onChange={(v) => setAgree((a) => ({ ...a, [t.key]: v }))} />
                </div>
              ))}
              <div className="flex-1" />
              <motion.button
                type="button"
                disabled={!ok}
                whileTap={ok ? { scale: 0.97 } : undefined}
                onClick={() => go(1)}
                className="h-14 rounded-2xl text-[16px] font-bold text-white transition-opacity disabled:opacity-35"
                style={{ background: "var(--brand)" }}
              >
                다음
              </motion.button>
            </>
          )}
          {step === 1 && (
            <div className="mt-auto">
              <PinInput
                title="비밀번호 6자리를 만들어 주세요"
                onCompleted={(code) => {
                  setPin(code);
                  setTimeout(() => go(2), 220);
                }}
              />
            </div>
          )}
          {step === 2 && (
            <div className="mt-auto">
              <PinInput
                ref={confirm}
                title="한 번 더 입력해 주세요"
                onCompleted={(code) => (code === pin ? setTimeout(() => go(3), 220) : confirm.current?.shake())}
              />
            </div>
          )}
          {step === 3 && (
            <>
              <h1 className="pt-6 text-[26px] font-extrabold">거의 다 됐어요</h1>
              <p className="mt-3 text-[16px] text-black/55">버튼을 누르면 가입을 마치고 비밀번호를 등록해요.</p>
              <div className="flex-1" />
              <MorphingButton
                label="가입 완료하기"
                successLabel="가입 완료"
                onPress={async () => {
                  await new Promise((r) => setTimeout(r, 1200));
                  setTimeout(() => {
                    setDir(1);
                    setStep(AUTH_STEPS);
                  }, 600);
                }}
              />
            </>
          )}
          {done && <SuccessRipple onReset={reset} />}
        </motion.div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function SuccessRipple({ onReset }: { onReset: () => void }) {
  const timeScale = useTimeScale();
  useEffect(() => haptic("heavyImpact"), []);
  return (
    <div className="flex flex-1 flex-col items-center" role="status" aria-label="가입이 끝났어요">
      <div className="flex-1" />
      <XRay label="SuccessRipple">
        <div className="relative grid h-[220px] w-[220px] place-items-center">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute rounded-full border-[3px]"
              style={{ borderColor: "var(--brand)", width: 84, height: 84 }}
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: 220 / 84, opacity: 0 }}
              transition={{ duration: 1.15 * timeScale, delay: i * 0.32 * timeScale, ease: [0.33, 1, 0.68, 1] }}
            />
          ))}
          <motion.div
            className="grid h-[84px] w-[84px] place-items-center rounded-full text-[44px] font-bold text-white"
            style={{ background: "var(--brand)" }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 400 / timeScale ** 2, damping: 14 / timeScale }}
          >
            ✓
          </motion.div>
        </div>
      </XRay>
      <div className="mt-6 text-[24px] font-extrabold">가입이 끝났어요</div>
      <div className="mt-2 text-[15px] text-black/50">이제 비밀번호로 안전하게 로그인할 수 있어요</div>
      <div className="flex-1" />
      <button type="button" onClick={onReset} className="text-[14px] text-black/45 underline">
        처음부터 다시 해보기
      </button>
    </div>
  );
}

/* ───────────── Reorder List ───────────── */

const TODOS = ["물 한 잔 마시기", "책 10쪽 읽기", "30분 걷기", "장 보러 가기", "내일 할 일 적기"];

function ReorderDemo() {
  const [rows, setRows] = useState(TODOS);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-10" style={{ background: BG }}>
        <h1 className="px-1 pb-1 pt-3 text-[28px] font-bold tracking-tight">오늘 할 일</h1>
        <p className="px-1 pb-4 text-[14px] text-black/50">먼저 할 일을 위로 옮겨 두세요</p>
        <XRay label="ReorderList">
          <ReorderList
            items={rows}
            keyOf={(r) => r}
            labelOf={(r) => r}
            onReorder={(from, to) => setRows((x) => moveItem(x, from, to))}
            renderItem={(r, i, handle) => (
              <div className="flex h-16 items-center gap-3 rounded-[20px] bg-white pl-5 pr-1.5">
                <span className="w-4 text-[15px] font-bold text-[var(--brand)]">{i + 1}</span>
                <span className="flex-1 text-[16px] font-semibold">{r}</span>
                {handle}
              </div>
            )}
          />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Undo Snackbar ───────────── */

const NOTES = [
  { id: 1, emoji: "🛒", title: "장보기 목록" },
  { id: 2, emoji: "🧳", title: "여행 준비물" },
  { id: 3, emoji: "📚", title: "읽고 싶은 책" },
  { id: 4, emoji: "🎁", title: "선물 아이디어" },
];

function UndoDemo() {
  const spring = useSpring();
  const undo = useUndo();
  const [rows, setRows] = useState(NOTES);
  const remove = (n: (typeof NOTES)[number]) => {
    const at = rows.indexOf(n);
    haptic("lightImpact");
    setRows((x) => x.filter((y) => y !== n));
    undo.show("메모 하나를 지웠어요", () => setRows((x) => (x.includes(n) ? x : [...x.slice(0, at), n, ...x.slice(at)])));
  };
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="relative flex-1 overflow-hidden px-4" style={{ background: BG }}>
        <h1 className="px-1 pb-4 pt-3 text-[28px] font-bold tracking-tight">메모</h1>
        <div className="space-y-2">
          {rows.map((n) => (
            <motion.div key={n.id} layout="position" transition={spring} className="flex h-16 items-center gap-3 rounded-[20px] bg-white pl-5 pr-2">
              <span className="text-[20px]">{n.emoji}</span>
              <span className="flex-1 text-[16px] font-semibold">{n.title}</span>
              <button type="button" aria-label={`${n.title} 지우기`} onClick={() => remove(n)} className="grid size-11 place-items-center rounded-full text-black/35 active:bg-black/5">
                <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
              </button>
            </motion.div>
          ))}
          {rows.length === 0 && <p className="py-16 text-center text-[14px] text-black/40">메모를 모두 지웠어요</p>}
        </div>
        <XRay label="UndoSnackbar" className="pointer-events-none absolute inset-x-0 bottom-0 h-[100px]">
          <UndoSnackbar state={undo} bottom={32} />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Expandable Tile ───────────── */

const FAQ = [
  ["배송은 얼마나 걸리나요?", "보통 주문한 다음 날부터 이틀 안에 도착해요. 제주와 섬 지역은 하루 더 걸릴 수 있어요."],
  ["바꾸거나 돌려보낼 수 있나요?", "받은 날부터 7일 안에 신청하면 돼요. 포장을 뜯었다면 쓰지 않은 상태여야 해요."],
  ["영수증은 어디서 보나요?", "주문 내역에서 주문을 누르면 아래쪽에 있어요."],
  ["주소를 잘못 적었어요", "상품을 보내기 전이라면 주문 내역에서 바로 바꿀 수 있어요. 이미 보냈다면 고객센터로 알려 주세요."],
];

function ExpandDemo() {
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-10" style={{ background: BG }}>
        <h1 className="px-1 pb-4 pt-3 text-[28px] font-bold tracking-tight">자주 묻는 질문</h1>
        <XRay label="ExpandableTile">
          <div className="space-y-2">
            {FAQ.map(([q, a]) => (
              <ExpandableTile key={q} title={q}>
                {a}
              </ExpandableTile>
            ))}
          </div>
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Shake Field ───────────── */

function ShakeDemo() {
  const name = useRef<ShakeFieldHandle>(null);
  const size = useRef<ShakeFieldHandle>(null);
  const [made, setMade] = useState(false);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex-1 px-5 pt-3">
        <h1 className="text-[28px] font-bold tracking-tight">모임 만들기</h1>
        <p className="pb-7 pt-1 text-[14px] text-black/50">이름과 인원만 정하면 돼요</p>
        <XRay label="ShakeField">
          <div className="space-y-2">
            <ShakeField ref={name} label="모임 이름" placeholder="예: 토요일 아침 달리기" validator={(v) => (v.trim().length >= 2 ? null : "두 글자 넘게 적어 주세요")} onChange={() => setMade(false)} />
            <ShakeField ref={size} label="인원" placeholder="2~20명" inputMode="numeric" validator={(v) => (+v >= 2 && +v <= 20 ? null : "2부터 20 사이 숫자로 적어 주세요")} onChange={() => setMade(false)} />
          </div>
        </XRay>
        <div className="mt-5 flex">
          <Press
            primary
            onClick={() => {
              if (!name.current?.validate() || !size.current?.validate()) return;
              haptic("heavyImpact");
              setMade(true);
            }}
          >
            {made ? "만들었어요 ✓" : "만들기"}
          </Press>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Snap Carousel ───────────── */

const STAYS = [
  { id: "sea", emoji: "🌊", title: "바다가 보이는 방", line: "창을 열면 바로 해변이에요", from: "#4DABF7", to: "#1864AB" },
  { id: "wood", emoji: "🌲", title: "숲속 작은 집", line: "새소리에 잠이 깨요", from: "#69DB7C", to: "#2B8A3E" },
  { id: "night", emoji: "🌌", title: "별이 쏟아지는 밤", line: "지붕이 유리로 되어 있어요", from: "#7C5CFF", to: "#1B1464" },
  { id: "snow", emoji: "⛄", title: "눈 내리는 산장", line: "벽난로 앞에서 쉬어요", from: "#A5D8FF", to: "#5C7CFA" },
];

function CarouselDemo() {
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex-1 pt-3">
        <h1 className="px-5 pb-5 text-[28px] font-bold tracking-tight">이번 주말, 어디로 갈까요?</h1>
        <XRay label="SnapCarousel">
          <SnapCarousel
            items={STAYS}
            keyOf={(p) => p.id}
            height={380}
            label="숙소 사진"
            renderItem={(p) => (
              <div className="flex h-full flex-col justify-end p-6 text-white" style={{ background: `linear-gradient(160deg, ${p.from}, ${p.to})` }}>
                <span className="mb-auto self-end text-[72px] leading-none">{p.emoji}</span>
                <b className="text-[22px]">{p.title}</b>
                <span className="mt-1 text-[14px] text-white/85">{p.line}</span>
              </div>
            )}
          />
        </XRay>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Filter Chips ───────────── */

const NEARBY = [
  { name: "모퉁이카페", line: "커피 · 걸어서 3분", emoji: "☕", tags: [0, 2] },
  { name: "한빛서점", line: "책 · 걸어서 8분", emoji: "📚", tags: [1] },
  { name: "초록공원", line: "산책 · 걸어서 12분", emoji: "🌳", tags: [2] },
  { name: "골목빵집", line: "빵 · 걸어서 5분", emoji: "🥐", tags: [0] },
  { name: "동네책방 밤", line: "책 · 걸어서 15분", emoji: "🌙", tags: [1, 2] },
];

function FilterDemo() {
  const [on, setOn] = useState<number[]>([]);
  const shown = NEARBY.filter((p) => on.length === 0 || on.some((x) => p.tags.includes(x)));
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto pb-10" style={{ background: BG }}>
        <h1 className="px-5 pb-3 pt-3 text-[28px] font-bold tracking-tight">가까운 곳</h1>
        <XRay label="FilterChips">
          <FilterChips labels={["먹을거리", "책", "조용한 곳", "반려동물 환영"]} selected={on} onChange={setOn} />
        </XRay>
        <p className="px-5 pb-2 pt-3 text-[13px] text-black/50" aria-live="polite">
          {shown.length}곳
        </p>
        <FilterFade trigger={on.join()}>
          <div className="space-y-2 px-4">
            {shown.map((p) => (
              <div key={p.name} className="flex h-[72px] items-center gap-4 rounded-[20px] bg-white px-5">
                <span className="text-[24px]">{p.emoji}</span>
                <div>
                  <div className="text-[16px] font-semibold">{p.name}</div>
                  <div className="text-[13px] text-black/45">{p.line}</div>
                </div>
              </div>
            ))}
            {shown.length === 0 && (
              <div className="rounded-[20px] bg-white py-10 text-center text-[14px] text-black/45">
                맞는 곳이 없어요
                <button type="button" onClick={() => setOn([])} className="mx-auto mt-1 block h-11 px-4 text-[15px] font-bold text-[var(--brand)]">
                  전체 보기
                </button>
              </div>
            )}
          </div>
        </FilterFade>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Wheel Picker ───────────── */

const DAYS = ["오늘", "내일", "모레", "3일 뒤", "4일 뒤", "5일 뒤", "6일 뒤"];
const HOURS = ["오전 9시", "오전 10시", "오전 11시", "낮 12시", "오후 1시", "오후 2시", "오후 3시", "오후 4시", "오후 5시", "오후 6시"];
const MINUTES = ["00분", "10분", "20분", "30분", "40분", "50분"];

function WheelDemo() {
  const [at, setAt] = useState([1, 5, 3]);
  const [done, setDone] = useState(false);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col px-5 pt-3">
        <h1 className="text-[28px] font-bold tracking-tight">언제 만날까요?</h1>
        <p className="pt-2 text-[18px] font-semibold text-[var(--brand)]">
          {DAYS[at[0]]} {HOURS[at[1]]} {MINUTES[at[2]]}
        </p>
        <XRay label="WheelPicker" className="mt-12">
          <WheelPicker
            columns={[DAYS, HOURS, MINUTES]}
            labels={["날짜", "시", "분"]}
            initial={[1, 5, 3]}
            onChange={(v) => {
              setAt(v);
              setDone(false);
            }}
          />
        </XRay>
        <div className="mt-12 flex">
          <Press primary onClick={() => setDone(true)}>
            {done ? "약속을 잡았어요 ✓" : "이때로 정하기"}
          </Press>
        </div>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Double Tap Like ───────────── */

function LikeDemo() {
  const [liked, setLiked] = useState(false);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex-1 pt-3">
        <div className="flex items-center gap-3 px-5 pb-4">
          <span className="grid size-10 place-items-center rounded-full bg-[#E8F3FF] text-[18px]">🐾</span>
          <div>
            <div className="text-[15px] font-bold">산책하는 하루</div>
            <div className="text-[13px] text-black/45">10분 전</div>
          </div>
        </div>
        <XRay label="DoubleTapLike" className="h-[430px]">
          <DoubleTapLike liked={liked} onChange={setLiked}>
            <div className="flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#FFB86B] to-[#FF6B6B] text-white">
              <span className="text-[110px] leading-none">🌅</span>
              <span className="mt-5 text-[17px] font-semibold">오늘 본 노을</span>
            </div>
          </DoubleTapLike>
        </XRay>
        <p className="px-5 pt-4 text-[15px] font-semibold" aria-live="polite">
          좋아요 {liked ? 129 : 128}개
        </p>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Coach Mark ───────────── */

const COACH_STEPS: CoachStep[] = [
  { target: () => document.querySelector("[data-coach=search]"), title: "찾을 게 있나요?", text: "이름이나 재료로 바로 찾을 수 있어요." },
  { target: () => document.querySelector("[data-coach=card]"), title: "오늘의 추천", text: "날마다 새 요리를 골라 드려요. 누르면 만드는 법이 나와요." },
  { target: () => document.querySelector("[data-coach=add]"), title: "내 요리 적기", text: "나만의 방법을 적어 두고 다시 꺼내 보세요." },
];

function CoachDemo() {
  const [show, setShow] = useState(true);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex-1 px-4" style={{ background: BG }}>
        <h1 className="px-1 pb-4 pt-3 text-[28px] font-bold tracking-tight">오늘 뭐 먹지</h1>
        <div data-coach="search" className="flex h-12 items-center gap-2 rounded-[16px] bg-white px-4 text-[15px] text-black/40">
          <Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5" /> 요리 찾기
        </div>
        <div data-coach="card" className="mt-4 rounded-[24px] bg-white p-6">
          <span className="text-[64px] leading-none">🍲</span>
          <div className="mt-4 text-[19px] font-bold">따뜻한 된장찌개</div>
          <div className="mt-1 text-[14px] text-black/50">20분 · 재료 6가지</div>
        </div>
        <button type="button" onClick={() => setShow(true)} className="mx-auto mt-4 block h-11 px-4 text-[14px] font-semibold text-[var(--brand)]">
          안내 다시 보기
        </button>
        <div data-coach="add" className="absolute bottom-12 right-5 grid size-14 place-items-center rounded-full bg-[var(--brand)] text-[28px] text-white">
          +
        </div>
      </div>
      <HomeIndicator />
      <AnimatePresence>{show && <CoachMark steps={COACH_STEPS} onDone={() => setShow(false)} />}</AnimatePresence>
    </ScreenRoot>
  );
}

/* ───────────── Onboarding Intro ───────────── */

const introArt = (emoji: string, from: string, to: string) => (
  <div className="grid size-[220px] place-items-center rounded-[72px] text-[104px]" style={{ background: `linear-gradient(140deg, ${from}, ${to})` }}>
    {emoji}
  </div>
);
const INTRO: IntroPage[] = [
  { art: introArt("🌱", "#D3F9D8", "#8CE99A"), title: "하루 한 줄이면 충분해요", text: "길게 쓰지 않아도 괜찮아요. 오늘 기분만 남겨 보세요." },
  { art: introArt("📅", "#D0EBFF", "#74C0FC"), title: "지난 날이 한눈에", text: "달력에서 그날의 마음을 다시 꺼내 볼 수 있어요." },
  { art: introArt("🔒", "#E5DBFF", "#B197FC"), title: "나만 볼 수 있어요", text: "적은 글은 이 휴대폰 안에만 남아요." },
];

function IntroDemo() {
  const [show, setShow] = useState(true);
  return (
    <ScreenRoot>
      <StatusBar />
      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <span className="text-[64px]">🌱</span>
        <div className="text-[24px] font-bold">반가워요!</div>
        <button type="button" onClick={() => setShow(true)} className="h-11 px-4 text-[15px] font-semibold text-[var(--brand)]">
          소개 다시 보기
        </button>
      </div>
      {show && <OnboardingIntro pages={INTRO} onDone={() => setShow(false)} />}
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Gooey Segmented ───────────── */

const GOOEY_PERIODS = ["오늘", "이번 주", "이번 달"];
const GOOEY_STEPS = [
  { value: "8,240보", line: "어제보다 1,120보 더 걸었어요" },
  { value: "52,310보", line: "하루 평균 7,473보예요" },
  { value: "214,900보", line: "하루 평균 7,163보예요" },
];

function GooeyDemo() {
  const [tab, setTab] = useState(0);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex-1 px-5 pt-3" style={{ background: BG }}>
        <h1 className="pb-5 text-[28px] font-bold tracking-tight">걸음 수</h1>
        <XRay label="GooeySegmentedControl">
          <GooeySegmented labels={GOOEY_PERIODS} selected={tab} onChange={setTab} />
        </XRay>
        <div className="mt-4 rounded-[24px] bg-white p-6" aria-live="polite">
          <div className="text-[14px] text-black/50">{GOOEY_PERIODS[tab]} 걸음</div>
          <div className="mt-1 text-[34px] font-extrabold tracking-[-0.02em]">{GOOEY_STEPS[tab].value}</div>
          <div className="mt-1 text-[15px] text-black/50">{GOOEY_STEPS[tab].line}</div>
        </div>
        <p className="px-1 pt-4 text-[14px] leading-relaxed text-black/45">
          맨 오른쪽 탭을 눌러 보세요. 선택 표시가 젤리처럼 늘어나고, 가운데가 가늘어졌다가 끊어지듯 안착해요.
        </p>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Fan Card Stack ───────────── */

const FAN_CARDS = [
  { id: "blue", label: "파랑 카드", sub: "생활비 · 1234", colors: ["#3182F6", "#1B64DA"] },
  { id: "mint", label: "민트 카드", sub: "교통 · 5678", colors: ["#00A661", "#00784A"] },
  { id: "coral", label: "코랄 카드", sub: "쇼핑 · 9012", colors: ["#F04452", "#C81E3A"] },
  { id: "violet", label: "보라 카드", sub: "여행 · 3456", colors: ["#7C3AED", "#5B21B6"] },
  { id: "amber", label: "노랑 카드", sub: "저축 · 7890", colors: ["#FF9500", "#E67700"] },
];

function FanDemo() {
  const [picked, setPicked] = useState(2);
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex-1 px-5 pt-3" style={{ background: BG }}>
        <h1 className="pb-1 text-[28px] font-bold tracking-tight">결제 카드</h1>
        <p className="pb-2 text-[15px] text-black/50" aria-live="polite">
          {FAN_CARDS[picked].label}로 결제해요
        </p>
        <div className="flex justify-center">
          <XRay label="FanCardStack">
            <FanCardStack
              items={FAN_CARDS}
              selected={picked}
              onSelect={setPicked}
              renderCard={(card) => (
                <div
                  className="flex h-full flex-col justify-between rounded-[24px] p-5 text-white shadow-[0_16px_32px_-12px_rgba(15,23,42,.45)]"
                  style={{ background: `linear-gradient(150deg, ${card.colors[0]}, ${card.colors[1]})` }}
                >
                  <div className="text-[15px] font-bold">{card.label}</div>
                  <div>
                    <div className="text-[13px] text-white/70">{card.sub}</div>
                    <div className="mt-1 text-[17px] font-bold tracking-[0.14em]">•••• {card.sub.slice(-4)}</div>
                  </div>
                </div>
              )}
            />
          </XRay>
        </div>
        <p className="px-1 pt-3 text-[14px] leading-relaxed text-black/45">
          카드 더미를 눌러 부채꼴로 펼친 뒤 다른 카드를 골라 보세요. 바깥을 누르면 선택 없이 접혀요.
        </p>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── Progress Ring ───────────── */

/** 시연 화면용 눌림 버튼 */
function Tap({ children, onClick, className, style }: { children: ReactNode; onClick: () => void; className: string; style?: CSSProperties }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={onClick} className={className} style={style}>
      {children}
    </motion.button>
  );
}

function DemoPage({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <ScreenRoot>
      <div style={{ background: BG }}>
        <StatusBar />
      </div>
      <div className="flex-1 px-5 pt-3" style={{ background: BG }}>
        <h1 className="pb-4 text-[28px] font-bold tracking-tight">{title}</h1>
        {children}
        <p className="px-1 pt-4 text-[14px] leading-relaxed text-black/45">{hint}</p>
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

function RingDemo() {
  const GOAL = 10000;
  const [steps, setSteps] = useState(7200);
  return (
    <DemoPage title="오늘 걸음" hint="[+1,000걸음]을 눌러 링을 채워 보세요. 100%를 넘는 순간 진동이 묵직하게 와요.">
      <div className="flex flex-col items-center rounded-[24px] bg-white p-6">
        <XRay label="ProgressRing">
          <ProgressRing progress={steps / GOAL} size={168} label="걸음 목표">
            <div className="text-[30px] font-extrabold tracking-tight tabular-nums">{steps.toLocaleString()}</div>
            <div className="text-[13px] text-black/45">목표 {GOAL.toLocaleString()}</div>
          </ProgressRing>
        </XRay>
        <div className="mt-5 flex w-full gap-2">
          <Tap onClick={() => setSteps((v) => v + 1000)} className="h-12 flex-1 rounded-[14px] text-[15px] font-bold text-white" style={{ background: "var(--brand)" }}>
            +1,000걸음
          </Tap>
          <Tap onClick={() => setSteps(4200)} className="h-12 rounded-[14px] bg-black/[.05] px-4 text-[15px] font-semibold">
            처음부터
          </Tap>
        </div>
      </div>
    </DemoPage>
  );
}

/* ───────────── Live Tracker ───────────── */

const TRACK_STEPS = ["주문 접수", "준비 중", "가는 중", "도착"];
const TRACK_ETA = ["약 25분 남음", "약 18분 남음", "약 6분 남음", ""];

function TrackerDemo() {
  const [at, setAt] = useState(0);
  return (
    <DemoPage title="주문 현황" hint="[다음 단계]를 눌러 보세요. 사이 막대가 차오르고, 마지막 단계에서 진동이 묵직해져요.">
      <div className="rounded-[24px] bg-white p-5">
        <XRay label="LiveTracker">
          <LiveTracker steps={TRACK_STEPS} current={at} eta={TRACK_ETA[at]} />
        </XRay>
      </div>
      <div className="mt-4 flex gap-2">
        <Tap
          onClick={() => setAt((v) => Math.min(TRACK_STEPS.length - 1, v + 1))}
          className="h-12 flex-1 rounded-[14px] text-[15px] font-bold text-white"
          style={{ background: "var(--brand)" }}
        >
          다음 단계
        </Tap>
        <Tap onClick={() => setAt(0)} className="h-12 rounded-[14px] bg-black/[.05] px-4 text-[15px] font-semibold">
          처음부터
        </Tap>
      </div>
    </DemoPage>
  );
}

/* ───────────── Step Wizard ───────────── */

const WIZ_KINDS = ["커트", "염색", "펌", "드라이"];
const WIZ_TIMES = ["오늘 오후 2시", "오늘 오후 4시", "내일 오전 11시"];

function WizardDemo() {
  const [kind, setKind] = useState<number | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const chips = (list: string[], v: number | null, set: (i: number) => void) => (
    <div className="flex flex-wrap gap-2">
      {list.map((x, i) => (
        <Tap
          key={x}
          onClick={() => set(i)}
          className="rounded-full px-4 py-2.5 text-[15px] font-semibold"
          style={v === i ? { background: "var(--brand)", color: "white" } : { background: "rgba(0,0,0,.05)" }}
        >
          {x}
        </Tap>
      ))}
    </div>
  );
  return (
    <DemoPage title="예약하기" hint="하나를 고르고 [다음]을 눌러 보세요. 질문이 옆으로 밀리고 위 막대가 차올라요.">
      <div className="rounded-[24px] bg-white p-5">
        <XRay label="StepWizard">
          <StepWizard
            steps={[
              { title: "어떤 걸 받으세요?", content: chips(WIZ_KINDS, kind, setKind), ready: kind !== null },
              { title: "언제 갈까요?", content: chips(WIZ_TIMES, time, setTime), ready: time !== null },
              {
                title: "이대로 예약할까요?",
                content: (
                  <div className="rounded-[16px] bg-black/[.04] p-4 text-[15px] leading-relaxed">
                    {kind !== null ? WIZ_KINDS[kind] : "-"} · {time !== null ? WIZ_TIMES[time] : "-"}
                  </div>
                ),
              },
            ]}
            finish={
              <Tap
                onClick={() => setDone(true)}
                className="h-12 w-full rounded-[14px] text-[15px] font-bold text-white"
                style={{ background: done ? "#00A661" : "var(--brand)" }}
              >
                {done ? "예약했어요" : "예약하기"}
              </Tap>
            }
          />
        </XRay>
      </div>
    </DemoPage>
  );
}

/* ───────────── Flip Card ───────────── */

function FlipDemo() {
  return (
    <DemoPage title="오늘의 카드" hint="카드를 눌러 뒤집어 보세요. 다시 누르면 앞면으로 돌아와요.">
      <XRay label="FlipCard">
        <FlipCard
          label="오늘의 카드"
          height={300}
          front={
            <div
              className="flex h-full flex-col items-center justify-center rounded-[24px] text-white shadow-[0_16px_32px_-12px_rgba(15,23,42,.45)]"
              style={{ background: "linear-gradient(150deg, var(--brand), #1B2A4A)" }}
            >
              <div className="text-[40px]">✦</div>
              <div className="mt-2 text-[17px] font-bold">눌러서 뒤집기</div>
            </div>
          }
          back={
            <div className="flex h-full flex-col justify-center rounded-[24px] bg-white p-6 shadow-[0_16px_32px_-12px_rgba(15,23,42,.25)]">
              <div className="text-[14px] text-black/45">오늘의 한 줄</div>
              <div className="mt-2 text-[24px] font-extrabold leading-snug">작은 행운이 찾아와요</div>
              <div className="mt-3 text-[15px] leading-relaxed text-black/55">미뤄 둔 연락을 먼저 해 보세요.</div>
            </div>
          }
        />
      </XRay>
    </DemoPage>
  );
}

/* ───────────── Streaming Text ───────────── */

const ANSWERS = [
  "좋아요. 이번 주 일정을 세 줄로 정리했어요. 월요일엔 발표 준비, 수요일엔 팀 점심, 금요일엔 보고서 마감이 있어요.",
  "짧게 다듬어 봤어요. 다음 주 화요일 오후 3시에 만나면 어떨까요? 편하신 시간을 알려 주시면 맞출게요.",
];

function StreamDemo() {
  const [k, setK] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <DemoPage title="물어보기" hint="[다시 쓰기]를 눌러 답이 한 글자씩 나오는 걸 보세요. 다 쓰면 짧게 진동해요.">
      <div className="flex flex-col gap-3">
        <div className="self-end rounded-[20px] rounded-br-[6px] px-4 py-3 text-[15px] text-white" style={{ background: "var(--brand)" }}>
          {k % 2 ? "약속 잡는 메일 다듬어 줘" : "이번 주 일정 정리해 줘"}
        </div>
        <XRay label="StreamingText">
          <div className="min-h-[132px] rounded-[20px] rounded-bl-[6px] bg-white px-4 py-3">
            <StreamingText key={k} text={ANSWERS[k % 2]} onDone={() => setDone(true)} className="text-[15px] leading-relaxed" />
          </div>
        </XRay>
        <Tap
          onClick={() => {
            setDone(false);
            setK((x) => x + 1);
          }}
          className="h-12 rounded-[14px] text-[15px] font-bold text-white"
          style={{ background: "var(--brand)" }}
        >
          {done ? "다시 쓰기" : "쓰는 중…"}
        </Tap>
      </div>
    </DemoPage>
  );
}

/* ───────────── Live Value Flash ───────────── */

const LIVE_ROWS = [
  { name: "우리 팀 승리", base: 54 },
  { name: "무승부", base: 18 },
  { name: "상대 팀 승리", base: 28 },
];

function FlashDemo() {
  const [v, setV] = useState(LIVE_ROWS.map((r) => r.base));
  const nudge = (d: number) => setV((x) => x.map((n, i) => (i === 0 ? n + d : i === 2 ? n - d : n)));
  return (
    <DemoPage title="실시간 예측" hint="[오르기]·[내리기]를 눌러 보세요. 숫자 바탕이 번쩍이고 화살표가 붙어요.">
      <XRay label="ValueFlash">
        <div className="rounded-[24px] bg-white p-5">
          {LIVE_ROWS.map((r, i) => (
            <div key={r.name} className="flex items-center justify-between py-2.5 text-[16px]">
              <span>{r.name}</span>
              <ValueFlash value={v[i]} format={(n) => `${n}%`} label={r.name} className="text-[17px] font-bold" />
            </div>
          ))}
        </div>
      </XRay>
      <div className="mt-4 flex gap-2">
        <Tap onClick={() => nudge(3)} className="h-12 flex-1 rounded-[14px] text-[15px] font-bold text-white" style={{ background: "#F04452" }}>
          오르기
        </Tap>
        <Tap onClick={() => nudge(-3)} className="h-12 flex-1 rounded-[14px] text-[15px] font-bold text-white" style={{ background: "#3182F6" }}>
          내리기
        </Tap>
      </div>
    </DemoPage>
  );
}

/* ───────────── Breathing Circle ───────────── */

function BreathDemo() {
  const [on, setOn] = useState(false);
  const [cycles, setCycles] = useState(0);
  return (
    <DemoPage title="숨 고르기" hint="[시작]을 누르고 원을 따라 숨을 쉬어 보세요. 들이쉬기와 내쉬기가 바뀔 때 진동이 와요.">
      <div className="flex flex-col items-center rounded-[24px] bg-white p-6">
        <XRay label="BreathingCircle">
          <BreathingCircle running={on} size={200} onCycle={setCycles} />
        </XRay>
        <div className="mt-3 text-[14px] text-black/45">{cycles}번 쉬었어요</div>
        <Tap
          onClick={() => setOn((x) => !x)}
          className="mt-4 h-12 w-full rounded-[14px] text-[15px] font-bold text-white"
          style={{ background: on ? "#4E5968" : "var(--brand)" }}
        >
          {on ? "멈추기" : "시작"}
        </Tap>
      </div>
    </DemoPage>
  );
}

/* ───────────── Floating Hearts ───────────── */

function HeartsDemo() {
  const [n, setN] = useState(1280);
  return (
    <DemoPage title="응원하기" hint="하트 버튼을 빠르게 여러 번 눌러 보세요.">
      <div className="flex flex-col items-center rounded-[24px] bg-white px-6 pb-6 pt-44">
        <XRay label="FloatingHearts">
          <FloatingHearts count={n} onTap={() => setN((x) => x + 1)} label="응원하기" height={170} />
        </XRay>
        <div className="mt-3 text-[22px] font-extrabold tabular-nums">{n.toLocaleString()}</div>
        <div className="text-[13px] text-black/45">오늘 모인 응원</div>
      </div>
    </DemoPage>
  );
}

/* ───────────── Mini Player ───────────── */

function PlayerDemo() {
  return (
    <DemoPage title="지금 듣는 곡" hint="재생 버튼을 누른 뒤 막대를 눌러 펼쳐 보세요. 다시 누르면 접혀요.">
      <div className="flex min-h-[420px] flex-col justify-end">
        <XRay label="MiniPlayer">
          <MiniPlayer title="새벽 산책" subtitle="잔잔한 밴드" />
        </XRay>
      </div>
    </DemoPage>
  );
}

/* ───────────── Drag Map Pin ───────────── */

const PIN_SPOTS = [
  { x: 140, y: 100, label: "역 1번 출구 앞" },
  { x: 300, y: 228, label: "공원 정문" },
  { x: 430, y: 372, label: "도서관 건너편" },
  { x: 180, y: 380, label: "시장 입구" },
];

function PinDemo() {
  const [at, setAt] = useState(1);
  const [called, setCalled] = useState(-1);
  return (
    <DemoPage title="어디서 탈까요" hint="지도를 끌었다 놓아 보세요. 핀이 들렸다가 가까운 장소에 맞춰 내려앉아요.">
      <XRay label="DragPin">
        <DragPin spots={PIN_SPOTS} value={at} onChange={setAt} height={320} />
      </XRay>
      <Tap
        onClick={() => {
          haptic("mediumImpact");
          setCalled(called === at ? -1 : at);
        }}
        className="mt-4 h-12 w-full rounded-[14px] text-[15px] font-bold text-white"
        style={{ background: called === at ? "#191F28" : "var(--brand)" }}
      >
        {called === at ? "차를 불렀어요 ✓ 누르면 취소" : `${PIN_SPOTS[at].label}에서 타기`}
      </Tap>
    </DemoPage>
  );
}

/* ───────────── Scan Frame ───────────── */

function ScanDemo() {
  const [state, setState] = useState<"idle" | "scan" | "found">("idle");
  useEffect(() => {
    if (state !== "scan") return;
    const id = setTimeout(() => setState("found"), 1800);
    return () => clearTimeout(id);
  }, [state]);
  return (
    <DemoPage title="잎 사진으로 찾기" hint="[찍기]를 눌러 보세요. 잠시 찾다가 틀이 조여지며 진동이 와요.">
      <XRay label="ScanFrame">
        <ScanFrame found={state === "found"} hint={state === "idle" ? "잎을 틀 안에 맞춰 주세요" : "찾는 중…"} foundLabel="몬스테라 같아요" height={320}>
          <div className="absolute inset-0 grid place-items-center text-[110px] opacity-80">🌿</div>
        </ScanFrame>
      </XRay>
      <Tap
        onClick={() => setState(state === "found" ? "idle" : "scan")}
        className="mt-4 h-12 w-full rounded-[14px] text-[15px] font-bold text-white"
        style={{ background: "var(--brand)" }}
      >
        {state === "found" ? "다시 찍기" : state === "scan" ? "찾는 중…" : "찍기"}
      </Tap>
    </DemoPage>
  );
}

/* ───────────── Hold to Compare ───────────── */

function CompareDemo() {
  return (
    <DemoPage title="보정한 사진" hint="사진을 누르고 있어 보세요. 손을 떼면 다시 바뀐 모습이 보여요.">
      <XRay label="HoldCompare">
        <HoldCompare
          label="보정한 사진"
          height={340}
          before={<div className="h-full w-full" style={{ background: "linear-gradient(160deg, #9AA3AD, #5B636C)" }} />}
          after={<div className="h-full w-full" style={{ background: "linear-gradient(160deg, #FFB86B, #E8577A 55%, #5B3FD9)" }} />}
        />
      </XRay>
    </DemoPage>
  );
}

/* ───────────── Page Turn ───────────── */

const BOOK = [
  "아침마다 같은 길을 걸었다. 다른 것은 날씨와 내 마음뿐이었는데, 그 둘이 모든 것을 바꾸어 놓곤 했다.",
  "모퉁이 빵집은 늘 같은 시간에 문을 열었다. 나는 그 냄새로 하루가 시작되었다는 것을 알았다.",
  "어느 날 빵집 앞에 작은 의자가 하나 놓였다. 누가 앉으라고 둔 것인지는 끝내 알 수 없었다.",
  "그래서 나는 그 의자에 앉아 보았다. 길은 그대로였지만, 처음으로 그 길이 나를 보는 것 같았다.",
];

function PageDemo() {
  return (
    <DemoPage title="읽던 책" hint="오른쪽을 눌러 넘겨 보세요. 왼쪽으로 밀어도 넘어가요.">
      <XRay label="PageTurn">
        <PageTurn pages={BOOK} height={360} label="아침 산책" />
      </XRay>
    </DemoPage>
  );
}

export const SCREENS: Record<ItemId, ComponentType> = {
  "fintech-wallet": FintechKit,
  "secure-onboarding": AuthKit,
  "social-discovery": SocialKit,
  "delivery-status": DeliveryKit,
  "local-market": MarketKit,
  "health-habit": HealthKit,
  "media-reader": MediaKit,
  "ai-assistant": AiKit,
  "rolling-counter": RollingDemo,
  "slide-to-act": SlideDemo,
  "snapping-sheet": SheetDemo,
  "collapsing-sliver-header": HeaderDemo,
  "hero-card": HeroDemo,
  "swipe-action-row": SwipeDemo,
  "morphing-action-button": MorphDemo,
  "spring-toggle": ToggleDemo,
  "rubber-band-refresh": RefreshDemo,
  "tactile-keypad": KeypadDemo,
  "haptic-slider": SliderDemo,
  "scrubbing-chart": ChartDemo,
  "confetti-burst": ConfettiDemo,
  "swipe-card-deck": DeckDemo,
  "context-menu": MenuDemo,
  "floating-pill": PillDemo,
  "magnetic-fab": FabDemo,
  "skeleton-shimmer": SkeletonDemo,
  "container-transform": TransformDemo,
  "sticky-tab-sync": StickyDemo,
  "pinch-zoom": ZoomDemo,
  "scrollytelling-bento": BentoDemo,
  "parallax-card": ParallaxDemo,
  "stacked-card-modal": ModalDemo,
  "reorder-list": ReorderDemo,
  "undo-snackbar": UndoDemo,
  "expandable-tile": ExpandDemo,
  "shake-field": ShakeDemo,
  "snap-carousel": CarouselDemo,
  "filter-chips": FilterDemo,
  "wheel-picker": WheelDemo,
  "double-tap-like": LikeDemo,
  "coach-mark": CoachDemo,
  "onboarding-intro": IntroDemo,
  "gooey-segmented": GooeyDemo,
  "fan-card-stack": FanDemo,
  "progress-ring": RingDemo,
  "live-tracker": TrackerDemo,
  "step-wizard": WizardDemo,
  "flip-card": FlipDemo,
  "streaming-text": StreamDemo,
  "value-flash": FlashDemo,
  "breathing-circle": BreathDemo,
  "floating-hearts": HeartsDemo,
  "mini-player": PlayerDemo,
  "drag-pin": PinDemo,
  "scan-frame": ScanDemo,
  "hold-compare": CompareDemo,
  "page-turn": PageDemo,
};
