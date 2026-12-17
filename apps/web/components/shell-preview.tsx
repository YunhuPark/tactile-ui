"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { metricStep, type AppSpec, type IconName, type TabSpec } from "@/lib/generated/scaffold";
import { haptic } from "@/lib/haptics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { Press } from "@/components/screens";
import { CollapsingScreen, Skeleton } from "@/components/motions/collapsing-header";
import { HeroTxList, type Tx } from "@/components/motions/hero-cards";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";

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

function Dashboard({ t, i }: { t: TabSpec; i: number }) {
  const loading = useLoading();
  const [value, setValue] = useState(t.metricValue);
  const [open, setOpen] = useState(false);
  const sheet = useRef<SnappingSheetHandle>(null);
  return (
    <>
      <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
        <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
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
              <div className="mt-4 flex">
                <Press primary onClick={() => setOpen(true)}>
                  {t.ctaLabel}
                </Press>
              </div>
            </div>
            <h2 className="mb-2 mt-6 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
            <XRay label="HeroCard">{loading ? <ListSkeleton /> : <HeroTxList txs={toTxs(t, i)} />}</XRay>
          </div>
        </CollapsingScreen>
      </XRay>
      {open && (
        <XRay label="SnappingSheet" className="absolute inset-0 z-40">
          <SnappingSheet ref={sheet} modal detents={[0.5, 0.9]} onDismiss={() => setOpen(false)}>
            <div className="px-5 pt-1">
              <div className="text-[22px] font-extrabold">{t.ctaLabel}</div>
              <div className="mt-1 text-[14px] text-black/50">{t.metricLabel}에 반영됩니다</div>
              <XRay label="SlideToAct" className="mt-10">
                <SlideToAct
                  label={`밀어서 ${t.ctaLabel}`}
                  onComplete={async () => {
                    await new Promise((r) => setTimeout(r, 400));
                    setValue((v) => v + metricStep(t.metricValue));
                    await sheet.current?.dismiss();
                  }}
                />
              </XRay>
            </div>
          </SnappingSheet>
        </XRay>
      )}
    </>
  );
}

function Feed({ t, i }: { t: TabSpec; i: number }) {
  const loading = useLoading();
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="px-4 pb-8">
          <h2 className="mb-2 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
          <XRay label="HeroCard">{loading ? <ListSkeleton /> : <HeroTxList txs={toTxs(t, i)} />}</XRay>
        </div>
      </CollapsingScreen>
    </XRay>
  );
}

function Action({ t }: { t: TabSpec }) {
  const [sel, setSel] = useState(0);
  const [round, setRound] = useState(0);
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
            <XRay label="SlideToAct" className="mt-7">
              <SlideToAct
                key={round}
                label={`밀어서 ${t.ctaLabel}`}
                onComplete={async () => {
                  await new Promise((r) => setTimeout(r, 900));
                  setRound((x) => x + 1);
                }}
              />
            </XRay>
          </div>
        </div>
      </CollapsingScreen>
    </XRay>
  );
}

function Profile({ t }: { t: TabSpec }) {
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="space-y-2 px-4 pb-8">
          {t.items.map((it, j) => (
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

export function ShellPreview({ spec }: { spec: AppSpec }) {
  const [tab, setTab] = useState(0);
  const t = spec.tabs[Math.min(tab, spec.tabs.length - 1)];
  const i = spec.tabs.indexOf(t);
  return (
    <ScreenRoot>
      <div className="shrink-0" style={{ background: BG }}>
        <StatusBar />
      </div>
      <div key={i} className="relative flex min-h-0 flex-1 flex-col">
        {t.kind === "dashboard" && <Dashboard t={t} i={i} />}
        {t.kind === "feed" && <Feed t={t} i={i} />}
        {t.kind === "action" && <Action t={t} />}
        {t.kind === "profile" && <Profile t={t} />}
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
