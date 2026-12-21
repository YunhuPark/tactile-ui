"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { ReorderList, moveItem } from "@/components/motions/reorder-list";

/**
 * 음악 화면 틀. 재생 막대가 탭을 옮겨도 아래에 남고, 끌어 올리면 같은 막대가 그대로 커져 전체 재생 화면이 된다.
 * 전체 화면 배경은 지금 곡 앨범 그림의 색을 따라 바뀐다.
 */
export type Track = { title: string; artist: string; colors: [string, string]; seconds: number };

export const TRACKS: Track[] = [
  { title: "새벽 산책", artist: "잔잔한 밴드", colors: ["#E0565B", "#5B1A3A"], seconds: 214 },
  { title: "비 오는 창가", artist: "오후의 피아노", colors: ["#3B82C4", "#16324F"], seconds: 187 },
  { title: "여름 끝자락", artist: "바다 소년단", colors: ["#E8A33D", "#7A3B12"], seconds: 201 },
  { title: "퇴근길", artist: "도시 산책자", colors: ["#3FA37A", "#123B2C"], seconds: 176 },
  { title: "밤의 정원", artist: "달빛 오케스트라", colors: ["#8B5CF6", "#2A1458"], seconds: 233 },
];

type Music = {
  queue: Track[];
  at: number;
  playing: boolean;
  sec: number;
  play: (t: Track) => void;
  toggle: () => void;
  step: (d: 1 | -1) => void;
  reorder: (from: number, to: number) => void;
  liked: string[];
  setLiked: (title: string, v: boolean) => void;
};
const MusicCtx = createContext<Music | null>(null);
const useMusic = () => useContext(MusicCtx)!;

export function MusicProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState(TRACKS);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sec, setSec] = useState(0);
  const [liked, setLikedList] = useState<string[]>([]);
  const cur = queue[at];
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setSec((s) => (s + 1) % cur.seconds), 1000);
    return () => clearInterval(id);
  }, [playing, cur.seconds]);
  const value: Music = {
    queue,
    at,
    playing,
    sec,
    play: (t) => {
      haptic("lightImpact");
      setAt(Math.max(0, queue.findIndex((x) => x.title === t.title)));
      setSec(0);
      setPlaying(true);
    },
    toggle: () => {
      haptic("lightImpact");
      setPlaying((p) => !p);
    },
    step: (d) => {
      haptic("selectionClick");
      setAt((i) => (i + d + queue.length) % queue.length);
      setSec(0);
    },
    reorder: (from, to) => {
      const playingTitle = cur.title;
      const next = moveItem(queue, from, to);
      setQueue(next);
      setAt(next.findIndex((x) => x.title === playingTitle));
    },
    liked,
    setLiked: (title, v) => setLikedList((l) => (v ? [...new Set([...l, title])] : l.filter((x) => x !== title))),
  };
  return <MusicCtx.Provider value={value}>{children}</MusicCtx.Provider>;
}

