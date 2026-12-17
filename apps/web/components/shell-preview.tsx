"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { metricStep, motionTabs, toggleItems, weekPoints, type AppSpec, type IconName, type ShellMotion, type TabSpec } from "@/lib/generated/scaffold";
import { haptic } from "@/lib/haptics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { Press } from "@/components/screens";
import { CollapsingScreen, Skeleton } from "@/components/motions/collapsing-header";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { ContextMenu } from "@/components/motions/context-menu";
import { FloatingPill, type PillContent } from "@/components/motions/floating-pill";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { HeroTxList, type Tx } from "@/components/motions/hero-cards";
import { MagneticFab } from "@/components/motions/magnetic-fab";
import { MorphingButton } from "@/components/motions/morphing-button";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { ScrubbingChart } from "@/components/motions/scrubbing-chart";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";
import { SpringToggle } from "@/components/motions/spring-toggle";
import { SwipeActionRow } from "@/components/motions/swipe-action-row";

const BG = "#F2F4F6";

const ICON_PATH: Record<IconName, string> = {
  home: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5",
  favorite: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z",
  person: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  chat: "M4 5h16v11H8l-4 4z",
  shopping: "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2",
  wallet: "M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H3zM3 7l12-3v3M17 13h.01",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6.9 7.2 5 7 4 10l2 1v1.8l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z",
  explore: "M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z",
  play: "M12 21a9 9 0 100-18 9 9 0 000 18zM10 8.5v7l6-3.5z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  notifications: "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4",
};

const toTxs = (t: TabSpec, tabIndex: number): Tx[] =>
  t.items.map((name, j) => ({ id: tabIndex * 100 + j, name, emoji: Array.from(name.trim())[0] ?? "•" }));

function useLoading(ms = 900) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return loading;
}

function ListSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white p-4">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-3.5 w-36" />
        </div>
      ))}
    </div>
  );
}

type ScreenProps = {
  t: TabSpec;
  i: number;
  /** 이 탭에 고른 기법이 들어가는지 */
  on: (m: ShellMotion) => boolean;
  celebrate: (title: string, detail: string) => void;
};
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const TRASH = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </svg>
);
const TO_TOP = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 4h14M12 20V9M7 13l5-5 5 5" />
  </svg>
);

/** 목록 상태: 지우기 · 맨 위로 · 새로 만들기 · 새로고침 (생성되는 코드와 같은 동작) */
function useRows(t: TabSpec, i: number) {
  const [rows, setRows] = useState(() => toTxs(t, i));
  const added = useRef(0);
  return {
    rows,
    remove: (id: number) => setRows((r) => r.filter((x) => x.id !== id)),
    toTop: (tx: Tx) => setRows((r) => [tx, ...r.filter((x) => x.id !== tx.id)]),
    add: () => {
      const n = ++added.current;
      setRows((r) => [{ id: i * 100 + 50 + n, name: `새 항목 ${n}`, emoji: "+" }, ...r]);
    },
    refresh: async () => {
      await wait(900);
      setRows(toTxs(t, i));
    },
  };
}

function Rows({ list, on }: { list: ReturnType<typeof useRows>; on: ScreenProps["on"] }) {
  const swipe = on("swipe-action-row");
  const menu = on("context-menu");
  const wrapRow = (tx: Tx, row: ReactNode) => {
    if (menu) {
      row = (
        <ContextMenu
          label={tx.name}
          ghost={
            <div className="flex items-center gap-3 rounded-[16px] bg-white p-4">
              <div className="grid size-10 place-items-center rounded-full text-[18px]" style={{ background: "color-mix(in srgb, var(--brand) 12%, white)" }}>
                {tx.emoji}
              </div>
              <div className="text-[15px] font-semibold">{tx.name}</div>
            </div>
          }
          actions={[
            { label: "맨 위로", icon: TO_TOP, onSelect: () => list.toTop(tx) },
            { label: "삭제", icon: TRASH, destructive: true, onSelect: () => list.remove(tx.id) },
          ]}
        >
          {row}
        </ContextMenu>
      );
    }
    if (!swipe) return row;
    return (
      <div className="overflow-hidden rounded-[20px]">
        <SwipeActionRow label={tx.name} actions={[{ label: "삭제", color: "#F04452", icon: TRASH, onAction: () => list.remove(tx.id) }]}>
          {row}
        </SwipeActionRow>
      </div>
    );
  };
  if (!list.rows.length) return <p className="rounded-[20px] bg-white py-10 text-center text-[14px] text-black/40">목록을 모두 비웠어요</p>;
  return <HeroTxList txs={list.rows} wrapRow={swipe || menu ? wrapRow : undefined} />;
}

function AmountSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <XRay label="HapticSlider" className="mt-6">
      <div className="flex items-baseline justify-between text-[14px] text-black/50">
        수량 <b className="text-[17px] text-[#191F28]">{value}개</b>
      </div>
      <HapticSlider label="수량" value={value} min={1} max={10} step={1} format={(v) => `${v}개`} onChange={onChange} />
    </XRay>
  );
}

function Fab({ onPress }: { onPress: () => void }) {
  return (
    <XRay label="MagneticFab" className="pointer-events-none absolute inset-0 z-30">
      <MagneticFab label="새로 만들기" top={0} bottom={0} onPress={onPress}>
        +
      </MagneticFab>
    </XRay>
  );
}

function Dashboard({ t, i, on, celebrate }: ScreenProps) {
  const loading = useLoading();
  const list = useRows(t, i);
  const [value, setValue] = useState(t.metricValue);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(3);
  const sheet = useRef<SnappingSheetHandle>(null);
  const done = async () => {
    setValue((v) => v + metricStep(t.metricValue) * (on("haptic-slider") ? amount : 1));
    await sheet.current?.dismiss();
    celebrate(`${t.ctaLabel} 완료`, `${t.metricLabel}에 반영됐어요`);
  };
  return (
    <>
      <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
        <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG} onRefresh={on("rubber-band-refresh") ? list.refresh : undefined}>
          <div className="px-4 pb-8">
            <div className="rounded-[24px] bg-white p-5">
              <div className="text-[14px] text-black/50">{t.metricLabel}</div>
              <XRay label="RollingCounter" className="mt-1.5 min-h-[40px]">
                {loading ? (
                  <Skeleton className="h-9 w-48" />
                ) : (
                  <RollingCounter value={value} suffix={t.metricSuffix} className="text-[30px] font-extrabold tracking-[-0.02em]" />
                )}
              </XRay>
              {on("scrubbing-chart") && (
                <XRay label="ScrubbingChart" className="mt-3 min-h-[150px]">
                  {!loading && <ScrubbingChart points={weekPoints(t.metricValue)} format={(v) => v.toLocaleString() + t.metricSuffix} label={`${t.metricLabel} 일주일 흐름`} />}
                </XRay>
              )}
              <div className="mt-4 flex">
                <Press primary onClick={() => setOpen(true)}>
                  {t.ctaLabel}
                </Press>
              </div>
            </div>
            <h2 className="mb-2 mt-6 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
            <XRay label="HeroCard">{loading ? <ListSkeleton /> : <Rows list={list} on={on} />}</XRay>
          </div>
        </CollapsingScreen>
        {on("magnetic-fab") && <Fab onPress={list.add} />}
      </XRay>
      {open && (
        <XRay label="SnappingSheet" className="absolute inset-0 z-40">
          <SnappingSheet ref={sheet} modal detents={[0.5, 0.9]} onDismiss={() => setOpen(false)}>
            <div className="px-5 pt-1">
              <div className="text-[22px] font-extrabold">{t.ctaLabel}</div>
              <div className="mt-1 text-[14px] text-black/50">{t.metricLabel}에 반영됩니다</div>
              {on("haptic-slider") && <AmountSlider value={amount} onChange={setAmount} />}
              {on("morphing-action-button") ? (
                <XRay label="MorphingActionButton" className="mt-10">
                  <MorphingButton
                    label={t.ctaLabel}
                    onPress={async () => {
                      await wait(700);
                      setTimeout(done, 700); // 체크 표시를 잠깐 보여 준 뒤 닫는다
                    }}
                  />
                </XRay>
              ) : (
                <XRay label="SlideToAct" className="mt-10">
                  <SlideToAct
                    label={`밀어서 ${t.ctaLabel}`}
                    onComplete={async () => {
                      await wait(400);
                      await done();
                    }}
                  />
                </XRay>
              )}
            </div>
          </SnappingSheet>
        </XRay>
      )}
    </>
  );
}

function Feed({ t, i, on }: ScreenProps) {
  const loading = useLoading();
  const list = useRows(t, i);
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG} onRefresh={on("rubber-band-refresh") ? list.refresh : undefined}>
        <div className="px-4 pb-8">
          <h2 className="mb-2 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
          <XRay label="HeroCard">{loading ? <ListSkeleton /> : <Rows list={list} on={on} />}</XRay>
        </div>
      </CollapsingScreen>
      {on("magnetic-fab") && <Fab onPress={list.add} />}
    </XRay>
  );
}

