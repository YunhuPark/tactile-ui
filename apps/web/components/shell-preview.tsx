"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { FAN_CARD, FAN_COUNT, FIELD, filterGroups, introPages, metricStep, motionTabs, PHOTO_COUNT, photoColors, photoTitle, switchItems, tabLine, tileBody, weekPoints, WHEN, type AppSpec, type IconName, type ShellMotion, type TabSpec } from "@/lib/generated/scaffold";
import { haptic } from "@/lib/haptics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { Press } from "@/components/screens";
import { CoachMark } from "@/components/motions/coach-mark";
import { CollapsingScreen, Skeleton } from "@/components/motions/collapsing-header";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { ContextMenu } from "@/components/motions/context-menu";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { ExpandableTile } from "@/components/motions/expandable-tile";
import { FanCardStack } from "@/components/motions/fan-card-stack";
import { FilterChips, FilterFade } from "@/components/motions/filter-chips";
import { FloatingPill, type PillContent } from "@/components/motions/floating-pill";
import { GooeySegmented } from "@/components/motions/gooey-segmented";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { HeroTxList, type Tx } from "@/components/motions/hero-cards";
import { MagneticFab } from "@/components/motions/magnetic-fab";
import { MorphingButton } from "@/components/motions/morphing-button";
import { OnboardingIntro } from "@/components/motions/onboarding-intro";
import { ReorderList, moveItem } from "@/components/motions/reorder-list";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { ScrubbingChart } from "@/components/motions/scrubbing-chart";
import { ShakeField, type ShakeFieldHandle } from "@/components/motions/shake-field";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { SnapCarousel } from "@/components/motions/snap-carousel";
import { SnappingSheet, type SnappingSheetHandle } from "@/components/motions/snapping-sheet";
import { SpringToggle } from "@/components/motions/spring-toggle";
import { SwipeActionRow } from "@/components/motions/swipe-action-row";
import { UndoSnackbar, useUndo } from "@/components/motions/undo-snackbar";
import { WheelPicker } from "@/components/motions/wheel-picker";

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
  brand: string;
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

/** 목록 상태: 지우기 · 되돌리기 · 옮기기 · 새로 만들기 · 새로고침 (생성되는 코드와 같은 동작) */
function useRows(t: TabSpec, i: number, on: ScreenProps["on"]) {
  const undo = useUndo();
  const [rows, setRows] = useState(() => toTxs(t, i));
  const [picked, setPicked] = useState<number[]>([]); // 켜진 필터. 비어 있으면 전체
  const added = useRef(0);
  const groups = filterGroups(t);
  // 기법을 빼면 켜 둔 필터도 함께 풀린 것으로 본다.
  const shown = on("filter-chips") && picked.length ? rows.filter((x) => picked.some((f) => groups[f]?.items.includes(x.id - i * 100))) : rows;
  return {
    rows: shown,
    filters: { labels: groups.map((g) => g.label), picked, setPicked },
    undo,
    remove: (tx: Tx) => {
      const at = rows.indexOf(tx);
      setRows((r) => r.filter((x) => x.id !== tx.id));
      if (on("undo-snackbar")) undo.show("한 줄을 지웠어요", () => setRows((r) => (r.some((x) => x.id === tx.id) ? r : [...r.slice(0, at), tx, ...r.slice(at)])));
    },
    move: (from: number, to: number) => setRows((r) => moveItem(r, r.indexOf(shown[from]), r.indexOf(shown[to]))),
    toTop: (tx: Tx) => setRows((r) => [tx, ...r.filter((x) => x.id !== tx.id)]),
    add: () => {
      const n = ++added.current;
      setPicked([]); // 새 줄이 걸러져 안 보이는 일이 없게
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
            { label: "삭제", icon: TRASH, destructive: true, onSelect: () => list.remove(tx) },
          ]}
        >
          {row}
        </ContextMenu>
      );
    }
    if (!swipe) return row;
    return (
      <div className="overflow-hidden rounded-[20px]">
        <SwipeActionRow label={tx.name} actions={[{ label: "삭제", color: "#F04452", icon: TRASH, onAction: () => list.remove(tx) }]}>
          {row}
        </SwipeActionRow>
      </div>
    );
  };
  if (!list.rows.length) return <p className="rounded-[20px] bg-white py-10 text-center text-[14px] text-black/40">{list.filters.picked.length ? "여기에 해당하는 항목이 없어요" : "목록을 모두 비웠어요"}</p>;
  const wrapList = (rowOf: (tx: Tx, handle?: ReactNode) => ReactNode) => (
    <XRay label="ReorderList">
      <ReorderList items={list.rows} keyOf={(x) => String(x.id)} labelOf={(x) => x.name} onReorder={list.move} renderItem={(x, _i, handle) => rowOf(x, handle)} />
    </XRay>
  );
  return <HeroTxList txs={list.rows} wrapRow={swipe || menu ? wrapRow : undefined} wrapList={on("reorder-list") ? wrapList : undefined} />;
}

