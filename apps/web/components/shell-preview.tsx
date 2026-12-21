"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { BREATHE, COMPARE, PAGE, PIN, PLAYER, SCAN, FAN_CARD, FAN_COUNT, FIELD, FLIP, filterGroups, HEARTS, LIVE, liveDiff, liveFmt, liveNext, liveRows, ringGoal, ringLabel, STREAM, TRACK, WIZARD, heroColors, thumbColors, introPages, metricStep, motionTabs, PHOTO_COUNT, photoColors, photoTitle, switchItems, tabLine, tileBody, weekPoints, WHEN, type AppSpec, type IconName, type ShellMotion, type TabSpec } from "@/lib/generated/scaffold";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { Press } from "@/components/screens";
import { Deck, DepthPhoto, EditScope, ItemBody, LockScreen, MeRow, SearchBar, Story } from "@/components/shell-extras";
import { DemoPlayer } from "@/components/demo-stage";
import type { Demo } from "@/lib/demo";
import { CoachMark } from "@/components/motions/coach-mark";
import { CollapsingScreen } from "@/components/motions/collapsing-header";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { ContextMenu } from "@/components/motions/context-menu";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { ExpandableTile } from "@/components/motions/expandable-tile";
import { FanCardStack } from "@/components/motions/fan-card-stack";
import { BreathingCircle } from "@/components/motions/breathing-circle";
import { FlipCard } from "@/components/motions/flip-card";
import { FloatingHearts } from "@/components/motions/floating-hearts";
import { DragPin } from "@/components/motions/drag-pin";
import { HoldCompare } from "@/components/motions/hold-compare";
import { MiniPlayer } from "@/components/motions/mini-player";
import { PageTurn } from "@/components/motions/page-turn";
import { ScanFrame } from "@/components/motions/scan-frame";
import { frameOf } from "@/components/frames";
import { StreamingText } from "@/components/motions/streaming-text";
import { ValueFlash } from "@/components/motions/value-flash";
import { LiveTracker } from "@/components/motions/live-tracker";
import { ProgressRing } from "@/components/motions/progress-ring";
import { StepWizard } from "@/components/motions/step-wizard";
import { FilterChips, FilterFade } from "@/components/motions/filter-chips";
import { FloatingPill, type PillContent } from "@/components/motions/floating-pill";
import { GooeySegmented } from "@/components/motions/gooey-segmented";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { HeroDetail, HeroTxList, type Tx } from "@/components/motions/hero-cards";
import { MagneticFab } from "@/components/motions/magnetic-fab";
import { MorphingButton } from "@/components/motions/morphing-button";
import { OnboardingIntro } from "@/components/motions/onboarding-intro";
import { ReorderList, moveItem } from "@/components/motions/reorder-list";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { ScrubbingChart } from "@/components/motions/scrubbing-chart";
import { ShakeField, type ShakeFieldHandle } from "@/components/motions/shake-field";
import { SkeletonBox, SkeletonSwitcher } from "@/components/motions/skeleton-shimmer";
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

function TabIcon({ name, size }: { name: IconName; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={size > 40 ? 1.6 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICON_PATH[name]} />
    </svg>
  );
}

const toTxs = (t: TabSpec, tabIndex: number): Tx[] =>
  t.items.map((name, j) => ({ id: tabIndex * 100 + j, name, emoji: Array.from(name.trim())[0] ?? "•" }));

/** 빛 흐르는 로딩을 켜면 좀 더 오래, 켠 순간에도 한 번 다시 보여 준다. */
function useLoading(shimmer: boolean) {
  const [seen, setSeen] = useState({ any: false, shimmer: false });
  useEffect(() => {
    const id = setTimeout(() => setSeen({ any: true, shimmer }), shimmer ? 1800 : 900);
    return () => clearTimeout(id);
  }, [shimmer]);
  return !seen.any || (shimmer && !seen.shimmer);
}

/** 내용이 들어올 자리. 빛 흐르는 로딩을 켜지 않으면 천천히 숨 쉬는 회색 칸이다. */
function Block({ shimmer, className, circle }: { shimmer: boolean; className: string; circle?: boolean }) {
  if (shimmer) return <SkeletonBox className={className} circle={circle} />;
  return <div aria-hidden className={`animate-pulse bg-black/[.08] ${circle ? "rounded-full" : "rounded-[10px]"} ${className}`} />;
}

