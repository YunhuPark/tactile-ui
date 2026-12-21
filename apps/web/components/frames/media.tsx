"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { CardDeck } from "@/components/motions/card-deck";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { FloatingHearts } from "@/components/motions/floating-hearts";
import { GooeySegmented } from "@/components/motions/gooey-segmented";
import { HoldCompare } from "@/components/motions/hold-compare";
import { PageTurn } from "@/components/motions/page-turn";
import { PinchZoom } from "@/components/motions/pinch-zoom";
import { SkeletonBox } from "@/components/motions/skeleton-shimmer";
import { Chips, grad, useBox } from "@/components/frames/kit";

/* ───────────── 영상: 끌어서 작은 창으로, 둘러보는 동안 계속 재생 ───────────── */

const VIDEOS = [
  { title: "새벽의 추적자 1화", ch: "드라마 채널", len: "52:10", c: ["#1E3A8A", "#0F172A"] as const },
  { title: "우리 동네 요리왕 · 김치찌개 편", ch: "예능 채널", len: "18:42", c: ["#EA580C", "#7C2D12"] as const },
  { title: "바다 건너 일주일 · 첫날", ch: "여행 채널", len: "24:05", c: ["#0891B2", "#164E63"] as const },
  { title: "5분 만에 끝내는 스트레칭", ch: "운동 채널", len: "5:12", c: ["#16A34A", "#14532D"] as const },
  { title: "고양이가 상자를 좋아하는 이유", ch: "동물 채널", len: "9:30", c: ["#CA8A04", "#713F12"] as const },
];

