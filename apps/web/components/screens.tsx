"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type ComponentType } from "react";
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

const BG = "#F2F4F6";

const TXS: Tx[] = [
  { id: 1, name: "스타벅스 역삼점", amount: -6500, date: "오늘 08:12", emoji: "☕" },
  { id: 2, name: "월급", amount: 3200000, date: "12월 10일", emoji: "💰" },
  { id: 3, name: "쿠팡", amount: -42800, date: "12월 9일", emoji: "📦" },
  { id: 4, name: "김토스", amount: -30000, date: "12월 8일", emoji: "🙂" },
  { id: 5, name: "GS25", amount: -3200, date: "12월 8일", emoji: "🏪" },
  { id: 6, name: "넷플릭스", amount: -17000, date: "12월 7일", emoji: "🎬" },
];

export function Press({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={() => {
        haptic("lightImpact");
        onClick();
      }}
      className="h-12 flex-1 rounded-[14px] text-[15px] font-bold"
      style={
        primary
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
            setTxs((t) => [{ id: Date.now(), name: "김토스", amount: -amount, date: "방금", emoji: "🙂" }, ...t]);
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
          <div className="text-[15px] text-black/50">김토스님에게</div>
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
  { id: 1, from: "토스뱅크", text: "12월 이자 1,284원이 들어왔어요", time: "방금", emoji: "🏦" },
  { id: 2, from: "쿠팡", text: "주문하신 상품이 배송을 시작했어요", time: "10분 전", emoji: "📦" },
  { id: 3, from: "김토스", text: "점심값 12,000원 보냈어요", time: "1시간 전", emoji: "🙂" },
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
        <div className="border-b border-black/5 pb-3 text-center text-[17px] font-bold">김토스</div>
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

export const SCREENS: Record<ItemId, ComponentType> = {
  "fintech-wallet": FintechKit,
  "secure-onboarding": AuthKit,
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
};