function ListSkeleton({ shimmer }: { shimmer: boolean }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white p-4">
          <Block shimmer={shimmer} circle className="size-10" />
          <Block shimmer={shimmer} className="h-3.5 w-36" />
        </div>
      ))}
    </div>
  );
}

type ScreenProps = {
  spec: AppSpec;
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
    all: rows,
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

/** 화면 모양(look)에 따른 줄 앞 그림. 생성 코드와 같은 색을 쓴다. */
const AvatarLook = createContext<((tx: Tx) => CSSProperties) | undefined>(undefined);
function avatarLook(spec: AppSpec): ((tx: Tx) => CSSProperties) | undefined {
  if (spec.look === "bold") return () => ({ background: spec.brandColor, color: "white", fontSize: 16, fontWeight: 700 });
  if (spec.look !== "photo") return undefined;
  const thumbs = thumbColors(spec.brandColor);
  return (tx) => {
    const [a, b] = thumbs[((tx.id % 100) % 10) % 4];
    return { background: `linear-gradient(135deg, ${a}, ${b})`, borderRadius: 12, color: "white", fontSize: 16, fontWeight: 700 };
  };
}

function Rows({ list, on, brand }: { list: ReturnType<typeof useRows>; on: ScreenProps["on"]; brand: string }) {
  const avatarStyle = useContext(AvatarLook);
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
  const zoom = on("pinch-zoom");
  const tabs = on("sticky-tab-sync");
  return (
    <HeroTxList
      txs={list.rows}
      avatarStyle={avatarStyle}
      wrapRow={swipe || menu ? wrapRow : undefined}
      wrapList={on("reorder-list") ? wrapList : undefined}
      renderBody={zoom || tabs ? (tx, hero) => <ItemBody tx={tx} hero={hero} brand={brand} zoom={zoom} tabs={tabs} /> : undefined}
    />
  );
}

/** 제목 아래 목록. 필터 버튼을 켜면 목록 위에 놓이고, 고를 때마다 목록이 새로 떠오른다. */
function List({ list, on, loading, brand }: { list: ReturnType<typeof useRows>; on: ScreenProps["on"]; loading: boolean; brand: string }) {
  const shimmer = on("skeleton-shimmer");
  const rows = (
    <XRay label={shimmer && loading ? "SkeletonSwitcher" : "HeroCard"}>
      {shimmer ? (
        <SkeletonSwitcher loading={loading} skeleton={<ListSkeleton shimmer />}>
          <Rows list={list} on={on} brand={brand} />
        </SkeletonSwitcher>
      ) : loading ? (
        <ListSkeleton shimmer={false} />
      ) : (
        <Rows list={list} on={on} brand={brand} />
      )}
    </XRay>
  );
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

/** 목록 제목 위에 골라 놓는 것들. 생성되는 코드와 같은 차례. */
function AboveList({ spec, t, brand, on, list, scroller }: Pick<ScreenProps, "spec" | "t" | "brand" | "on"> & { list: ReturnType<typeof useRows>; scroller: RefObject<HTMLDivElement | null> }) {
  return (
    <>
      {on("container-transform") && <SearchBar rows={list.all} background={BG} />}
      {on("scrollytelling-bento") && <Story spec={spec} background={BG} icon={(x, size) => <TabIcon name={x.icon} size={size} />} />}
      {on("flip-card") && <Flip t={t} />}
      {on("mini-player") && (
        <XRay label="MiniPlayer" className="mb-6">
          <MiniPlayer title={PLAYER.track(t)} subtitle={PLAYER.sub(t)} color="var(--brand)" />
        </XRay>
      )}
      {on("swipe-card-deck") && <Deck t={t} brand={brand} />}
      <Photos t={t} brand={brand} on={on} />
      {on("parallax-card") && <DepthPhoto t={t} brand={brand} scroller={scroller} />}
    </>
  );
}

/** 홈 흰 카드: 위에 작은 제목, 아래 내용 */
function HomeCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[24px] bg-white p-5">
      <div className="mb-2.5 text-[14px] text-black/50">{title}</div>
      {children}
    </div>
  );
}

