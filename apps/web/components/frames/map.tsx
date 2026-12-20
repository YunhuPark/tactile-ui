"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { LiveTracker } from "@/components/motions/live-tracker";
import { At, Chips, MapCanvas, SnapSheet, grad, useBox, useMapView } from "@/components/frames/kit";

/** 지도형 화면 틀 여섯: 장소 찾기 · 집 구하기 · 여행 · 탈것 부르기 · 대중교통 · 산길 */

function Search({ text }: { text: string }) {
  return (
    <div className="pointer-events-auto flex h-12 items-center gap-2 rounded-[14px] bg-white px-4 text-[15px] text-black/40 shadow-[0_2px_12px_rgba(0,0,0,.12)]">
      <span className="text-[16px]">⌕</span>
      {text}
    </div>
  );
}

function Zoom({ onIn, onOut, top = 118 }: { onIn: () => void; onOut: () => void; top?: number }) {
  return (
    <div className="absolute right-3 z-10 flex flex-col overflow-hidden rounded-[12px] bg-white shadow-[0_2px_10px_rgba(0,0,0,.15)]" style={{ top }}>
      <button type="button" aria-label="확대" onClick={onIn} className="grid size-10 place-items-center text-[20px]">
        +
      </button>
      <div className="h-px bg-black/10" />
      <button type="button" aria-label="축소" onClick={onOut} className="grid size-10 place-items-center text-[20px]">
        −
      </button>
    </div>
  );
}