/** 제목 아래 목록. 필터 버튼을 켜면 목록 위에 놓이고, 고를 때마다 목록이 새로 떠오른다. */
function List({ list, on, loading }: { list: ReturnType<typeof useRows>; on: ScreenProps["on"]; loading: boolean }) {
  const rows = <XRay label="HeroCard">{loading ? <ListSkeleton /> : <Rows list={list} on={on} />}</XRay>;
  if (!on("filter-chips")) return rows;
  return (
    <>
      <XRay label="FilterChips" className="-mx-4 mb-2">
        <FilterChips labels={list.filters.labels} selected={list.filters.picked} onChange={list.filters.setPicked} />
      </XRay>
      <FilterFade trigger={list.filters.picked.join()}>{rows}</FilterFade>
    </>
  );
}

/** 목록 위에 놓는 사진. 넘기는 사진을 켜면 여러 장, 좋아요만 켜면 한 장. 사진 자리는 브랜드 색에서 뽑은 색으로 채운다. */
function Photos({ t, brand, on }: { t: TabSpec; brand: string; on: ScreenProps["on"] }) {
  const [liked, setLiked] = useState<number[]>([]);
  const like = on("double-tap-like");
  const photos = t.items.slice(0, PHOTO_COUNT).map((x, j) => ({ id: String(j), title: photoTitle(x), colors: photoColors(brand, j) }));
  const card = (j: number) => {
    const art = (
      <div className={`flex h-full items-end p-5 text-[18px] font-bold text-white ${like ? "pr-[72px]" : ""}`} style={{ background: `linear-gradient(135deg, ${photos[j].colors.join(", ")})` }}>
        {photos[j].title}
      </div>
    );
    if (!like) return art;
    return (
      <DoubleTapLike liked={liked.includes(j)} onChange={(v) => setLiked((l) => (v ? [...l, j] : l.filter((x) => x !== j)))}>
        {art}
      </DoubleTapLike>
    );
  };
  if (!on("snap-carousel")) {
    return like ? (
      <XRay label="DoubleTapLike" className="mb-6 mt-4 h-[220px] overflow-hidden rounded-[24px]">
        {card(0)}
      </XRay>
    ) : null;
  }
  return (
    <XRay label="SnapCarousel" className="-mx-4 mb-4 mt-2">
      <SnapCarousel
        items={photos}
        keyOf={(p) => p.id}
        height={180}
        label="추천"
        renderItem={(p) => card(Number(p.id))}
      />
    </XRay>
  );
}

function Undo({ list }: { list: ReturnType<typeof useRows> }) {
  return (
    <XRay label="UndoSnackbar" className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-20">
      <UndoSnackbar state={list.undo} />
    </XRay>
  );
}

/** 확정하기 전에 채워야 하는 칸 */
function NameField({ field }: { field: RefObject<ShakeFieldHandle | null> }) {
  return (
    <XRay label="ShakeField" className="mt-5">
      <ShakeField ref={field} label={FIELD.label} validator={(v) => (v.trim() ? null : FIELD.error)} />
    </XRay>
  );
}
/** 칸이 비어 있으면 칸이 흔들리고, 던진 오류를 받은 버튼은 처음으로 돌아간다 */
const check = (field: RefObject<ShakeFieldHandle | null>) => {
  if (field.current && !field.current.validate()) throw new Error("빈칸");
};