/** 눌러서 뒤집는 카드. 앞면은 제목, 뒷면은 목록 첫 줄 */
function Flip({ t }: { t: TabSpec }) {
  return (
    <XRay label="FlipCard" className="mb-6">
      <FlipCard
        label={FLIP.front(t)}
        height={150}
        front={
          <div className="flex h-full flex-col items-center justify-center gap-1 rounded-[24px] text-white" style={{ background: "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand) 65%, black))" }}>
            <div className="text-[28px] leading-none">✦</div>
            <div className="text-[17px] font-bold">{FLIP.front(t)}</div>
            <div className="text-[13px] text-white/75">{FLIP.hint}</div>
          </div>
        }
        back={
          <div className="flex h-full flex-col justify-center gap-1.5 rounded-[24px] bg-white p-5">
            <div className="text-[13px] text-black/45">{t.sectionLabel}</div>
            <div className="line-clamp-2 text-[22px] font-extrabold leading-snug">{FLIP.back(t)}</div>
          </div>
        }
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

function Dashboard({ spec, t, i, on, celebrate, brand }: ScreenProps) {
  const shimmer = on("skeleton-shimmer");
  const loading = useLoading(shimmer);
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRows(t, i, on);
  const [value, setValue] = useState(t.metricValue);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(3);
  const [when, setWhen] = useState([0, 0]);
  const [sel, setSel] = useState(0);
  const [stage, setStage] = useState(-1); // 진행 단계. -1 이면 아직 시작 전
  useEffect(() => {
    if (stage < 0 || stage >= TRACK.steps.length - 1) return;
    const id = setTimeout(() => setStage((n) => n + 1), TRACK.everyMs);
    return () => clearTimeout(id);
  }, [stage]);
  const goal = ringGoal(t.metricValue);
  const [asked, setAsked] = useState(0); // 주요 버튼을 끝낸 횟수. 끝낼 때마다 답을 새로 쓴다
  const [breathing, setBreathing] = useState(false);
  const [breaths, setBreaths] = useState(0);
  const [cheers, setCheers] = useState(HEARTS.base);
  const [spot, setSpot] = useState(PIN.start);
  const [scan, setScan] = useState(0); // 0 기다림 · 1 찾는 중 · 2 찾음
  useEffect(() => {
    if (scan !== 1) return;
    const id = setTimeout(() => setScan(2), SCAN.ms);
    return () => clearTimeout(id);
  }, [scan]);
  const rows = liveRows(t);
  const [live, setLive] = useState(() => rows.map((r) => r.value));
  const liveOn = on("value-flash");
  useEffect(() => {
    if (!liveOn) return;
    let n = 0;
    const id = setInterval(() => setLive((v) => liveNext(v, ++n)), LIVE.everyMs);
    return () => clearInterval(id);
  }, [liveOn]);
  const hero = heroColors(spec.look, brand);
  const sheet = useRef<SnappingSheetHandle>(null);
  const field = useRef<ShakeFieldHandle>(null);
  const done = async () => {
    setValue((v) => v + metricStep(t.metricValue) * (on("haptic-slider") ? amount : 1));
    await sheet.current?.dismiss();
    if (on("live-tracker")) setStage(0);
    if (on("streaming-text")) setAsked((n) => n + 1);
    celebrate(`${t.ctaLabel} 완료`, `${t.metricLabel}에 반영됐어요`);
  };
  return (
    <>
      <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
        <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG} scrollerRef={scroller} onRefresh={on("rubber-band-refresh") ? list.refresh : undefined}>
          <div className="px-4 pb-8">
            <div
              data-look={spec.look}
              className="relative overflow-hidden rounded-[24px] p-5"
              style={{
                background: spec.look === "photo" ? `linear-gradient(180deg, ${hero.bg[0]}, ${hero.bg[1]})` : hero.bg[0],
                color: hero.ink,
                paddingTop: spec.look === "photo" ? 96 : undefined,
              }}
            >
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="relative text-[14px]" style={{ color: hero.muted }}>{t.metricLabel}</div>
                  <XRay label="RollingCounter" className="mt-1.5 min-h-[40px]">
                    {loading ? (
                      <Block shimmer={shimmer} className="h-9 w-48" />
                    ) : (
                      <RollingCounter value={value} suffix={t.metricSuffix} className={`${spec.look === "bold" ? "text-[40px]" : "text-[30px]"} font-extrabold tracking-[-0.02em]`} />
                    )}
                  </XRay>
                </div>
                {on("progress-ring") && (
                  <XRay label="ProgressRing">
                    <ProgressRing
                      progress={value / goal}
                      size={76}
                      label={ringLabel(t)}
                      color={spec.look === "card" ? "var(--brand)" : "#fff"}
                      track={spec.look === "card" ? undefined : "rgba(255,255,255,.25)"}
                    >
                      <span className="text-[15px] font-bold">{Math.min(100, Math.round((value * 100) / goal))}%</span>
                    </ProgressRing>
                  </XRay>
                )}
              </div>
              {on("scrubbing-chart") && (
                <XRay label="ScrubbingChart" className={`mt-3 min-h-[150px] ${spec.look === "card" ? "" : "rounded-2xl bg-white p-2 text-[#191F28]"}`}>
                  {!loading && <ScrubbingChart points={weekPoints(t.metricValue)} format={(v) => v.toLocaleString() + t.metricSuffix} label={`${t.metricLabel} 일주일 흐름`} />}
                </XRay>
              )}
              <div className="mt-4 flex">
                <Press primary onClick={() => setOpen(true)} colors={spec.look === "card" ? undefined : { bg: hero.button, ink: hero.buttonInk }}>
                  {t.ctaLabel}
                </Press>
              </div>
            </div>
            <div className="h-6" />
            {on("live-tracker") && stage >= 0 && (
              <XRay label="LiveTracker" className="mb-6">
                <div className="rounded-[24px] bg-white p-5">
                  <div className="mb-2.5 text-[14px] text-black/50">{TRACK.title(t)}</div>
                  <LiveTracker steps={TRACK.steps} current={stage} eta={TRACK.eta[stage] || undefined} />
                </div>
              </XRay>
            )}
            {on("streaming-text") && asked > 0 && (
              <XRay label="StreamingText" className="mb-6">
                <HomeCard title={STREAM.title(t)}>
                  <StreamingText key={asked} text={STREAM.text(t)} className="text-[15px] leading-relaxed" />
                </HomeCard>
              </XRay>
            )}
            {on("breathing-circle") && (
              <XRay label="BreathingCircle" className="mb-6">
                <HomeCard title={BREATHE.title}>
                  <div className="flex flex-col items-center gap-2">
                    <BreathingCircle running={breathing} size={150} onCycle={setBreaths} />
                    <div className="text-[14px] text-black/45">{BREATHE.count(breaths)}</div>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setBreathing((b) => !b)}
                    className="mt-3 h-12 w-full rounded-[14px] text-[15px] font-bold text-white"
                    style={{ background: breathing ? "#4E5968" : "var(--brand)" }}
                  >
                    {breathing ? BREATHE.stop : BREATHE.start}
                  </motion.button>
                </HomeCard>
              </XRay>
            )}
            {liveOn && (
              <XRay label="ValueFlash" className="mb-6">
                <HomeCard title={LIVE.title}>
                  {rows.map((r, j) => (
                    <div key={r.name} className="flex items-center justify-between py-1.5 text-[16px]">
                      <span className="truncate pr-3">{r.name}</span>
                      <ValueFlash value={live[j]} format={liveFmt} formatDiff={liveDiff} label={r.name} className="font-bold" />
                    </div>
                  ))}
                </HomeCard>
              </XRay>
            )}
            {on("floating-hearts") && (
              <XRay label="FloatingHearts" className="mb-6">
                <div className="flex items-end rounded-[24px] bg-white py-3 pl-5 pr-3">
                  <div className="flex-1 pb-2">
                    <div className="text-[14px] text-black/50">{HEARTS.title}</div>
                    <div className="mt-1 text-[22px] font-extrabold tabular-nums">{cheers.toLocaleString()}번</div>
                  </div>
                  <FloatingHearts count={cheers} onTap={() => setCheers((n) => n + 1)} label={HEARTS.label} color="var(--brand)" height={90} />
                </div>
              </XRay>
            )}
            {on("drag-pin") && (
              <XRay label="DragPin" className="mb-6">
                <HomeCard title={PIN.title}>
                  <DragPin spots={PIN.spots} value={spot} onChange={setSpot} color="var(--brand)" />
                </HomeCard>
              </XRay>
            )}
            {on("scan-frame") && (
              <XRay label="ScanFrame" className="mb-6">
                <HomeCard title={SCAN.title}>
                  <ScanFrame found={scan === 2} hint={scan === 1 ? SCAN.wait : SCAN.hint} foundLabel={SCAN.found(t)} height={220} color="var(--brand)" />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={scan === 1}
                    onClick={() => setScan((n) => (n === 2 ? 0 : 1))}
                    className="mt-3 h-12 w-full rounded-[14px] text-[15px] font-bold text-white disabled:opacity-50"
                    style={{ background: "var(--brand)" }}
                  >
                    {scan === 2 ? SCAN.again : scan === 1 ? SCAN.wait : SCAN.shoot}
                  </motion.button>
                </HomeCard>
              </XRay>
            )}
            {on("hold-compare") && (
              <XRay label="HoldCompare" className="mb-6">
                <HomeCard title={COMPARE.title}>
                  <HoldCompare
                    label={COMPARE.label(t)}
                    height={200}
                    before={<div className="h-full w-full" style={{ background: "linear-gradient(135deg, #8B95A1, #4E5968)" }} />}
                    after={<div className="h-full w-full" style={{ background: "linear-gradient(135deg, var(--brand), #FF8A65)" }} />}
                  />
                </HomeCard>
              </XRay>
            )}
            {on("page-turn") && (
              <XRay label="PageTurn" className="mb-6">
                <HomeCard title={PAGE.title}>
                  <PageTurn pages={PAGE.pages(t)} label={PAGE.label(t)} height={240} />
                </HomeCard>
              </XRay>
            )}
            <AboveList spec={spec} t={t} brand={brand} on={on} list={list} scroller={scroller} />
            <h2 className="mb-2 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
            <List list={list} on={on} loading={loading} brand={brand} />
          </div>
        </CollapsingScreen>
        {on("magnetic-fab") && <Fab onPress={list.add} />}
        {on("undo-snackbar") && <Undo list={list} />}
      </XRay>
      {open && (
        <XRay label="SnappingSheet" className="absolute inset-0 z-40">
          <SnappingSheet ref={sheet} modal scroll detents={sheetHeight(on)} onDismiss={() => setOpen(false)}>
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

function Feed({ spec, t, i, on, brand }: ScreenProps) {
  const loading = useLoading(on("skeleton-shimmer"));
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRows(t, i, on);
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG} scrollerRef={scroller} onRefresh={on("rubber-band-refresh") ? list.refresh : undefined}>
        {/* 깊이감 있는 카드는 화면이 움직여야 보인다. 줄이 몇 개 없어도 내려가게 자리를 남긴다 */}
        <div className={`px-4 ${on("parallax-card") ? "pb-52" : "pb-8"}`}>
          <AboveList spec={spec} t={t} brand={brand} on={on} list={list} scroller={scroller} />
          <h2 className="mb-2 px-1 text-[17px] font-bold">{t.sectionLabel}</h2>
          <List list={list} on={on} loading={loading} brand={brand} />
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
  const wizard = on("step-wizard");
  const picker = on("fan-card-stack") ? (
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
          style={sel === j ? { background: "var(--brand)", color: "white" } : { background: "rgba(0,0,0,.05)" }}
        >
          {it}
        </motion.button>
      ))}
    </div>
  );
  const more = (
    <>
      {on("wheel-picker") && <WhenWheel value={when} onChange={setWhen} />}
      {on("haptic-slider") && <AmountSlider value={amount} onChange={setAmount} />}
    </>
  );
  const button = on("morphing-action-button") ? (
    <XRay label="MorphingActionButton" className={wizard ? "" : "mt-7"}>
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
    <XRay label="SlideToAct" className={wizard ? "" : "mt-7"}>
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
  );
  const summary = [t.items[sel], on("wheel-picker") && `${WHEN.days[when[0]]} ${WHEN.times[when[1]]}`, on("haptic-slider") && `${amount}개`].filter(Boolean).join(" · ");
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="px-4 pb-8">
          <div className="rounded-[24px] bg-white p-5">
            {wizard ? (
              <XRay label="StepWizard">
                <StepWizard
                  key={round}
                  steps={[
                    { title: t.sectionLabel, content: picker },
                    ...(on("wheel-picker") || on("haptic-slider") ? [{ title: WIZARD.more, content: more }] : []),
                    {
                      title: WIZARD.check,
                      content: (
                        <>
                          <div className="rounded-[16px] bg-black/[.04] p-4 text-[15px] font-semibold">{summary}</div>
                          {on("shake-field") && <NameField field={field} />}
                        </>
                      ),
                    },
                  ]}
                  finish={button}
                />
              </XRay>
            ) : (
              <>
                <div className="text-[17px] font-bold">{t.sectionLabel}</div>
                {picker}
                {on("shake-field") && <NameField field={field} />}
                {more}
                {button}
              </>
            )}
          </div>
        </div>
      </CollapsingScreen>
    </XRay>
  );
}