function Action({ t, on, celebrate }: ScreenProps) {
  const [sel, setSel] = useState(0);
  const [round, setRound] = useState(0);
  const [amount, setAmount] = useState(3);
  const done = () => celebrate(`${t.ctaLabel} 완료`, "잘 처리됐어요");
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="px-4 pb-8">
          <div className="rounded-[24px] bg-white p-5">
            <div className="text-[17px] font-bold">{t.sectionLabel}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {t.items.map((it, j) => (
                <motion.button
                  key={it + j}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    haptic("selectionClick");
                    setSel(j);
                  }}
                  className="rounded-full px-3.5 py-2 text-[14px] font-semibold"
                  style={
                    sel === j
                      ? { background: "var(--brand)", color: "white" }
                      : { background: "rgba(0,0,0,.05)" }
                  }
                >
                  {it}
                </motion.button>
              ))}
            </div>
            {on("haptic-slider") && <AmountSlider value={amount} onChange={setAmount} />}
            {on("morphing-action-button") ? (
              <XRay label="MorphingActionButton" className="mt-7">
                <MorphingButton
                  key={round}
                  label={t.ctaLabel}
                  onPress={async () => {
                    await wait(900);
                    done();
                    setTimeout(() => setRound((x) => x + 1), 1600);
                  }}
                />
              </XRay>
            ) : (
              <XRay label="SlideToAct" className="mt-7">
                <SlideToAct
                  key={round}
                  label={`밀어서 ${t.ctaLabel}`}
                  onComplete={async () => {
                    await wait(900);
                    setRound((x) => x + 1);
                    done();
                  }}
                />
              </XRay>
            )}
          </div>
        </div>
      </CollapsingScreen>
    </XRay>
  );
}

function Profile({ t, on }: ScreenProps) {
  const switches = on("spring-toggle") ? toggleItems(t) : [];
  const [lit, setLit] = useState<number[]>(() => toggleItems(t).slice(0, 1));
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="space-y-2 px-4 pb-8">
          {t.items.map((it, j) => switches.includes(j) ? (
            <XRay key={it + j} label="SpringToggle">
              <div className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 text-[15px] font-semibold">
                {it}
                <SpringToggle label={it} value={lit.includes(j)} onChange={(v) => setLit((x) => (v ? [...x, j] : x.filter((y) => y !== j)))} />
              </div>
            </XRay>
          ) : (
            <motion.button
              key={it + j}
              whileTap={{ scale: 0.97 }}
              onClick={() => haptic("lightImpact")}
              className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 text-left text-[15px] font-semibold"
            >
              {it}
              <span className="text-black/25">›</span>
            </motion.button>
          ))}
        </div>
      </CollapsingScreen>
    </XRay>
  );
}

/** tab·onTab 을 주면 바깥에서 보고 있는 탭을 정한다(고른 기법이 있는 화면으로 데려갈 때). */
export function ShellPreview({ spec, tab: outer, onTab }: { spec: AppSpec; tab?: number; onTab?: (i: number) => void }) {
  const [inner, setInner] = useState(0);
  const i = Math.min(outer ?? inner, spec.tabs.length - 1);
  const t = spec.tabs[i];
  const setTab = onTab ?? setInner;
  const on = (m: ShellMotion) => spec.motions.includes(m) && motionTabs(spec, m).includes(i);

  const confetti = useRef<ConfettiHandle>(null);
  const [pill, setPill] = useState<PillContent | null>(null);
  const [wide, setWide] = useState(true);
  useEffect(() => {
    if (!pill) return;
    const id = setTimeout(() => setPill(null), 3000);
    return () => clearTimeout(id);
  }, [pill]);
  const hasConfetti = on("confetti-burst");
  const hasPill = on("floating-pill");
  const celebrate = useCallback(
    (title: string, detail: string) => {
      if (hasConfetti) confetti.current?.burst();
      if (!hasPill) return;
      setWide(true);
      setPill({ icon: "✓", title, detail, done: true });
    },
    [hasConfetti, hasPill],
  );
  const props = { t, i, on, celebrate };
  return (
    <ScreenRoot>
      <div className="shrink-0" style={{ background: BG }}>
        <StatusBar />
      </div>
      <div key={i} className="relative flex min-h-0 flex-1 flex-col">
        {t.kind === "dashboard" && <Dashboard {...props} />}
        {t.kind === "feed" && <Feed {...props} />}
        {t.kind === "action" && <Action {...props} />}
        {t.kind === "profile" && <Profile {...props} />}
      </div>
      <FloatingPill content={pill} expanded={wide} onToggle={() => setWide((x) => !x)} />
      <div className="pointer-events-none absolute inset-0 z-50">
        <Confetti ref={confetti} />
      </div>
      <nav className="relative z-10 flex h-[84px] shrink-0 border-t border-black/5 bg-white/95 pb-6 backdrop-blur">
        {spec.tabs.map((x, j) => (
          <button
            key={x.label + j}
            onClick={() => {
              if (j !== i) haptic("selectionClick");
              setTab(j);
            }}
            className="flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium"
            style={{ color: j === i ? "var(--brand)" : "rgba(0,0,0,.35)" }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={ICON_PATH[x.icon]} />
            </svg>
            {x.label}
          </button>
        ))}
      </nav>
      <HomeIndicator />
    </ScreenRoot>
  );
}