export function VideoHome() {
  const { ref, W, H } = useBox();
  const spring = useSpring();
  const reduce = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [cur, setCur] = useState<number | null>(null);
  const [sec, setSec] = useState(0);
  const p = useMotionValue(0); // 0 = 크게, 1 = 작은 창
  const [mini, setMini] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (cur === null) return;
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [cur]);
  const MW = 168;
  const MH = 94;
  const fullH = W * (9 / 16);
  const vx = useTransform(p, (v) => v * (W - MW - 10));
  const vy = useTransform(p, (v) => v * (H - MH - 10));
  const vw = useTransform(p, (v) => W - v * (W - MW));
  const vh = useTransform(p, (v) => fullH - v * (fullH - MH));
  const sheetY = useTransform(p, (v) => fullH + v * H);
  const sheetO = useTransform(p, [0, 0.6], [1, 0]);
  const rad = useTransform(p, (v) => v * 12);
  const to = (m: boolean, vel = 0) => {
    if (m !== mini) haptic("selectionClick");
    setMini(m);
    if (reduce) p.set(m ? 1 : 0);
    else animate(p, m ? 1 : 0, { ...spring, velocity: vel });
  };
  const open = (i: number) => {
    haptic("lightImpact");
    setCur(i);
    setSec(0);
    p.set(0);
    setMini(false);
  };
  const d = useRef<{ y: number; p0: number; moved: boolean; t: number; last: number } | null>(null);
  const handle = {
    onPointerDown: (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      p.stop();
      d.current = { y: e.clientY, p0: p.get(), moved: false, t: e.timeStamp, last: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = d.current;
      if (!s) return;
      if (Math.abs(e.clientY - s.y) > 6) s.moved = true;
      p.set(Math.min(1, Math.max(0, s.p0 + (e.clientY - s.y) / (H * 0.7))));
      s.t = e.timeStamp;
      s.last = e.clientY;
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = d.current;
      d.current = null;
      if (!s) return;
      if (!s.moved) return mini ? to(false) : undefined;
      const v = (e.clientY - s.last) / Math.max(1, e.timeStamp - s.t);
      to(Math.abs(v) > 0.5 ? v > 0 : p.get() > 0.4, v * 2);
    },
  };
  const v = cur === null ? null : VIDEOS[cur];
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden bg-[#0F0F0F] text-white">
      <div className="h-full overflow-y-auto pb-6 [scrollbar-width:none]">
        <div className="flex gap-2 px-4 py-2">
          {["전체", "드라마", "예능", "여행", "운동"].map((c, j) => (
            <span key={c} className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold ${j === 0 ? "bg-white text-black" : "bg-white/10"}`}>
              {c}
            </span>
          ))}
        </div>
        <XRay label="SkeletonShimmer">
          <div className="space-y-5">
            {VIDEOS.map((x, j) =>
              loading ? (
                <div key={x.title} className="px-0">
                  <SkeletonBox className="aspect-video w-full !rounded-none opacity-20" />
                  <div className="mt-3 flex gap-3 px-4">
                    <SkeletonBox circle className="size-9 opacity-20" />
                    <div className="flex-1 space-y-2">
                      <SkeletonBox className="h-3.5 w-4/5 opacity-20" />
                      <SkeletonBox className="h-3 w-1/2 opacity-20" />
                    </div>
                  </div>
                </div>
              ) : (
                <motion.button key={x.title} type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => open(j)} className="block w-full text-left">
                  <span className="relative block aspect-video w-full" style={{ background: grad(x.c[0], x.c[1]) }}>
                    <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold">{x.len}</span>
                  </span>
                  <span className="mt-3 flex gap-3 px-4">
                    <span className="size-9 shrink-0 rounded-full" style={{ background: x.c[0] }} />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-snug">{x.title}</span>
                      <span className="block text-[12px] text-white/55">{x.ch} · 조회수 {(j + 3) * 7}만회</span>
                    </span>
                  </span>
                </motion.button>
              ),
            )}
          </div>
        </XRay>
      </div>
      {v && W > 0 && (
        <>
          <motion.div className="absolute inset-x-0 bottom-0 z-20 overflow-y-auto bg-[#0F0F0F] px-4 pt-3 [scrollbar-width:none]" style={{ top: sheetY, opacity: sheetO, pointerEvents: mini ? "none" : "auto" }}>
            <div className="text-[17px] font-bold">{v.title}</div>
            <div className="mt-1 text-[12px] text-white/55">{v.ch} · 아래로 끌면 작게 볼 수 있어요</div>
            <div className="mb-2 mt-5 text-[14px] font-bold">다음 영상</div>
            {VIDEOS.filter((_, j) => j !== cur).map((x) => (
              <button key={x.title} type="button" onClick={() => open(VIDEOS.indexOf(x))} className="mb-3 flex w-full gap-3 text-left">
                <span className="aspect-video w-[140px] shrink-0 rounded-md" style={{ background: grad(x.c[0], x.c[1]) }} />
                <span className="text-[13px] font-semibold leading-snug">{x.title}</span>
              </button>
            ))}
          </motion.div>
          <XRay label="MiniPlayer">
            <motion.div
              {...handle}
              className="absolute left-0 top-0 z-30 cursor-grab touch-none overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,.5)]"
              style={{ x: vx, y: vy, width: vw, height: vh, borderRadius: rad, background: grad(v.c[0], v.c[1]) }}
              role="group"
              aria-label={`${v.title} 재생 중, ${mini ? "작은 창" : "크게"}`}
            >
              <div className="absolute inset-0 grid place-items-center text-[28px] opacity-70">▶︎</div>
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                <div className="h-full bg-[#FF0033]" style={{ width: `${(sec % 60) / 0.6}%` }} />
              </div>
              {mini && (
                <button
                  type="button"
                  aria-label="닫기"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    haptic("selectionClick");
                    setCur(null);
                  }}
                  className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-black/60 text-[13px]"
                >
                  ✕
                </button>
              )}
            </motion.div>
          </XRay>
        </>
      )}
    </div>
  );
}

/* ───────────── 웹툰: 세로로 내려 보다가 끝에서 당기면 다음 화 ───────────── */

const CUTS = [
  { bg: ["#FDE68A", "#FCA5A5"], say: "오늘따라 이상하게 조용하네…", h: 360 },
  { bg: ["#BFDBFE", "#A5B4FC"], say: "저기 누구 있어요?", h: 300 },
  { bg: ["#1F2937", "#111827"], say: "……", h: 420 },
  { bg: ["#FBCFE8", "#F9A8D4"], say: "깜짝이야! 너였구나!", h: 340 },
  { bg: ["#BBF7D0", "#86EFAC"], say: "다음 이야기에 계속", h: 280 },
];

export function ToonViewer() {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [ep, setEp] = useState(12);
  const [bar, setBar] = useState(true);
  const [liked, setLiked] = useState<number[]>([]);
  const last = useRef(0);
  const [pull, setPull] = useState(0);
  const d = useRef<number | null>(null);
  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const y = el.scrollTop;
    if (Math.abs(y - last.current) > 8) {
      setBar(y < last.current || y < 40);
      last.current = y;
    }
  };
  const next = () => {
    haptic("mediumImpact");
    setEp((e) => e + 1);
    setPull(0);
    setLiked([]);
    box.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-white">
      <motion.div className="absolute inset-x-0 top-0 z-10 flex h-12 items-center justify-between bg-white/95 px-4 shadow-[0_1px_0_rgba(0,0,0,.06)] backdrop-blur" animate={{ y: bar ? 0 : -56 }}>
        <span className="text-[16px] font-bold">골목 끝 고양이 · {ep}화</span>
        <span className="text-[13px] text-black/45">♥ {liked.length}</span>
      </motion.div>
      <div ref={box} onScroll={onScroll} className="h-full overflow-y-auto pt-12 [scrollbar-width:none]">
        <XRay label="VerticalScroll">
          {CUTS.map((c, j) => (
            <DoubleTapLike
              key={`${ep}-${j}`}
              liked={liked.includes(j)}
              onChange={(v) => setLiked((l) => (v ? [...l, j] : l.filter((x) => x !== j)))}
              label={`${j + 1}번째 컷 좋아요`}
            >
              <div className="relative flex items-end justify-center p-6" style={{ height: c.h, background: grad(c.bg[0], c.bg[1], 180) }}>
                <div className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40" />
                <div className={`relative rounded-[20px] px-4 py-2.5 text-[15px] font-semibold shadow ${j === 2 ? "bg-black text-white" : "bg-white"}`}>{c.say}</div>
              </div>
            </DoubleTapLike>
          ))}
        </XRay>
        <XRay label="NextEpisode">
          <div
            className="grid h-[200px] touch-none place-items-center bg-[#F7F8FA] text-center"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              d.current = e.clientY;
            }}
            onPointerMove={(e) => {
              if (d.current === null) return;
              const v = Math.min(1, Math.max(0, (d.current - e.clientY) / 140));
              if (v >= 1 && pull < 1) haptic("selectionClick");
              setPull(v);
            }}
            onPointerUp={() => {
              d.current = null;
              if (pull >= 1) next();
              else setPull(0);
            }}
            onPointerCancel={() => {
              d.current = null;
              setPull(0);
            }}
            onClick={() => pull === 0 && next()}
            role="button"
            aria-label={`${ep + 1}화 보기`}
          >
            <div>
              <svg width={56} height={56} className="mx-auto -rotate-90">
                <circle cx={28} cy={28} r={24} fill="none" stroke="#E5E8EB" strokeWidth={5} />
                <circle cx={28} cy={28} r={24} fill="none" stroke="#00C473" strokeWidth={5} strokeDasharray={151} strokeDashoffset={151 * (1 - pull)} strokeLinecap="round" />
              </svg>
              <div className="mt-2 text-[16px] font-bold">{pull >= 1 ? "놓으면 다음 화" : `위로 당겨서 ${ep + 1}화`}</div>
            </div>
          </div>
        </XRay>
      </div>
    </div>
  );
}

/* ───────────── 독서: 표지를 누르면 그 자리에서 커지며 책이 열린다 ───────────── */

const BOOKS = [
  { title: "달빛 정원", by: "한여름", c: ["#4338CA", "#1E1B4B"], at: 0.42 },
  { title: "작은 섬의 하루", by: "윤바다", c: ["#0E7490", "#164E63"], at: 0.15 },
  { title: "느리게 걷는 법", by: "숲길", c: ["#B45309", "#78350F"], at: 0.78 },
  { title: "고양이의 서랍", by: "도토리", c: ["#BE185D", "#831843"], at: 0 },
  { title: "겨울 기차", by: "이눈", c: ["#475569", "#1E293B"], at: 0 },
  { title: "여름 레몬", by: "새콤", c: ["#CA8A04", "#713F12"], at: 0 },
];
const PAGES = [
  "창문을 열자 밤공기가 방 안으로 천천히 들어왔다. 정원 끝 오래된 벤치 위에 달빛이 고여 있었다.",
  "그녀는 신발을 신지 않은 채 잔디를 밟았다. 이슬이 발등을 적셨지만, 이상하게 차갑지 않았다.",
  "벤치에 앉자 어디선가 낮은 노랫소리가 들렸다. 오래전에 잊었다고 생각한 노래였다.",
  "노래는 정원 한가운데 우물에서 올라오고 있었다. 그녀는 한 걸음, 또 한 걸음 다가갔다.",
];

export function BookShelf() {
  const [open, setOpen] = useState<number | null>(null);
  const b = open === null ? null : BOOKS[open];
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-[#FAF7F2]">
      <div className="h-full overflow-y-auto px-4 pb-6 pt-2 [scrollbar-width:none]">
        <div className="text-[22px] font-extrabold">내 서재</div>
        <div className="mt-3 text-[14px] font-bold text-black/55">이어 읽기</div>
        <XRay label="ContainerTransform">
          <div className="mt-2 grid grid-cols-3 gap-3">
            {BOOKS.map((x, j) => (
              <button
                key={x.title}
                type="button"
                onClick={() => {
                  haptic("lightImpact");
                  setOpen(j);
                }}
                className="text-left"
                aria-label={`${x.title} 열기`}
              >
                <motion.span
                  layoutId={`book-${j}`}
                  className="relative block aspect-[3/4.4] overflow-hidden rounded-[4px_10px_10px_4px] shadow-[2px_6px_14px_rgba(0,0,0,.22)]"
                  style={{ background: grad(x.c[0], x.c[1], 160) }}
                >
                  <span className="absolute inset-y-0 left-1.5 w-px bg-white/25" />
                  <span className="absolute inset-x-2 top-3 text-[13px] font-extrabold leading-tight text-white">{x.title}</span>
                  <span className="absolute bottom-2 left-2 text-[10px] text-white/70">{x.by}</span>
                </motion.span>
                <span className="mt-1.5 block h-1 rounded-full bg-black/10">
                  <span className="block h-full rounded-full bg-[#191F28]" style={{ width: `${x.at * 100}%` }} />
                </span>
              </button>
            ))}
          </div>
        </XRay>
      </div>
      <AnimatePresence>
        {b && open !== null && (
          <motion.div layoutId={`book-${open}`} className="absolute inset-0 z-20 flex flex-col overflow-hidden bg-[#FFFDF8]" style={{ borderRadius: 0 }}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.15 } }} exit={{ opacity: 0, transition: { duration: 0.05 } }} className="flex h-full flex-col">
              <div className="flex items-center justify-between px-4 py-3">
                <button
                  type="button"
                  aria-label="닫기"
                  onClick={() => {
                    haptic("selectionClick");
                    setOpen(null);
                  }}
                  className="text-[22px]"
                >
                  ‹
                </button>
                <span className="text-[14px] font-bold">{b.title}</span>
                <span className="w-5" />
              </div>
              <div className="flex-1 px-5 pt-4">
                <XRay label="PageTurn">
                  <PageTurn pages={PAGES} height={440} label={b.title} />
                </XRay>
                <p className="mt-4 text-center text-[12px] text-black/40">오른쪽을 누르거나 밀면 다음 쪽</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────── 뉴스: 카드로 넘기고 이모지로 반응 ───────────── */

const NEWS = [
  { cat: "경제", head: "동네 시장 상인들, 함께 쓰는 배달 앱 만들었다", sum: "작은 가게 열두 곳이 모여 수수료 없는 배달을 시작했다.", c: "#3B82F6" },
  { cat: "과학", head: "올겨울 유성우, 자정 넘어 가장 잘 보인다", sum: "도심을 벗어나 북동쪽 하늘을 보면 시간당 수십 개를 볼 수 있다.", c: "#8B5CF6" },
  { cat: "생활", head: "버스 도착 알림, 다음 달부터 한 정거장 전에", sum: "정류장 앞에서 기다리는 시간을 줄이려는 시도다.", c: "#10B981" },
  { cat: "스포츠", head: "마지막 1분 역전골, 동네 축구팀 첫 우승", sum: "창단 7년 만의 우승에 경기장이 들썩였다.", c: "#F59E0B" },
  { cat: "문화", head: "폐교가 작은 미술관으로 돌아왔다", sum: "교실마다 마을 사람들이 그린 그림이 걸렸다.", c: "#EC4899" },
];
const EMOJI = ["👍", "😮", "😢", "😡"];

export function NewsCards() {
  const [loading, setLoading] = useState(true);
  const [left, setLeft] = useState(NEWS);
  const [count, setCount] = useState([12, 4, 2, 1]);
  const [floats, setFloats] = useState<{ id: number; e: string; x: number }[]>([]);
  const n = useRef(0);
  useEffect(() => {
    const id = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(id);
  }, []);
  const react = (j: number) => {
    haptic("lightImpact");
    setCount((c) => c.map((v, k) => (k === j ? v + 1 : v)));
    const id = n.current++;
    setFloats((f) => [...f, { id, e: EMOJI[j], x: 40 + j * 70 }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 900);
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F2F4F6] px-4 pt-2">
      <div className="flex items-baseline justify-between">
        <div className="text-[22px] font-extrabold">오늘의 뉴스</div>
        <div className="text-[13px] text-black/45">{left.length}개 남음</div>
      </div>
      <div className="relative mt-3 flex-1">
        {loading ? (
          <XRay label="SkeletonShimmer">
            <div className="h-[380px] space-y-3 rounded-[24px] bg-white p-6">
              <SkeletonBox className="h-5 w-16" />
              <SkeletonBox className="h-7 w-full" />
              <SkeletonBox className="h-7 w-3/4" />
              <SkeletonBox className="mt-6 h-40 w-full" />
            </div>
          </XRay>
        ) : left.length ? (
          <XRay label="SwipeCardDeck">
            <CardDeck
              key={left.length}
              items={left}
              likeLabel="저장"
              passLabel="넘기기"
              onSwipe={(it) => setLeft((l) => l.filter((x) => x !== it))}
              render={(x) => (
                <div className="flex h-[380px] flex-col rounded-[24px] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,.08)]">
                  <span className="self-start rounded-full px-2.5 py-1 text-[12px] font-bold text-white" style={{ background: x.c }}>
                    {x.cat}
                  </span>
                  <div className="mt-3 text-[22px] font-extrabold leading-snug">{x.head}</div>
                  <div className="mt-3 text-[15px] leading-relaxed text-black/60">{x.sum}</div>
                  <div className="mt-auto h-28 rounded-[16px]" style={{ background: grad(x.c, "#F2F4F6", 160) }} />
                </div>
              )}
            />
          </XRay>
        ) : (
          <div className="grid h-[380px] place-items-center rounded-[24px] bg-white text-center">
            <div>
              <div className="text-[36px]">✓</div>
              <div className="mt-2 font-bold">오늘 뉴스를 다 봤어요</div>
              <button type="button" onClick={() => setLeft(NEWS)} className="mt-3 text-[14px] font-semibold text-[#3182F6]">
                처음부터 다시
              </button>
            </div>
          </div>
        )}
      </div>
      <XRay label="EmojiReaction">
        <div className="relative mb-4 flex justify-between rounded-[20px] bg-white px-4 py-3">
          {EMOJI.map((e, j) => (
            <motion.button key={e} type="button" whileTap={{ scale: 1.4 }} onClick={() => react(j)} className="flex items-center gap-1.5 text-[22px]" aria-label={`${e} 반응, ${count[j]}`}>
              {e}
              <span className="text-[14px] font-bold tabular-nums text-black/55">{count[j]}</span>
            </motion.button>
          ))}
          <AnimatePresence>
            {floats.map((f) => (
              <motion.span key={f.id} className="pointer-events-none absolute top-0 text-[26px]" style={{ left: f.x }} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -120, opacity: 0, scale: 1.4 }} transition={{ duration: 0.9 }}>
                {f.e}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 사진: 필터를 넘기고, 누르고 있으면 원본 ───────────── */

const FILTERS = [
  { name: "원본", css: "none" },
  { name: "따뜻하게", css: "sepia(.35) saturate(1.4) hue-rotate(-10deg)" },
  { name: "선명하게", css: "contrast(1.25) saturate(1.5)" },
  { name: "흑백", css: "grayscale(1) contrast(1.1)" },
  { name: "시원하게", css: "hue-rotate(20deg) saturate(1.2) brightness(1.05)" },
  { name: "필름", css: "sepia(.2) contrast(.9) brightness(1.1) saturate(.8)" },
];

function Scene({ filter = "none" }: { filter?: string }) {
  return (
    <div className="absolute inset-0" style={{ filter }}>
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,#F9A86B 0%,#F47C6B 35%,#7A5BA8 70%,#2E3A6B 100%)" }} />
      <div className="absolute left-1/2 top-[38%] aspect-square w-[27%] -translate-x-1/2 rounded-full bg-[#FFE29A]" />
      <div className="absolute inset-x-0 bottom-0 h-[38%] bg-[#1F2A4A]" style={{ clipPath: "polygon(0 40%,18% 10%,35% 35%,55% 0,75% 30%,100% 8%,100% 100%,0 100%)" }} />
    </div>
  );
}

export function PhotoEditor() {
  const [fx, setFx] = useState(2);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-black text-white">
      <div className="flex items-center justify-between px-4 py-2 text-[15px]">
        <span className="text-white/70">취소</span>
        <span className="font-bold">편집</span>
        <span className="font-bold text-[#FFD60A]">저장</span>
      </div>
      <div className="flex-1 px-3">
        <XRay label="PinchZoom">
          <PinchZoom label="사진">
            <XRay label="HoldCompare">
              <HoldCompare label="사진 보정" before={<Scene />} after={<Scene filter={FILTERS[fx].css} />} beforeLabel="원본" afterLabel={FILTERS[fx].name} height={420} />
            </XRay>
          </PinchZoom>
        </XRay>
        <p className="mt-2 text-center text-[12px] text-white/45">꾹 누르면 원본 · 두 번 누르면 확대</p>
      </div>
      <XRay label="FilterStrip">
        <div className="flex gap-2.5 overflow-x-auto px-4 pb-4 pt-3 [scrollbar-width:none]">
          {FILTERS.map((x, j) => (
            <button
              key={x.name}
              type="button"
              aria-pressed={j === fx}
              onClick={() => {
                haptic("selectionClick");
                setFx(j);
              }}
              className="shrink-0 text-center"
            >
              <motion.span animate={{ scale: j === fx ? 1.06 : 1 }} className={`relative block size-[68px] overflow-hidden rounded-[10px] ${j === fx ? "ring-2 ring-[#FFD60A]" : ""}`}>
                <Scene filter={x.css} />
              </motion.span>
              <span className={`mt-1 block text-[11px] ${j === fx ? "font-bold text-[#FFD60A]" : "text-white/60"}`}>{x.name}</span>
            </button>
          ))}
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 팬덤: 라이브에 하트 쏟기, 글·라이브·굿즈 오가기 ───────────── */

const CHAT = ["오늘 노래 너무 좋다", "처음 왔어요!", "목소리 무슨 일", "앵콜 앵콜", "사랑해요", "여기 새벽 3시예요"];

export function FandomLive() {
  const [tab, setTab] = useState(1);
  const [hearts, setHearts] = useState(1280);
  const [likes, setLikes] = useState<number[]>([]);
  const [msgs, setMsgs] = useState<string[]>(CHAT.slice(0, 3));
  useEffect(() => {
    let k = 3;
    const id = setInterval(() => setMsgs((m) => [...m.slice(-4), CHAT[k++ % CHAT.length]]), 1600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-black text-white">
      <div className="px-4 pb-3 pt-1">
        <div className="flex items-center gap-3">
          <span className="size-11 rounded-full" style={{ background: grad("#F472B6", "#7C3AED") }} />
          <div>
            <div className="text-[17px] font-extrabold">별빛 소년단</div>
            <div className="text-[12px] text-white/55">멤버십 · 팬 12만 명</div>
          </div>
        </div>
        <XRay label="GooeySegmented" className="mt-3 block">
          <GooeySegmented labels={["글", "라이브", "굿즈"]} selected={tab} onChange={setTab} trackColor="#1F1F1F" />
        </XRay>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:none]">
        {tab === 1 && (
          <div className="relative h-[360px] overflow-hidden rounded-[18px]" style={{ background: grad("#7C3AED", "#DB2777", 160) }}>
            <span className="absolute left-3 top-3 z-10 rounded bg-[#FF0050] px-2 py-0.5 text-[12px] font-extrabold">LIVE</span>
            <XRay label="FloatingHearts" className="absolute inset-x-0 bottom-0 z-10 flex justify-center">
              <FloatingHearts count={hearts} onTap={() => setHearts((h) => h + 1)} label="하트 보내기" color="#FF4D8D" height={330} />
            </XRay>
            <div className="pointer-events-none absolute bottom-14 left-3 space-y-1">
              <AnimatePresence initial={false}>
                {msgs.map((m, j) => (
                  <motion.div key={`${m}-${j}-${msgs.length}`} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="w-fit rounded-full bg-black/35 px-2.5 py-1 text-[12px]">
                    {m}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
        {tab === 0 && (
          <div className="space-y-3">
            {["연습실에서 한 컷 📸", "오늘 무대 고마웠어요", "새 앨범 녹음 끝!"].map((t, j) => (
              <div key={t} className="overflow-hidden rounded-[18px] bg-[#161616]">
                <DoubleTapLike liked={likes.includes(j)} onChange={(v) => setLikes((l) => (v ? [...l, j] : l.filter((x) => x !== j)))} label={`${t} 좋아요`}>
                  <div className="h-[220px]" style={{ background: grad(["#F472B6", "#60A5FA", "#FBBF24"][j], "#111", 160) }} />
                </DoubleTapLike>
                <div className="p-3 text-[14px]">{t}</div>
              </div>
            ))}
          </div>
        )}
        {tab === 2 && (
          <div className="grid grid-cols-2 gap-3">
            {["응원봉", "포토카드 세트", "후드티", "키링"].map((g, j) => (
              <div key={g}>
                <div className="aspect-square rounded-[14px]" style={{ background: grad(["#A78BFA", "#F9A8D4", "#93C5FD", "#FDE68A"][j], "#222", 150) }} />
                <div className="mt-1.5 text-[14px] font-semibold">{g}</div>
                <div className="text-[13px] text-white/55">{(j + 2) * 9000}원</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── 공연: 대기 순서 → 좌석 확대 → 등급 색으로 거르기 ───────────── */

type Grade = "VIP" | "R" | "S";
const GRADE: Record<Grade, { c: string; price: number }> = { VIP: { c: "#A855F7", price: 154000 }, R: { c: "#F43F5E", price: 132000 }, S: { c: "#0EA5E9", price: 99000 } };
const ROWS = "ABCDEFGHIJ".split("");
const gradeOf = (r: number): Grade => (r < 3 ? "VIP" : r < 6 ? "R" : "S");
const taken = (r: number, c: number) => (r * 7 + c * 13) % 5 < 3;

export function SeatPicker() {
  const [queue, setQueue] = useState(1240);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (queue <= 0) return;
    const id = setTimeout(() => {
      const nx = Math.max(0, queue - 97);
      if (nx === 0) haptic("mediumImpact");
      setQueue(nx);
    }, 250);
    return () => clearTimeout(id);
  }, [queue]);
  const [paid, setPaid] = useState(false);
  const total = picked.reduce((s, k) => s + GRADE[gradeOf(ROWS.indexOf(k[0]))].price, 0);
  if (queue > 0)
    return (
      <div className="grid min-h-0 flex-1 place-items-center bg-[#111] px-8 text-center text-white">
        <XRay label="QueueGauge">
          <div>
            <div className="text-[15px] text-white/60">앞에 기다리는 사람</div>
            <div className="mt-1 text-[44px] font-extrabold tabular-nums">{queue.toLocaleString()}명</div>
            <div className="mt-5 h-2 w-[260px] overflow-hidden rounded-full bg-white/15">
              <motion.div className="h-full rounded-full bg-[#F43F5E]" animate={{ width: `${(1 - queue / 1240) * 100}%` }} />
            </div>
            <div className="mt-4 text-[13px] text-white/45">이 화면을 나가면 순서가 뒤로 가요</div>
          </div>
        </XRay>
      </div>
    );
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#111] text-white">
      <div className="px-4 pt-1">
        <div className="text-[13px] text-white/55">별빛 콘서트 · 토 19:00</div>
        <div className="mt-2">
          <XRay label="FilterChips">
            <Chips dark items={["VIP", "R", "S"] as Grade[]} icon={(g) => <span className="inline-block size-2 rounded-full" style={{ background: GRADE[g].c }} />} on={(g) => grades.includes(g)} onTap={(g) => setGrades((l) => (l.includes(g) ? l.filter((x) => x !== g) : [...l, g]))} />
          </XRay>
        </div>
      </div>
      <div className="min-h-0 flex-1 px-3 pt-2">
        <XRay label="PinchZoom">
          <PinchZoom label="좌석 배치도" max={3}>
            <div className="rounded-[14px] bg-[#1A1A1A] p-3">
              <div className="mx-auto mb-4 h-7 w-3/4 rounded-b-[40px] bg-white/15 text-center text-[11px] leading-7 text-white/60">무대</div>
              <div className="space-y-1">
                {ROWS.map((r, ri) => (
                  <div key={r} className="flex items-center justify-center gap-[3px]">
                    <span className="w-3 text-[8px] text-white/35">{r}</span>
                    {Array.from({ length: 14 }, (_, c) => {
                      const k = `${r}${c + 1}`;
                      const g = gradeOf(ri);
                      const off = taken(ri, c);
                      const dim = grades.length > 0 && !grades.includes(g);
                      const on = picked.includes(k);
                      return (
                        <motion.button
                          key={k}
                          type="button"
                          disabled={off}
                          aria-label={`${k} ${g}석${off ? " 팔림" : ""}`}
                          aria-pressed={on}
                          whileTap={{ scale: 1.6 }}
                          onClick={() => {
                            haptic(on ? "selectionClick" : "lightImpact");
                            setPaid(false);
                            setPicked((l) => (on ? l.filter((x) => x !== k) : l.length >= 2 ? [l[1], k] : [...l, k]));
                          }}
                          className={`size-[17px] rounded-[4px] ${c === 6 ? "mr-2" : ""}`}
                          style={{ background: off ? "#333" : on ? "#fff" : GRADE[g].c, opacity: dim && !off ? 0.15 : 1 }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </PinchZoom>
        </XRay>
        <p className="mt-2 text-center text-[12px] text-white/40">두 번 누르면 확대 · 최대 2자리</p>
      </div>
      <div className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
        <div className="flex-1">
          <div className="text-[13px] text-white/55" aria-live="polite">{paid ? `${picked.join(", ")} 예매했어요` : picked.length ? picked.join(", ") : "자리를 골라 주세요"}</div>
          <div className="text-[18px] font-extrabold tabular-nums">{total.toLocaleString()}원</div>
        </div>
        <motion.button type="button" whileTap={{ scale: 0.96 }} disabled={!picked.length || paid} onClick={() => { haptic("heavyImpact"); setPaid(true); }} className={`h-12 rounded-[14px] px-6 text-[16px] font-bold ${paid ? "bg-white/15" : "bg-[#F43F5E] disabled:opacity-30"}`}>
          {paid ? "예매 완료 ✓" : "결제하기"}
        </motion.button>
      </div>
    </div>
  );
}