function Profile({ t, i, on }: ScreenProps) {
  const [sel, setSel] = useState<Tx | null>(null);
  const spring = useSpring();
  const rowId = (j: number) => 9000 + i * 100 + j; // 다른 목록의 줄과 겹치지 않게
  const switches = on("spring-toggle") ? switchItems(t, on("expandable-tile")) : [];
  const [lit, setLit] = useState<number[]>(() => switchItems(t, false).slice(0, 1));
  return (
    <XRay label="CollapsingSliverHeader" className="relative flex min-h-0 flex-1 flex-col">
      <CollapsingScreen title={t.title} subtitle={t.subtitle || undefined} background={BG}>
        <div className="space-y-2 px-4 pb-8">
          {on("stacked-card-modal") && <MeRow />}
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
              onClick={() => {
                haptic("lightImpact");
                setSel({ id: rowId(j), name: it, emoji: Array.from(it)[0] });
              }}
              className="relative flex h-14 w-full items-center justify-between px-4 text-left text-[15px] font-semibold"
            >
              {sel?.id !== rowId(j) && <motion.div layoutId={`tx-${rowId(j)}-surface`} transition={spring} className="absolute inset-0 bg-white" style={{ borderRadius: 16 }} />}
              <span className="relative">{it}</span>
              <span className="relative text-black/25">›</span>
            </motion.button>
          ))}
        </div>
      </CollapsingScreen>
      <AnimatePresence>{sel && <HeroDetail key={sel.id} tx={sel} facts={[["상세 정보", "내용이 들어갈 자리예요"]]} onClose={() => setSel(null)} />}</AnimatePresence>
    </XRay>
  );
}