function Pin({ on, icon, text }: { on?: boolean; icon?: string; text?: string }) {
  return (
    <motion.div animate={{ scale: on ? 1.2 : 1 }} style={{ transformOrigin: "50% 100%" }}>
      <div className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-bold shadow-md ${on ? "bg-[#191F28] text-white" : "bg-white text-[#191F28]"}`}>
        {icon && <span>{icon}</span>}
        {text && <span>{text}</span>}
      </div>
      <div className={`mx-auto h-2 w-0.5 ${on ? "bg-[#191F28]" : "bg-white"}`} />
    </motion.div>
  );
}

/* ───────────── 장소 찾기: 세 단계 시트 + 분류 버튼 ───────────── */

type Kind = "음식점" | "카페" | "약국" | "주유소";
type Place = { name: string; kind: Kind; x: number; y: number; dist: string; star: number; open: string };
const PLACES: Place[] = [
  { name: "골목 국숫집", kind: "음식점", x: 380, y: 330, dist: "120m", star: 4.6, open: "21:00까지" },
  { name: "모퉁이 빵집", kind: "카페", x: 520, y: 400, dist: "240m", star: 4.8, open: "20:00까지" },
  { name: "온누리 약국", kind: "약국", x: 300, y: 470, dist: "310m", star: 4.4, open: "22:00까지" },
  { name: "숲속 카페", kind: "카페", x: 610, y: 260, dist: "450m", star: 4.7, open: "23:00까지" },
  { name: "한그릇 식당", kind: "음식점", x: 470, y: 560, dist: "520m", star: 4.5, open: "15:00 브레이크" },
  { name: "큰길 주유소", kind: "주유소", x: 700, y: 520, dist: "780m", star: 4.2, open: "24시간" },
  { name: "새봄 약국", kind: "약국", x: 230, y: 250, dist: "860m", star: 4.3, open: "19:00까지" },
];
const KINDS: Kind[] = ["음식점", "카페", "약국", "주유소"];
const ICON: Record<Kind, string> = { 음식점: "🍜", 카페: "☕", 약국: "💊", 주유소: "⛽" };

export function PlacesMap() {
  const { ref, W, H } = useBox();
  const view = useMapView();
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [sel, setSel] = useState<Place | null>(null);
  const [stop, setStop] = useState(0);
  // 출발 · 도착은 한 곳씩, 저장은 여러 곳
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const shown = PLACES.filter((p) => !kinds.length || kinds.includes(p.kind));
  const stops = [112, Math.round(H * 0.48), H - 8];
  useEffect(() => {
    if (H) view.moveTo(450, 420, W / 2, H / 2 - 30);
    // 크기를 처음 알았을 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  const pick = (p: Place) => {
    haptic("lightImpact");
    setSel(p);
    const k = stop === 2 ? 1 : Math.max(stop, 1);
    setStop(k);
    view.moveTo(p.x, p.y, W / 2, (H - stops[k]) / 2 + 40);
  };
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <XRay label="PinchZoom">
        <MapCanvas
          view={view}
          onTap={(x, y) => {
            const near = shown.map((q) => ({ q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d)[0];
            if (near && near.d < 40 / view.zoom) pick(near.q);
            else if (stop > 0) setStop(0);
          }}
        >
          <AnimatePresence>
            {shown.map((p) => (
              <motion.div key={p.name} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0 }}>
                <At x={p.x} y={p.y} zoom={view.zoom} z={sel?.name === p.name ? 2 : 1}>
                  <Pin on={sel?.name === p.name} icon={ICON[p.kind]} text={sel?.name === p.name || view.zoom >= 1.2 ? p.name : undefined} />
                </At>
              </motion.div>
            ))}
          </AnimatePresence>
        </MapCanvas>
      </XRay>
      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 space-y-2 px-3">
        <Search text="장소, 주소 검색" />
        <XRay label="FilterChips">
          <div className="pointer-events-auto">
            <Chips
              items={KINDS}
              icon={(k) => ICON[k]}
              on={(k) => kinds.includes(k)}
              onTap={(k) => {
                const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
                setKinds(next);
                if (sel && next.length && !next.includes(sel.kind)) setSel(null);
              }}
            />
          </div>
        </XRay>
      </div>
      <Zoom onIn={() => view.zoomBy(1.25, W / 2, H / 2)} onOut={() => view.zoomBy(0.8, W / 2, H / 2)} />
      {H > 0 && (
        <XRay label="SnappingSheet">
          <SnapSheet
            H={H}
            stops={stops}
            stop={stop}
            onStop={setStop}
            label="장소 시트"
            head={
              sel ? (
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[19px] font-extrabold">{sel.name}</span>
                    <span className="text-[13px] text-black/45">{sel.kind}</span>
                  </div>
                  <div className="mt-0.5 text-[13px] text-black/55">
                    ★ {sel.star} · {sel.dist} · {sel.open}
                  </div>
                </div>
              ) : (
                <div className="text-[17px] font-bold">내 주변 {shown.length}곳</div>
              )
            }
          >
            {sel && (
              <div className="mb-4 flex gap-2">
                {(["출발", "도착", "저장"] as const).map((b) => {
                  const on = b === "출발" ? from === sel.name : b === "도착" ? to === sel.name : saved.includes(sel.name);
                  return (
                    <motion.button
                      key={b}
                      type="button"
                      aria-pressed={on}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        haptic(on ? "selectionClick" : "mediumImpact");
                        if (b === "출발") setFrom(on ? null : sel.name);
                        else if (b === "도착") setTo(on ? null : sel.name);
                        else setSaved((l) => (on ? l.filter((x) => x !== sel.name) : [...l, sel.name]));
                      }}
                      className={`h-11 flex-1 rounded-[12px] text-[15px] font-bold ${on ? "bg-[#191F28] text-white" : "bg-[#F2F4F6] text-[#333D4B]"}`}
                    >
                      {on ? (b === "저장" ? "저장됨 ✓" : `${b} ✓`) : b}
                    </motion.button>
                  );
                })}
              </div>
            )}
            <ul className="divide-y divide-black/5">
              {shown.map((p) => (
                <li key={p.name}>
                  <button type="button" onClick={() => pick(p)} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F2F4F6] text-[18px]">{ICON[p.kind]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{p.name}</span>
                      <span className="block text-[13px] text-black/50">
                        {p.kind} · ★ {p.star} · {p.open}
                      </span>
                    </span>
                    <span className="text-[13px] font-semibold text-black/45">{p.dist}</span>
                  </button>
                </li>
              ))}
            </ul>
          </SnapSheet>
        </XRay>
      )}
    </div>
  );
}

/* ───────────── 집 구하기: 동네 묶음 → 확대하면 가격 핀으로 흩어짐 ───────────── */

type Deal = "전세" | "월세" | "매매";
type Home = { id: number; area: number; x: number; y: number; deal: Deal; price: string; rooms: string; size: string };
const AREAS = [
  { name: "강변동", x: 330, y: 300 },
  { name: "숲길동", x: 600, y: 330 },
  { name: "역앞동", x: 450, y: 560 },
];
const HOMES: Home[] = (
  [
    [0, 280, 260, "전세", "2억 1천", "투룸", "45㎡"],
    [0, 360, 250, "월세", "500/45", "원룸", "23㎡"],
    [0, 320, 350, "전세", "1억 8천", "원룸", "28㎡"],
    [0, 390, 320, "매매", "5억 2천", "쓰리룸", "84㎡"],
    [0, 260, 330, "월세", "1000/60", "투룸", "39㎡"],
    [1, 560, 290, "전세", "3억", "투룸", "59㎡"],
    [1, 640, 300, "월세", "300/55", "원룸", "26㎡"],
    [1, 610, 380, "매매", "7억 4천", "쓰리룸", "101㎡"],
    [1, 680, 360, "전세", "2억 5천", "투룸", "49㎡"],
    [2, 420, 530, "월세", "500/70", "투룸", "42㎡"],
    [2, 490, 590, "전세", "1억 5천", "원룸", "25㎡"],
    [2, 400, 610, "월세", "200/40", "원룸", "19㎡"],
  ] as const
).map(([area, x, y, deal, price, rooms, size], id) => ({ id, area, x, y, deal, price, rooms, size }));
const DEALS: Deal[] = ["전세", "월세", "매매"];

export function HomesMap() {
  const { ref, W, H } = useBox();
  const view = useMapView(0.8, 2);
  const spring = useSpring();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [sel, setSel] = useState<Home | null>(null);
  const [stop, setStop] = useState(0);
  const split = view.zoom >= 1.4;
  const shown = HOMES.filter((h) => !deals.length || deals.includes(h.deal));
  useEffect(() => {
    if (H) view.moveTo(480, 430, W / 2, H / 2 - 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  const openArea = (a: number) => {
    haptic("selectionClick");
    const z = 1.6;
    const ar = AREAS[a];
    view.setZoomNow(z);
    view.mx.stop();
    view.my.stop();
    animate(view.mx, W / 2 - ar.x * z, spring);
    animate(view.my, (H - 150) / 2 - ar.y * z, spring);
  };
  const near = (x: number, y: number) => {
    if (!split) {
      const a = AREAS.map((q, j) => ({ j, d: Math.hypot(q.x - x, q.y - y) })).sort((p, q) => p.d - q.d)[0];
      if (a.d < 60) openArea(a.j);
      return;
    }
    const h = shown.map((q) => ({ q, d: Math.hypot(q.x - x, q.y - (y + 12)) })).sort((p, q) => p.d - q.d)[0];
    if (h && h.d < 34 / view.zoom) {
      haptic("lightImpact");
      setSel(h.q);
      setStop(1);
    } else setSel(null);
  };
  const list = sel ? [sel, ...shown.filter((h) => h.id !== sel.id && h.area === sel.area)] : shown;
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <XRay label="Clustering">
        <MapCanvas view={view} onTap={near}>
          <AnimatePresence>
            {!split &&
              AREAS.map((a, j) => {
                const n = shown.filter((h) => h.area === j).length;
                if (!n) return null;
                return (
                  <motion.div key={a.name} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.6 }}>
                    <At x={a.x} y={a.y} zoom={view.zoom} center>
                      <div className="grid size-[68px] place-items-center rounded-full bg-[#3B5BDB]/90 text-center text-white shadow-[0_0_0_6px_rgba(59,91,219,.2)]">
                        <div>
                          <div className="text-[11px] font-semibold opacity-80">{a.name}</div>
                          <div className="text-[18px] font-extrabold leading-none">{n}</div>
                        </div>
                      </div>
                    </At>
                  </motion.div>
                );
              })}
            {split &&
              shown.map((h) => {
                const a = AREAS[h.area];
                const on = sel?.id === h.id;
                return (
                  <motion.div
                    key={h.id}
                    className="absolute -translate-x-1/2 -translate-y-full"
                    style={{ zIndex: on ? 3 : 1 }}
                    initial={{ left: a.x * view.zoom, top: a.y * view.zoom, scale: 0, opacity: 0 }}
                    animate={{ left: h.x * view.zoom, top: h.y * view.zoom, scale: 1, opacity: 1 }}
                    exit={{ left: a.x * view.zoom, top: a.y * view.zoom, scale: 0, opacity: 0 }}
                    transition={spring}
                  >
                    <Pin on={on} text={`${h.deal === "매매" ? "" : h.deal + " "}${h.price}`} />
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </MapCanvas>
      </XRay>
      <div className="pointer-events-none absolute inset-x-0 top-2 z-10 space-y-2 px-3">
        <Search text="동네, 지하철역 검색" />
        <XRay label="FilterChips">
          <div className="pointer-events-auto">
            <Chips items={DEALS} on={(k) => deals.includes(k)} onTap={(k) => setDeals((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]))} />
          </div>
        </XRay>
      </div>
      <Zoom
        onIn={() => view.zoomBy(1.4, W / 2, H / 2 - 60)}
        onOut={() => {
          setSel(null);
          view.zoomBy(0.65, W / 2, H / 2 - 60);
        }}
      />
      {!split && (
        <div className="pointer-events-none absolute inset-x-0 z-10 text-center" style={{ top: 118 }}>
          <span className="rounded-full bg-black/70 px-3 py-1.5 text-[12px] font-semibold text-white">동네를 누르면 매물이 펼쳐져요</span>
        </div>
      )}
      {H > 0 && (
        <SnapSheet
          H={H}
          stops={[112, Math.round(H * 0.5), H - 8]}
          stop={stop}
          onStop={setStop}
          label="매물 시트"
          head={<div className="text-[17px] font-bold">{sel ? `${AREAS[sel.area].name} 매물` : `이 지도 안 매물 ${shown.length}개`}</div>}
        >
          <div className="space-y-2.5">
            {list.map((h) => (
              <button
                type="button"
                key={h.id}
                onClick={() => {
                  haptic("lightImpact");
                  setSel(h);
                }}
                className={`flex w-full gap-3 rounded-[14px] p-2 text-left ${sel?.id === h.id ? "bg-[#EEF2FF]" : "bg-[#F7F8FA]"}`}
              >
                <span className="size-[72px] shrink-0 rounded-[10px]" style={{ background: grad(["#A5B4FC", "#FCA5A5", "#86EFAC"][h.area], "#E5E7EB") }} />
                <span className="min-w-0 py-1">
                  <span className="block text-[16px] font-extrabold">
                    {h.deal} {h.price}
                  </span>
                  <span className="block text-[13px] text-black/55">
                    {h.rooms} · {h.size} · {AREAS[h.area].name}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </SnapSheet>
      )}
    </div>
  );
}

/* ───────────── 여행: 분류 탭 + 사진 카드 줄, 카드와 핀이 서로 따라간다 ───────────── */

type TripKind = "숙소" | "맛집" | "가 볼 곳" | "카페";
const TRIP: Record<TripKind, { name: string; x: number; y: number; note: string; colors: [string, string] }[]> = {
  숙소: [
    { name: "바다 앞 작은 호텔", x: 330, y: 620, note: "1박 9만 원 · ★4.8", colors: ["#60A5FA", "#1E3A8A"] },
    { name: "돌담 한옥 스테이", x: 260, y: 360, note: "1박 14만 원 · ★4.9", colors: ["#D6A77A", "#6B4423"] },
    { name: "숲속 오두막", x: 640, y: 250, note: "1박 11만 원 · ★4.7", colors: ["#4ADE80", "#14532D"] },
    { name: "항구 게스트하우스", x: 560, y: 520, note: "1박 4만 원 · ★4.5", colors: ["#F472B6", "#831843"] },
  ],
  맛집: [
    { name: "갈치 조림 골목", x: 410, y: 470, note: "점심 · ★4.6", colors: ["#FB923C", "#7C2D12"] },
    { name: "흑돼지 거리", x: 520, y: 380, note: "저녁 · ★4.7", colors: ["#F87171", "#7F1D1D"] },
    { name: "해녀 국수", x: 300, y: 560, note: "아침 · ★4.5", colors: ["#FDE047", "#854D0E"] },
  ],
  "가 볼 곳": [
    { name: "해돋이 오름", x: 700, y: 300, note: "걸어서 40분", colors: ["#FDBA74", "#9A3412"] },
    { name: "에메랄드 해변", x: 380, y: 680, note: "물놀이 · 노을", colors: ["#2DD4BF", "#134E4A"] },
    { name: "동백 숲길", x: 220, y: 260, note: "산책 1시간", colors: ["#F43F5E", "#4C0519"] },
  ],
  카페: [
    { name: "창 넓은 카페", x: 450, y: 600, note: "바다 보기 · ★4.8", colors: ["#A78BFA", "#3B0764"] },
    { name: "귤밭 카페", x: 600, y: 420, note: "귤 라테 · ★4.6", colors: ["#FB923C", "#C2410C"] },
  ],
};

export function TripMap() {
  const { ref, W, H } = useBox();
  const view = useMapView();
  const [kind, setKind] = useState<TripKind>("숙소");
  const [at, setAt] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const strip = useRef<HTMLDivElement>(null);
  const list = TRIP[kind];
  const CARD = 260;
  const focusOn = (p: { x: number; y: number }) => view.moveTo(p.x, p.y, W / 2, (H - 230) / 2 + 70);
  useEffect(() => {
    if (H) focusOn(list[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / (CARD + 10));
    if (i !== at && list[i]) {
      haptic("selectionClick");
      setAt(i);
      focusOn(list[i]);
    }
  };
  const go = (i: number) => strip.current?.scrollTo({ left: i * (CARD + 10), behavior: "smooth" });
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <MapCanvas
        view={view}
        onTap={(x, y) => {
          const n = list.map((q, j) => ({ j, d: Math.hypot(q.x - x, q.y - (y + 14)) })).sort((a, b) => a.d - b.d)[0];
          if (n && n.d < 40 / view.zoom) go(n.j);
        }}
      >
        {list.map((p, j) => (
          <At key={kind + p.name} x={p.x} y={p.y} zoom={view.zoom} z={j === at ? 2 : 1}>
            <Pin on={j === at} text={j === at ? p.name : String(j + 1)} />
          </At>
        ))}
      </MapCanvas>
      <div className="absolute inset-x-0 top-0 z-10 bg-white/95 px-4 pt-2 shadow-[0_2px_10px_rgba(0,0,0,.06)] backdrop-blur">
        <div className="text-[13px] font-semibold text-black/50">바닷가 마을 · 3박 4일</div>
        <XRay label="StickyTabSync">
          <div className="mt-1 flex gap-5">
            {(Object.keys(TRIP) as TripKind[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === kind}
                onClick={() => {
                  haptic("selectionClick");
                  setKind(k);
                  setAt(0);
                  strip.current?.scrollTo({ left: 0 });
                  focusOn(TRIP[k][0]);
                }}
                className={`relative pb-2.5 text-[16px] font-bold ${k === kind ? "text-[#191F28]" : "text-black/35"}`}
              >
                {k}
                {k === kind && <motion.span layoutId="trip-tab" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#191F28]" />}
              </button>
            ))}
          </div>
        </XRay>
      </div>
      <XRay label="SnapCarousel" className="absolute inset-x-0 bottom-3 z-10">
        <div ref={strip} onScroll={onScroll} className="flex snap-x snap-mandatory gap-[10px] overflow-x-auto px-[calc(50%-130px)] pb-1 [scrollbar-width:none]">
          {list.map((p, j) => {
            const s = saved.includes(p.name);
            return (
              <motion.div
                key={kind + p.name}
                className="relative h-[200px] shrink-0 snap-center overflow-hidden rounded-[18px] text-white shadow-[0_8px_24px_rgba(0,0,0,.2)]"
                style={{ width: CARD, background: grad(p.colors[0], p.colors[1], 160) }}
                animate={{ scale: j === at ? 1 : 0.92, opacity: j === at ? 1 : 0.75 }}
              >
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-10">
                  <div className="text-[18px] font-extrabold">{p.name}</div>
                  <div className="text-[13px] opacity-85">{p.note}</div>
                </div>
                <motion.button
                  type="button"
                  aria-label={`${p.name} 저장`}
                  aria-pressed={s}
                  whileTap={{ scale: 0.7 }}
                  onClick={() => {
                    haptic(s ? "selectionClick" : "lightImpact");
                    setSaved((l) => (s ? l.filter((x) => x !== p.name) : [...l, p.name]));
                  }}
                  className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/25 text-[18px]"
                >
                  <motion.span key={String(s)} initial={{ scale: s ? 0.3 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
                    {s ? "♥" : "♡"}
                  </motion.span>
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 탈것 부르기: 지도를 끌어 타는 곳을 정하고, 부르면 차가 다가온다 ───────────── */

const SPOTS = [
  { name: "도서관 정문", x: 340, y: 300 },
  { name: "시장 입구", x: 510, y: 330 },
  { name: "공원 북문", x: 640, y: 300 },
  { name: "역 2번 출구", x: 505, y: 440 },
  { name: "학교 후문", x: 350, y: 450 },
  { name: "강변 산책로", x: 420, y: 650 },
  { name: "버스 차고지", x: 680, y: 600 },
];
const DEST = { name: "회사", x: 760, y: 140 };
const RIDES = [
  { name: "일반", eta: 3, mult: 1, icon: "🚕" },
  { name: "넓은 차", eta: 6, mult: 1.4, icon: "🚐" },
  { name: "조용한 차", eta: 8, mult: 1.8, icon: "🚘" },
];

export function RideMap() {
  const { ref, W, H } = useBox();
  const view = useMapView(0.8, 1.6);
  const spring = useSpring();
  const reduce = useReducedMotion();
  const PANEL = 290;
  const pinY = (H - PANEL) / 2 + 20;
  const [lifted, setLifted] = useState(false);
  const [spot, setSpot] = useState(SPOTS[3]);
  const [ride, setRide] = useState(0);
  const [phase, setPhase] = useState<"pick" | "finding" | "coming">("pick");
  const [step, setStep] = useState(0);
  const carX = useMotionValue(200);
  const carY = useMotionValue(140);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => {
    if (H) view.moveTo(spot.x, spot.y, W / 2, pinY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  const land = () => {
    const x = (W / 2 - view.mx.get()) / view.zoom;
    const y = (pinY - view.my.get()) / view.zoom;
    const n = SPOTS.map((s) => ({ s, d: Math.hypot(s.x - x, s.y - y) })).sort((a, b) => a.d - b.d)[0].s;
    setLifted(false);
    haptic("selectionClick");
    setSpot(n);
    view.moveTo(n.x, n.y, W / 2, pinY);
  };
  const dist = Math.hypot(DEST.x - spot.x, DEST.y - spot.y);
  const fare = (m: number) => Math.round(((4800 + dist * 14) * m) / 100) * 100;
  const call = () => {
    haptic("mediumImpact");
    setPhase("finding");
    timer.current = setTimeout(() => {
      haptic("lightImpact");
      setPhase("coming");
      setStep(1);
      carX.set(spot.x - 220);
      carY.set(spot.y - 170);
      const t = reduce ? { duration: 0 } : { duration: 5, ease: "easeInOut" as const };
      animate(carX, spot.x - 18, t);
      animate(carY, spot.y - 8, t).then(() => {
        haptic("mediumImpact");
        setStep(2);
      });
    }, 1600);
  };
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <XRay label="DragPin">
        <MapCanvas view={view} onPan={() => phase === "pick" && setLifted(true)} onPanEnd={() => phase === "pick" && land()}>
          <At x={DEST.x} y={DEST.y} zoom={view.zoom}>
            <Pin on icon="🏁" text={DEST.name} />
          </At>
          {phase === "coming" && <Car x={carX} y={carY} zoom={view.zoom} />}
        </MapCanvas>
      </XRay>
      {/* 가운데 고정 핀: 지도를 끄는 동안 들렸다가 놓으면 내려앉는다 */}
      {H > 0 && phase === "pick" && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2" style={{ left: W / 2, top: pinY - 52 }}>
          <motion.div animate={{ y: lifted ? -16 : 0 }} transition={spring} className="flex flex-col items-center">
            <div className="whitespace-nowrap rounded-full bg-[#191F28] px-3 py-1.5 text-[13px] font-bold text-white shadow-lg">{lifted ? "여기서 탈게요" : spot.name}</div>
            <div className="h-5 w-[3px] bg-[#191F28]" />
          </motion.div>
          <motion.div className="mx-auto h-1.5 w-3 rounded-full bg-black/30" animate={{ scale: lifted ? 0.5 : 1, opacity: lifted ? 0.4 : 0.8 }} />
        </div>
      )}
      <div className="absolute inset-x-3 top-2 z-10 rounded-[16px] bg-white p-3 text-[14px] shadow-[0_2px_12px_rgba(0,0,0,.12)]">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-[#F59F00]" />
          <span className="font-semibold">{spot.name}</span>
          {phase === "pick" && <span className="ml-auto text-[12px] text-black/40">지도를 끌어 옮기기</span>}
        </div>
        <div className="ml-[3px] h-3 w-0.5 bg-black/15" />
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-[2px] bg-[#191F28]" />
          <span className="font-semibold">{DEST.name}</span>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-20 rounded-t-[22px] bg-white px-4 pb-4 pt-4 shadow-[0_-6px_24px_rgba(0,0,0,.12)]" style={{ height: PANEL }}>
        <AnimatePresence mode="wait" initial={false}>
          {phase === "pick" && (
            <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="space-y-1.5">
                {RIDES.map((r, j) => (
                  <button
                    key={r.name}
                    type="button"
                    aria-pressed={j === ride}
                    onClick={() => {
                      haptic("selectionClick");
                      setRide(j);
                    }}
                    className={`flex w-full items-center gap-3 rounded-[14px] border-2 px-3 py-2 text-left ${j === ride ? "border-[#191F28]" : "border-transparent bg-[#F7F8FA]"}`}
                  >
                    <span className="text-[24px]">{r.icon}</span>
                    <span className="flex-1">
                      <span className="block text-[15px] font-bold">{r.name}</span>
                      <span className="block text-[12px] text-black/50">{r.eta}분 뒤 도착</span>
                    </span>
                    <span className="text-[16px] font-extrabold tabular-nums">
                      <RollingCounter value={fare(r.mult)} suffix="원" />
                    </span>
                  </button>
                ))}
              </div>
              <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={call} className="mt-3 h-14 w-full rounded-[16px] bg-[#F59F00] text-[17px] font-extrabold text-white">
                {RIDES[ride].name} 부르기
              </motion.button>
            </motion.div>
          )}
          {phase === "finding" && (
            <motion.div key="find" className="grid h-full place-items-center text-center" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <div>
                <motion.div className="mx-auto mb-4 size-16 rounded-full bg-[#F59F00]" animate={{ scale: [1, 1.25, 1], opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} />
                <div className="text-[17px] font-bold">가까운 차를 찾고 있어요</div>
              </div>
            </motion.div>
          )}
          {phase === "coming" && (
            <motion.div key="come" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mb-3 flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-full bg-[#FFF4DB] text-[24px]">🚕</span>
                <div className="flex-1">
                  <div className="text-[17px] font-extrabold">{step === 2 ? "차가 도착했어요" : "12가 3456 · 흰색"}</div>
                  <div className="text-[13px] text-black/50">{spot.name}에서 기다려 주세요</div>
                </div>
              </div>
              <XRay label="LiveTracker">
                <LiveTracker steps={["배차 완료", "오는 중", "도착"]} current={step} eta={step === 2 ? undefined : `${RIDES[ride].eta}분`} color="#F59F00" />
              </XRay>
              <button
                type="button"
                onClick={() => {
                  haptic("selectionClick");
                  setPhase("pick");
                  setStep(0);
                }}
                className="mt-3 h-11 w-full rounded-[12px] bg-[#F2F4F6] text-[15px] font-bold text-[#4E5968]"
              >
                취소
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Car({ x, y, zoom }: { x: MotionValue<number>; y: MotionValue<number>; zoom: number }) {
  return (
    <motion.div className="absolute left-0 top-0 text-[26px]" style={{ x, y, scale: zoom, transformOrigin: "0 0" }}>
      🚕
    </motion.div>
  );
}

/* ───────────── 대중교통: 길 고르기 탭 + 길 선 + 남은 시간 ───────────── */

type Leg = { mode: "걷기" | "버스" | "지하철"; line?: string; min: number; pts: [number, number][] };
const ROUTES: { name: string; total: number; legs: Leg[] }[] = [
  {
    name: "최단 시간",
    total: 28,
    legs: [
      { mode: "걷기", min: 4, pts: [[300, 640], [340, 600]] },
      { mode: "지하철", line: "2호선", min: 17, pts: [[340, 600], [340, 430], [500, 430], [660, 300]] },
      { mode: "걷기", min: 7, pts: [[660, 300], [720, 200]] },
    ],
  },
  {
    name: "최소 환승",
    total: 34,
    legs: [
      { mode: "걷기", min: 2, pts: [[300, 640], [300, 600]] },
      { mode: "버스", line: "간선 101", min: 30, pts: [[300, 600], [500, 600], [500, 300], [720, 300]] },
      { mode: "걷기", min: 2, pts: [[720, 300], [720, 200]] },
    ],
  },
  {
    name: "덜 걷기",
    total: 36,
    legs: [
      { mode: "버스", line: "마을 7", min: 9, pts: [[300, 640], [180, 600], [180, 430]] },
      { mode: "지하철", line: "5호선", min: 25, pts: [[180, 430], [500, 430], [500, 200], [720, 200]] },
      { mode: "걷기", min: 2, pts: [[720, 200], [720, 190]] },
    ],
  },
];
const LEG_COLOR = { 걷기: "#ADB5BD", 버스: "#3B5BDB", 지하철: "#2F9E44" };

export function TransitMap() {
  const { ref, W, H } = useBox();
  const view = useMapView();
  const reduce = useReducedMotion();
  const [r, setR] = useState(0);
  const [stop, setStop] = useState(1);
  const [left, setLeft] = useState(192);
  useEffect(() => {
    if (H) view.moveTo(460, 420, W / 2, (H - Math.round(H * 0.42)) / 2 + 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 420 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const route = ROUTES[r];
  const first = route.legs.find((l) => l.mode !== "걷기")!;
  const end = route.legs[route.legs.length - 1].pts.at(-1)!;
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <MapCanvas
        view={view}
        under={route.legs.map((l, j) => (
          <motion.polyline
            key={`${r}-${j}`}
            points={l.pts.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke={LEG_COLOR[l.mode]}
            strokeWidth={l.mode === "걷기" ? 6 : 10}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={l.mode === "걷기" ? "2 12" : undefined}
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: j * 0.35 }}
          />
        ))}
      >
        <At x={300} y={640} zoom={view.zoom} center>
          <div className="size-4 rounded-full border-[3px] border-white bg-[#3B5BDB] shadow" />
        </At>
        <At x={end[0]} y={end[1]} zoom={view.zoom}>
          <Pin on icon="🏁" text="회사" />
        </At>
      </MapCanvas>
      <div className="absolute inset-x-3 top-2 z-10">
        <XRay label="GooeySegmented">
          <div className="flex rounded-[14px] bg-white p-1 shadow-[0_2px_12px_rgba(0,0,0,.12)]">
            {ROUTES.map((x, j) => (
              <button
                key={x.name}
                type="button"
                aria-pressed={j === r}
                onClick={() => {
                  haptic("selectionClick");
                  setR(j);
                }}
                className={`relative h-10 flex-1 text-[14px] font-bold ${j === r ? "text-white" : "text-black/50"}`}
              >
                {j === r && <motion.span layoutId="route-seg" className="absolute inset-0 rounded-[10px] bg-[#3B5BDB]" transition={{ type: "spring", stiffness: 500, damping: 32 }} />}
                <span className="relative">{x.name}</span>
              </button>
            ))}
          </div>
        </XRay>
      </div>
      {H > 0 && (
        <SnapSheet
          H={H}
          stops={[132, Math.round(H * 0.42), H - 8]}
          stop={stop}
          onStop={setStop}
          label="길 안내 시트"
          head={
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[26px] font-extrabold tabular-nums">
                  <RollingCounter value={route.total} suffix="분" />
                </span>
                <span className="text-[13px] font-semibold text-[#E03131] tabular-nums">
                  {first.line} {Math.floor(left / 60)}분 {left % 60}초 뒤 도착
                </span>
              </div>
              <div className="mt-2 flex h-6 gap-0.5 overflow-hidden rounded-full">
                {route.legs.map((l, j) => (
                  <motion.div key={`${r}-${j}`} layout className="grid place-items-center text-[11px] font-bold text-white" style={{ flexGrow: l.min, background: LEG_COLOR[l.mode] }}>
                    {l.min >= 5 ? `${l.min}분` : ""}
                  </motion.div>
                ))}
              </div>
            </div>
          }
        >
          <ol className="mt-2">
            {route.legs.map((l, j) => (
              <li key={`${r}-${j}`} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="mt-1 size-3 rounded-full" style={{ background: LEG_COLOR[l.mode] }} />
                  {j < route.legs.length - 1 && <span className="w-0.5 flex-1" style={{ background: LEG_COLOR[l.mode] }} />}
                </div>
                <div className="pb-4">
                  <div className="text-[15px] font-bold">
                    {l.mode} {l.line ?? ""}
                  </div>
                  <div className="text-[13px] text-black/50">{l.min}분</div>
                </div>
              </li>
            ))}
          </ol>
        </SnapSheet>
      )}
    </div>
  );
}

/* ───────────── 산길: 높이 그래프를 훑으면 지도 위 표시가 길을 따라 움직인다 ───────────── */

const TRAIL: [number, number][] = [
  [220, 700], [260, 620], [330, 590], [380, 520], [360, 450], [420, 390], [500, 360], [540, 290], [620, 260], [660, 200], [720, 170],
];
const ELEV = [120, 160, 190, 260, 300, 340, 330, 410, 470, 520, 548];
const along = (t: number): [number, number] => {
  const f = t * (TRAIL.length - 1);
  const i = Math.min(TRAIL.length - 2, Math.floor(f));
  const k = f - i;
  return [TRAIL[i][0] + (TRAIL[i + 1][0] - TRAIL[i][0]) * k, TRAIL[i][1] + (TRAIL[i + 1][1] - TRAIL[i][1]) * k];
};
const elevAt = (t: number) => {
  const f = t * (ELEV.length - 1);
  const i = Math.min(ELEV.length - 2, Math.floor(f));
  return Math.round(ELEV[i] + (ELEV[i + 1] - ELEV[i]) * (f - i));
};

export function TrailMap() {
  const { ref, W, H } = useBox();
  const view = useMapView();
  const [me, setMe] = useState(0.18);
  const [scrub, setScrub] = useState<number | null>(null);
  const [rec, setRec] = useState(false);
  const [sec, setSec] = useState(0);
  const PANEL = 250;
  useEffect(() => {
    if (H) view.moveTo(470, 440, W / 2, (H - PANEL) / 2 + 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  useEffect(() => {
    if (!rec) return;
    const id = setInterval(() => {
      setSec((s) => s + 1);
      setMe((m) => Math.min(1, m + 0.01));
    }, 1000);
    return () => clearInterval(id);
  }, [rec]);
  const t = scrub ?? me;
  const [px, py] = along(t);
  const CW = Math.max(100, W - 32);
  const CH = 84;
  const path = ELEV.map((e, j) => `${(j / (ELEV.length - 1)) * CW},${CH - ((e - 100) / 480) * CH}`).join(" L");
  const onChart = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const v = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (scrub === null || Math.round(v * 10) !== Math.round(scrub * 10)) haptic("selectionClick");
    setScrub(v);
  };
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden">
      <MapCanvas
        view={view}
        art={<div className="absolute inset-0" style={{ background: "radial-gradient(circle at 75% 20%, #A9C99A 0 12%, #BFD9AE 12% 26%, #D2E5C3 26% 42%, #E3EED8 42%)" }} />}
        under={
          <>
            <polyline points={TRAIL.map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={TRAIL.map((p) => p.join(",")).join(" ")} fill="none" stroke="#2B8A3E" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          </>
        }
      >
        <At x={720} y={170} zoom={view.zoom}>
          <Pin on icon="⛰️" text="정상 548m" />
        </At>
        <At x={px} y={py} zoom={view.zoom} center z={3}>
          <div className={`size-5 rounded-full border-[3px] border-white shadow-lg ${scrub === null ? "bg-[#1C7ED6]" : "bg-[#F08C00]"}`} />
        </At>
      </MapCanvas>
      <div className="absolute inset-x-0 bottom-0 z-20 rounded-t-[22px] bg-white px-4 pt-4 shadow-[0_-6px_24px_rgba(0,0,0,.12)]" style={{ height: PANEL }}>
        <div className="flex items-baseline justify-between">
          <div className="text-[15px] font-bold">
            {scrub !== null ? "이 지점은" : rec ? `기록 중 ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : "숲길 정상 코스"}
          </div>
          <div className="text-[13px] text-black/55 tabular-nums">
            {(t * 6.2).toFixed(1)}km · 높이 {elevAt(t)}m
          </div>
        </div>
        <XRay label="ScrubbingChart">
          <div
            className="relative mt-2 h-[84px] touch-none"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              onChart(e);
            }}
            onPointerMove={(e) => scrub !== null && onChart(e)}
            onPointerUp={() => setScrub(null)}
            onPointerCancel={() => setScrub(null)}
            role="slider"
            aria-label="높이 그래프, 훑으면 지도에 위치가 보여요"
            aria-valuenow={elevAt(t)}
          >
            <svg width={CW} height={CH} className="overflow-visible">
              <path d={`M0,${CH} L${path} L${CW},${CH} Z`} fill="#2B8A3E22" />
              <path d={`M${path}`} fill="none" stroke="#2B8A3E" strokeWidth={2.5} />
              <line x1={t * CW} x2={t * CW} y1={0} y2={CH} stroke={scrub === null ? "#1C7ED6" : "#F08C00"} strokeWidth={2} />
            </svg>
          </div>
        </XRay>
        <div className="mt-4">
          <XRay label="SlideToAct">
            {rec ? (
              <button
                type="button"
                onClick={() => {
                  haptic("mediumImpact");
                  setRec(false);
                }}
                className="h-14 w-full rounded-full bg-[#F2F4F6] text-[16px] font-bold"
              >
                기록 멈추기
              </button>
            ) : (
              <SlideToAct label="밀어서 기록 시작" doneLabel="출발!" onComplete={() => setRec(true)} />
            )}
          </XRay>
        </div>
      </div>
    </div>
  );
}