const art = (t: Track) => `linear-gradient(135deg, ${t.colors[0]}, ${t.colors[1]})`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** 홈: 인사, 빠른 재생 타일, 추천 앨범 줄 */
export function MusicHome({ shelves = ["출근길에 듣는 노래", "비 오는 날", "집중할 때", "새로 나온 앨범"] }: { shelves?: string[] }) {
  const m = useMusic();
  const tiles = TRACKS.slice(0, 4).map((x, j) => ({ ...x, label: shelves[j] ?? x.title }));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#121212] px-4 pb-[120px] pt-3 text-white">
      <h1 className="mb-4 text-[24px] font-extrabold">좋은 아침이에요</h1>
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((x) => (
          <motion.button
            key={x.title}
            whileTap={{ scale: 0.96 }}
            onClick={() => m.play(x)}
            className="flex h-14 items-center gap-2.5 overflow-hidden rounded-[6px] bg-white/10 pr-2 text-left"
          >
            <span className="h-full w-14 shrink-0" style={{ background: art(x) }} />
            <span className="line-clamp-2 text-[13px] font-bold leading-tight">{x.label}</span>
          </motion.button>
        ))}
      </div>
      <h2 className="mb-3 mt-7 text-[20px] font-extrabold">오늘의 추천</h2>
      <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {TRACKS.map((x) => (
          <motion.button key={x.title} whileTap={{ scale: 0.96 }} onClick={() => m.play(x)} className="w-[140px] shrink-0 snap-start text-left">
            <span className="block aspect-square w-full rounded-[6px] shadow-[0_8px_24px_rgba(0,0,0,.4)]" style={{ background: art(x) }} />
            <span className="mt-2 block truncate text-[14px] font-bold">{x.title}</span>
            <span className="block truncate text-[12px] text-white/60">{x.artist}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

const MINI = 60;
const GAP = 6;

/**
 * 탭바 위에 붙은 재생 막대. 위로 끌거나 누르면 전체 재생 화면으로 커지고, 아래로 끌면 다시 막대로 줄어든다.
 * 놓을 때 속도와 위치로 어느 쪽에 붙을지 정하고 selectionClick.
 */
export function PlayerOverlay({ navHeight }: { navHeight: number }) {
  const m = useMusic();
  const cur = m.queue[m.at];
  const spring = useSpring();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [H, setH] = useState(0);
  const rest = Math.max(0, H - navHeight - GAP - MINI); // 접힌 막대의 위쪽 자리
  const y = useMotionValue(10000);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setH(el.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (H) y.set(open ? 0 : rest);
    // 높이를 처음 알았을 때만 맞춘다. 이후 움직임은 snap 이 맡는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H]);
  const shrink = useTransform(y, (v) => (rest ? Math.min(1, Math.max(0, v / rest)) : 1)); // 1 = 막대, 0 = 전체
  const height = useTransform(y, (v) => H - v - (rest ? (v / rest) * (navHeight + GAP) : 0));
  const side = useTransform(shrink, (s) => s * 8);
  const radius = useTransform(shrink, (s) => s * 10);
  const miniOpacity = useTransform(shrink, [0.75, 1], [0, 1]);
  const fullOpacity = useTransform(shrink, [0, 0.45], [1, 0]);
  const shade = useTransform(shrink, [0, 1], [1, 0.55]);

  const snap = (toOpen: boolean, v = 0) => {
    if (toOpen !== open) haptic("selectionClick");
    setOpen(toOpen);
    const target = toOpen ? 0 : rest;
    if (reduce) y.set(target);
    else animate(y, target, { ...spring, velocity: v });
  };
  const drag = useRef<{ y0: number; v0: number; t: number; last: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    y.stop();
    drag.current = { y0: e.clientY, v0: y.get(), t: e.timeStamp, last: e.clientY, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (Math.abs(e.clientY - d.y0) > 6) d.moved = true;
    y.set(Math.min(rest, Math.max(0, d.v0 + e.clientY - d.y0)));
    d.t = e.timeStamp;
    d.last = e.clientY;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return snap(!open);
    const dt = Math.max(1, e.timeStamp - d.t);
    const v = ((e.clientY - d.last) / dt) * 1000;
    const fling = Math.abs(v) > 500;
    snap(fling ? v < 0 : y.get() < rest / 2, v);
  };
  const handle = { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, style: { touchAction: "none" as const } };
  const liked = m.liked.includes(cur.title);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 z-30">
      {H > 0 && (
        <XRay label="MiniPlayer">
          <motion.div
            className="pointer-events-auto absolute overflow-hidden text-white shadow-[0_-4px_24px_rgba(0,0,0,.35)]"
            style={{ top: y, height, left: side, right: side, borderRadius: radius }}
            role="group"
            aria-label={`${cur.title}, ${m.playing ? "재생 중" : "멈춤"}`}
          >
            {/* 앨범 그림 색을 따라 바뀌는 배경 */}
            <motion.div className="absolute inset-0" animate={{ backgroundColor: cur.colors[0] }} transition={{ duration: reduce ? 0 : 0.6 }} />
            <motion.div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(18,18,18,.15) 0%, #121212 72%)", opacity: shade }} />

            {/* 접힌 막대 */}
            <motion.div {...handle} className="absolute inset-x-0 top-0 flex h-[60px] cursor-grab items-center gap-3 px-2.5" style={{ ...handle.style, opacity: miniOpacity }}>
              <span className="size-10 shrink-0 rounded-[4px]" style={{ background: art(cur) }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold">{cur.title}</span>
                <span className="block truncate text-[12px] text-white/70">{cur.artist}</span>
              </span>
              <button
                type="button"
                aria-label={m.playing ? "멈춤" : "재생"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={m.toggle}
                className="grid size-10 place-items-center text-[18px]"
              >
                {m.playing ? "❚❚" : "▶︎"}
              </button>
              <span className="absolute inset-x-2 bottom-0 h-[2px] bg-white/20">
                <span className="block h-full bg-white" style={{ width: `${(m.sec / cur.seconds) * 100}%` }} />
              </span>
            </motion.div>

            {/* 전체 재생 화면 */}
            <motion.div className="absolute inset-0 flex flex-col" style={{ opacity: fullOpacity, pointerEvents: open ? "auto" : "none" }}>
              <div {...handle} className="flex shrink-0 cursor-grab items-center justify-between px-5 pb-2 pt-[54px]">
                <button type="button" aria-label="접기" onPointerDown={(e) => e.stopPropagation()} onClick={() => snap(false)} className="grid size-9 place-items-center text-[20px]">
                  ⌄
                </button>
                <span className="text-[13px] font-semibold text-white/80">지금 재생 중</span>
                <span className="size-9" />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 [scrollbar-width:none]">
                <div className="mx-auto mt-2 aspect-square w-full overflow-hidden rounded-[8px] shadow-[0_16px_40px_rgba(0,0,0,.45)]">
                  <DoubleTapLike liked={liked} onChange={(v) => m.setLiked(cur.title, v)} label={`${cur.title} 좋아요`}>
                    <motion.div className="h-full w-full" animate={{ background: art(cur) }} transition={{ duration: reduce ? 0 : 0.6 }} />
                  </DoubleTapLike>
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[22px] font-extrabold">{cur.title}</div>
                    <div className="truncate text-[15px] text-white/70">{cur.artist}</div>
                  </div>
                  <motion.button
                    type="button"
                    aria-pressed={liked}
                    aria-label="좋아요"
                    whileTap={{ scale: 0.8 }}
                    onClick={() => {
                      haptic("lightImpact");
                      m.setLiked(cur.title, !liked);
                    }}
                    className="text-[24px]"
                    style={{ color: liked ? "#1ED760" : "rgba(255,255,255,.7)" }}
                  >
                    {liked ? "♥" : "♡"}
                  </motion.button>
                </div>
                <div className="mt-4 h-1 rounded-full bg-white/25">
                  <div className="h-full rounded-full bg-white" style={{ width: `${(m.sec / cur.seconds) * 100}%` }} />
                </div>
                <div className="mt-1.5 flex justify-between text-[12px] tabular-nums text-white/60">
                  <span>{clock(m.sec)}</span>
                  <span>{clock(cur.seconds)}</span>
                </div>
                <div className="mt-3 flex items-center justify-center gap-10">
                  <motion.button type="button" aria-label="이전 곡" whileTap={{ scale: 0.85 }} onClick={() => m.step(-1)} className="text-[26px]">
                    ⏮︎
                  </motion.button>
                  <motion.button type="button" aria-label={m.playing ? "멈춤" : "재생"} whileTap={{ scale: 0.9 }} onClick={m.toggle} className="grid size-16 place-items-center rounded-full bg-white text-[22px] text-black">
                    {m.playing ? "❚❚" : "▶︎"}
                  </motion.button>
                  <motion.button type="button" aria-label="다음 곡" whileTap={{ scale: 0.85 }} onClick={() => m.step(1)} className="text-[26px]">
                    ⏭︎
                  </motion.button>
                </div>
                <div className="mb-2 mt-8 text-[16px] font-bold">다음 곡</div>
                <XRay label="ReorderList">
                  <ReorderList
                    items={m.queue}
                    keyOf={(x) => x.title}
                    labelOf={(x) => x.title}
                    onReorder={m.reorder}
                    spacing={4}
                    radius={8}
                    renderItem={(x, _i, h) => (
                      <div className={`flex items-center gap-3 rounded-[8px] p-2 ${x.title === cur.title ? "bg-white/15" : "bg-white/5"}`}>
                        <span className="size-10 shrink-0 rounded-[4px]" style={{ background: art(x) }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-semibold" style={{ color: x.title === cur.title ? "#1ED760" : undefined }}>
                            {x.title}
                          </span>
                          <span className="block truncate text-[12px] text-white/60">{x.artist}</span>
                        </span>
                        <span className="text-white/60">{h}</span>
                      </div>
                    )}
                  />
                </XRay>
              </div>
            </motion.div>
          </motion.div>
        </XRay>
      )}
    </div>
  );
}