export const FIRST_RUN: ShellMotion[] = ["onboarding-intro", "tactile-keypad", "coach-mark"];

/** 앱을 처음 켠 사람이 보는 것: 소개 화면 → 비밀번호 잠금 → 탭마다 안내 말풍선. 실제 앱은 봤는지를 저장해 두고 처음 한 번만 보여 준다. */
function FirstRun({ spec, on, tabOf, only }: { spec: AppSpec; on: ScreenProps["on"]; tabOf: (j: number) => Element | null; only?: ShellMotion | null }) {
  const [motions, setMotions] = useState(spec.motions);
  // only: 처음 화면 중 이것만 보여 준다(null 이면 하나도 안 보여 준다)
  const [seen, setSeen] = useState<ShellMotion[]>(() => (only === undefined ? [] : FIRST_RUN.filter((m) => m !== only)));
  if (motions !== spec.motions) {
    setMotions(spec.motions);
    // 방금 넣은 기법을 바로 해 볼 수 있게: 처음 보는 화면을 넣었으면 그것부터 다시 열고(뒤 차례는 그대로), 다른 기법을 넣었으면 모두 치운다.
    const added = spec.motions.filter((m) => !motions.includes(m));
    const from = FIRST_RUN.findIndex((m) => added.includes(m));
    if (added.length) setSeen(FIRST_RUN.filter((m, j) => !added.includes(m) && (from < 0 || j < from || seen.includes(m))));
  }
  const now = FIRST_RUN.find((m) => on(m) && !seen.includes(m));
  const done = (m: ShellMotion) => () => setSeen((x) => [...x, m]);
  return (
    <AnimatePresence>
      {now === "onboarding-intro" && (
        <OnboardingIntro
          key="intro"
          onDone={done("onboarding-intro")}
          pages={introPages(spec).map((p, j) => ({
            art: (
              <div
                className="grid size-[180px] place-items-center rounded-[56px] text-[84px] font-extrabold text-white"
                style={{ background: `linear-gradient(135deg, ${photoColors(spec.brandColor, j).join(", ")})` }}
              >
                {p.icon ? (
                  <TabIcon name={p.icon} size={84} />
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
      {now === "tactile-keypad" && <LockScreen key="lock" onUnlock={done("tactile-keypad")} />}
      {now === "coach-mark" && (
        <CoachMark key="guide" onDone={done("coach-mark")} steps={spec.tabs.map((t, j) => ({ target: () => tabOf(j), title: t.label, text: tabLine(t) }))} />
      )}
    </AnimatePresence>
  );
}

/** tab·onTab 을 주면 바깥에서 보고 있는 탭을 정한다(고른 기법이 있는 화면으로 데려갈 때). */
/** firstRun: 처음 켤 때 화면(소개·잠금·안내) 중 보여 줄 것. 없으면 모두, null 이면 없이 */
/** demo: 손가락이 대신 써 보일 시연 */
export function ShellPreview({
  spec,
  tab: outer,
  onTab,
  firstRun,
  frame,
  demo,
  onDemoEnd,
}: {
  spec: AppSpec;
  tab?: number;
  onTab?: (i: number) => void;
  firstRun?: ShellMotion | null;
  frame?: string | null;
  demo?: Demo | null;
  onDemoEnd?: () => void;
}) {
  const fr = frameOf(frame);
  const Screen = fr?.screen;
  const Wrap = fr?.wrap;
  const [inner, setInner] = useState(0);
  const i = Math.min(outer ?? inner, spec.tabs.length - 1);
  const navDark = !!fr?.dark && (i === 0 || !!fr.wrap);
  const t = spec.tabs[i];
  const setTab = onTab ?? setInner;
  const on = (m: ShellMotion) => spec.motions.includes(m) && motionTabs(spec, m).includes(i) && !(fr && i === 0);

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
  const props = { spec, t, i, on, celebrate, brand: spec.brandColor };
  const page = (
    <>
      <div className="shrink-0" style={{ background: fr && (i === 0 || fr.wrap) ? fr.top ?? "#fff" : BG }}>
        <StatusBar dark={!!fr?.dark && (i === 0 || !!fr.wrap)} />
      </div>
      <div key={i} className="relative flex min-h-0 flex-1 flex-col">
        {Screen && i === 0 ? (
          <Screen id={frame!} />
        ) : (
          <>
        {t.kind === "dashboard" && <Dashboard {...props} />}
        {t.kind === "feed" && <Feed {...props} />}
        {t.kind === "action" && <Action {...props} />}
        {t.kind === "profile" && <Profile {...props} />}
          </>
        )}
      </div>
      <nav ref={nav} className={`relative z-10 flex h-[84px] shrink-0 border-t pb-6 backdrop-blur ${navDark ? "border-white/10 bg-[#0d0d0d]/95" : "border-black/5 bg-white/95"}`}>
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
            style={{ color: j === i ? (navDark ? "#fff" : "var(--brand)") : navDark ? "rgba(255,255,255,.4)" : "rgba(0,0,0,.35)" }}
          >
            <TabIcon name={x.icon} size={24} />
            {x.label}
          </button>
        ))}
      </nav>
    </>
  );
  const body = Wrap ? <Wrap>{page}</Wrap> : page;
  return (
    <ScreenRoot>
      <AvatarLook.Provider value={avatarLook(spec)}>
        {spec.motions.includes("stacked-card-modal") ? <EditScope>{body}</EditScope> : body}
      </AvatarLook.Provider>
      <FloatingPill content={pill} expanded={wide} onToggle={() => setWide((x) => !x)} />
      <div className="pointer-events-none absolute inset-0 z-50">
        <Confetti ref={confetti} />
      </div>
      <HomeIndicator />
      {/* 끈적한 선택 탭도 segmentRefs 로 칸마다 짚는다(생성 코드와 같음) */}
      <FirstRun spec={spec} on={on} only={firstRun} tabOf={(j) => (gooey ? segments.current[j] ?? null : nav.current?.children[j] ?? null)} />
      <DemoPlayer demo={demo} onEnd={onDemoEnd} />
    </ScreenRoot>
  );
}