/** 부채꼴로 펼쳐서 고르기. 선택 칩 자리를 대신하고, 고른 이름은 아래 글자로도 보여 준다(R6). */
function FanCards({ t, brand, sel, setSel }: { t: TabSpec; brand: string; sel: number; setSel: (n: number) => void }) {
  const items = t.items.slice(0, FAN_COUNT).map((label, j) => ({ id: String(j), label, colors: photoColors(brand, j) }));
  return (
    <XRay label="FanCardStack" className="mt-3 flex flex-col items-center">
      <FanCardStack
        items={items}
        selected={sel}
        onSelect={setSel}
        cardWidth={FAN_CARD.width}
        cardHeight={FAN_CARD.height}
        renderCard={(item) => (
          <div
            className="flex h-full flex-col justify-between rounded-[24px] p-4 text-white"
            style={{ background: `linear-gradient(135deg, ${item.colors.join(", ")})` }}
          >
            <div className="grid size-10 place-items-center rounded-full bg-white/25 font-bold">{Array.from(item.label.trim())[0] ?? "•"}</div>
            <div className="text-[17px] font-bold leading-snug">{item.label}</div>
          </div>
        )}
      />
      <div className="text-[15px] font-bold">{items[sel]?.label}</div>
    </XRay>
  );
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

/** 날짜와 시간 고르기 */
function WhenWheel({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <XRay label="WheelPicker" className="mt-5">
      <div className="mb-1 flex items-baseline justify-between text-[14px] text-black/50">
        언제 <b className="text-[17px] text-[#191F28]">{`${WHEN.days[value[0]]} ${WHEN.times[value[1]]}`}</b>
      </div>
      <WheelPicker columns={[WHEN.days, WHEN.times]} labels={WHEN.labels} initial={value} onChange={onChange} visible={3} />
    </XRay>
  );
}

/** 시트 안에 놓는 것이 많을수록 처음부터 높게 연다 */
const sheetHeight = (on: ScreenProps["on"]) => {
  if (on("fan-card-stack")) return [0.92, 0.96];
  const extra = (on("shake-field") ? 0.16 : 0) + (on("haptic-slider") ? 0.08 : 0) + (on("wheel-picker") ? 0.22 : 0);
  if (on("wheel-picker")) return [Math.min(0.5 + extra, 0.92), 0.94];
  return on("shake-field") ? [0.5 + extra, 0.9] : [0.5, 0.9];
};

function Fab({ onPress }: { onPress: () => void }) {
  return (
    <XRay label="MagneticFab" className="pointer-events-none absolute inset-0 z-30">
      <MagneticFab label="새로 만들기" top={0} bottom={0} onPress={onPress}>
        +
      </MagneticFab>
    </XRay>
  );
}

function Dashboard({ t, i, on, celebrate, brand }: ScreenProps) {
  const loading = useLoading();
  const list = useRows(t, i, on);
  const [value, setValue] = useState(t.metricValue);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(3);
  const [when, setWhen] = useState([0, 0]);
  const [sel, setSel] = useState(0);
  const sheet = useRef<SnappingSheetHandle>(null);
  const field = useRef<ShakeFieldHandle>(null);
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
            <Photos t={t} brand={brand} on={on} />
            <h2 className="mb-2 mt-6 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
            <List list={list} on={on} loading={loading} />
          </div>
        </CollapsingScreen>
        {on("magnetic-fab") && <Fab onPress={list.add} />}
        {on("undo-snackbar") && <Undo list={list} />}
      </XRay>
      {open && (
        <XRay label="SnappingSheet" className="absolute inset-0 z-40">
          <SnappingSheet ref={sheet} modal detents={sheetHeight(on)} onDismiss={() => setOpen(false)}>
            <div className="px-5 pt-1">
              <div className="text-[22px] font-extrabold">{t.ctaLabel}</div>
              <div className="mt-1 text-[14px] text-black/50">{t.metricLabel}에 반영됩니다</div>
              {on("shake-field") && <NameField field={field} />}
              {on("fan-card-stack") && <FanCards t={t} brand={brand} sel={sel} setSel={setSel} />}
              {on("wheel-picker") && <WhenWheel value={when} onChange={setWhen} />}
              {on("haptic-slider") && <AmountSlider value={amount} onChange={setAmount} />}
              {on("morphing-action-button") ? (
                <XRay label="MorphingActionButton" className="mt-10">
                  <MorphingButton
                    label={t.ctaLabel}
                    failureLabel={FIELD.fail}
                    onPress={async () => {
                      check(field);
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
                      check(field);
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

function Feed({ t, i, on, brand }: ScreenProps) {
  const loading = useLoading();
  const list = useRows(t, i, on);
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG} onRefresh={on("rubber-band-refresh") ? list.refresh : undefined}>
        <div className="px-4 pb-8">
          <Photos t={t} brand={brand} on={on} />
          <h2 className="mb-2 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
          <List list={list} on={on} loading={loading} />
        </div>
      </CollapsingScreen>
      {on("magnetic-fab") && <Fab onPress={list.add} />}
      {on("undo-snackbar") && <Undo list={list} />}
    </XRay>
  );
}

function Action({ t, on, celebrate, brand }: ScreenProps) {
  const [sel, setSel] = useState(0);
  const [round, setRound] = useState(0);
  const [amount, setAmount] = useState(3);
  const [when, setWhen] = useState([0, 0]);
  const field = useRef<ShakeFieldHandle>(null);
  const done = () => celebrate(`${t.ctaLabel} 완료`, "잘 처리됐어요");
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="px-4 pb-8">
          <div className="rounded-[24px] bg-white p-5">
            <div className="text-[17px] font-bold">{t.sectionLabel}</div>
            {on("fan-card-stack") ? (
              <FanCards t={t} brand={brand} sel={sel} setSel={setSel} />
            ) : (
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
            )}
            {on("shake-field") && <NameField field={field} />}
            {on("wheel-picker") && <WhenWheel value={when} onChange={setWhen} />}
              {on("haptic-slider") && <AmountSlider value={amount} onChange={setAmount} />}
            {on("morphing-action-button") ? (
              <XRay label="MorphingActionButton" className="mt-7">
                <MorphingButton
                  key={round}
                  label={t.ctaLabel}
                  failureLabel={FIELD.fail}
                  onPress={async () => {
                    check(field);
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
                    check(field);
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
  const switches = on("spring-toggle") ? switchItems(t, on("expandable-tile")) : [];
  const [lit, setLit] = useState<number[]>(() => switchItems(t, false).slice(0, 1));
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
          ) : on("expandable-tile") ? (
            <XRay key={it + j} label="ExpandableTile">
              <ExpandableTile title={it}>{tileBody(it)}</ExpandableTile>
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

/** 앱을 처음 켠 사람이 보는 것: 소개 화면 → 탭마다 안내 말풍선. 실제 앱은 봤는지를 저장해 두고 처음 한 번만 보여 준다. */
function FirstRun({ spec, on, tabOf }: { spec: AppSpec; on: ScreenProps["on"]; tabOf: (j: number) => Element | null }) {
  const [seen, setSeen] = useState({ motions: spec.motions, intro: false, guide: false });
  if (seen.motions !== spec.motions) {
    // 방금 넣은 기법을 바로 해 볼 수 있게: 소개·안내를 넣었으면 그것만 다시 열고, 다른 기법을 넣었으면 둘 다 치운다.
    const added = spec.motions.filter((m) => !seen.motions.includes(m));
    const next = (m: ShellMotion, was: boolean) => (added.length ? !added.includes(m) : was);
    // 소개를 넣었을 때는 아직 안 본 안내를 그대로 두어, 소개 다음에 이어서 나오게 한다.
    const guide = added.includes("onboarding-intro") && !added.includes("coach-mark") ? seen.guide : next("coach-mark", seen.guide);
    setSeen({ motions: spec.motions, intro: next("onboarding-intro", seen.intro), guide });
  }
  const introOpen = on("onboarding-intro") && !seen.intro;
  const guideOpen = on("coach-mark") && !seen.guide;
  return (
    <AnimatePresence>
      {introOpen && (
        <OnboardingIntro
          key="intro"
          onDone={() => setSeen((x) => ({ ...x, intro: true }))}
          pages={introPages(spec).map((p, j) => ({
            art: (
              <div
                className="grid size-[180px] place-items-center rounded-[56px] text-[84px] font-extrabold text-white"
                style={{ background: `linear-gradient(135deg, ${photoColors(spec.brandColor, j).join(", ")})` }}
              >
                {p.icon ? (
                  <svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={ICON_PATH[p.icon]} />
                  </svg>
                ) : (
                  (Array.from(p.title.trim())[0] ?? "•")
                )}
              </div>
            ),
            title: p.title,
            text: p.text,
          }))}
        />
      )}
      {guideOpen && !introOpen && (
        <CoachMark key="guide" onDone={() => setSeen((x) => ({ ...x, guide: true }))} steps={spec.tabs.map((t, j) => ({ target: () => tabOf(j), title: t.label, text: tabLine(t) }))} />
      )}
    </AnimatePresence>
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
  const nav = useRef<HTMLElement>(null);
  const segments = useRef<(HTMLButtonElement | null)[]>([]);
  const gooey = spec.motions.includes("gooey-segmented");
  const props = { t, i, on, celebrate, brand: spec.brandColor };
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
      <nav ref={nav} className="relative z-10 flex h-[84px] shrink-0 border-t border-black/5 bg-white/95 pb-6 backdrop-blur">
        {gooey ? (
          <XRay label="GooeySegmentedControl" className="flex flex-1 items-center px-4">
            <div className="w-full">
              <GooeySegmented labels={spec.tabs.map((x) => x.label)} selected={i} onChange={setTab} segmentRefs={segments} />
            </div>
          </XRay>
        ) : spec.tabs.map((x, j) => (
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
      {/* 끈적한 선택 탭도 segmentRefs 로 칸마다 짚는다(생성 코드와 같음) */}
      <FirstRun spec={spec} on={on} tabOf={(j) => (gooey ? segments.current[j] ?? null : nav.current?.children[j] ?? null)} />
    </ScreenRoot>
  );
}
