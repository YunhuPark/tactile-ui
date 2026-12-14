"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";
import { HomeIndicator, ScreenRoot, StatusBar, XRay } from "@/components/phone";
import { ContainerTransform } from "@/components/motions/container-transform";
import { ContextMenu } from "@/components/motions/context-menu";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { SkeletonSwitcher, SkeletonText } from "@/components/motions/skeleton-shimmer";

/* ───────────── Media & Editorial Reader Kit ───────────── */

type Track = { title: string; seconds: number };
type Album = { id: string; title: string; artist: string; emoji: string; colors: [string, string]; tracks: Track[] };
const ALBUMS: Album[] = [
  {
    id: "dawn",
    title: "새벽 산책",
    artist: "Tactile Trio",
    emoji: "🌅",
    colors: ["#FFB36B", "#FF6F91"],
    tracks: [
      { title: "첫 버스", seconds: 184 },
      { title: "젖은 보도블록", seconds: 212 },
      { title: "편의점 불빛", seconds: 167 },
      { title: "해가 뜨기 전", seconds: 240 },
    ],
  },
  {
    id: "city",
    title: "도시의 밤",
    artist: "Night Shift",
    emoji: "🌃",
    colors: ["#3B4CCA", "#7C5CFF"],
    tracks: [
      { title: "막차", seconds: 198 },
      { title: "네온", seconds: 205 },
      { title: "창문 너머", seconds: 231 },
    ],
  },
  {
    id: "forest",
    title: "숲의 오후",
    artist: "초록 소리",
    emoji: "🌲",
    colors: ["#16C784", "#0B8457"],
    tracks: [
      { title: "나뭇잎 사이", seconds: 176 },
      { title: "작은 개울", seconds: 189 },
      { title: "바람이 지나간 자리", seconds: 226 },
    ],
  },
  {
    id: "sea",
    title: "바다 편지",
    artist: "Blue Note Club",
    emoji: "🌊",
    colors: ["#00B4D8", "#0077B6"],
    tracks: [
      { title: "파도 소리", seconds: 201 },
      { title: "모래 위 발자국", seconds: 187 },
    ],
  },
];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const grad = (a: Album) => `linear-gradient(135deg, ${a.colors[0]}, ${a.colors[1]})`;

export function MediaKit() {
  const spring = useSpring();
  const ts = useTimeScale() > 1 ? 0.2 : 1;
  const fluid = { type: "spring" as const, stiffness: 180 * ts * ts, damping: 24 * ts };
  const [open, setOpen] = useState<Album | null>(null);
  const [now, setNow] = useState<{ album: Album; index: number } | null>(null);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const track = now ? now.album.tracks[now.index] : null;

  useEffect(() => {
    if (!playing || !track) return;
    const id = setInterval(() => setPos((p) => Math.min(track.seconds, p + 1)), 1000);
    return () => clearInterval(id);
  }, [playing, track]);

  const play = (album: Album, index: number) => {
    haptic("selectionClick");
    setNow({ album, index });
    setPos(0);
    setPlaying(true);
  };
  const toggle = () => {
    haptic("lightImpact");
    setPlaying((p) => !p);
  };

  return (
    <ScreenRoot>
      <div className="bg-white">
        <StatusBar />
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto bg-white px-5 pb-32">
        <h1 className="pb-4 pt-3 text-[28px] font-extrabold tracking-tight">듣기</h1>
        <XRay label="SharedElementHero" className="grid grid-cols-2 gap-x-3.5 gap-y-[18px]">
          {ALBUMS.map((a) => (
            <div key={a.id}>
              <motion.button
                type="button"
                layoutId={`album-${a.id}`}
                aria-label={`${a.title}, ${a.artist}`}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  haptic("lightImpact");
                  setOpen(a);
                }}
                transition={spring}
                className="grid aspect-square w-full place-items-center text-[64px]"
                style={{ background: grad(a), borderRadius: 16, visibility: open?.id === a.id ? "hidden" : "visible" }}
              >
                <span aria-hidden>{a.emoji}</span>
              </motion.button>
              <div className="mt-2 truncate text-[15px] font-bold">{a.title}</div>
              <div className="text-[13px] text-black/45">{a.artist}</div>
            </div>
          ))}
        </XRay>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div key="album" className="absolute inset-0 z-20 flex flex-col bg-white" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="no-scrollbar flex-1 overflow-y-auto pb-32">
              <div className="relative">
                <motion.div
                  layoutId={`album-${open.id}`}
                  transition={spring}
                  className="grid aspect-[1.1] w-full place-items-center text-[120px]"
                  style={{ background: grad(open), borderRadius: 0 }}
                >
                  <span aria-hidden>{open.emoji}</span>
                </motion.div>
                <button type="button" aria-label="뒤로" onClick={() => setOpen(null)} className="absolute left-2 top-12 grid size-11 place-items-center text-[28px] text-white">
                  ‹
                </button>
              </div>
              <div className="px-5 pb-2 pt-[18px]">
                <div className="text-[26px] font-extrabold">{open.title}</div>
                <div className="text-[15px] text-black/45">{open.artist}</div>
              </div>
              {open.tracks.map((t, i) => {
                const cur = now?.album.id === open.id && now.index === i;
                return (
                  <button
                    key={t.title}
                    type="button"
                    aria-current={cur || undefined}
                    onClick={() => play(open, i)}
                    className="flex w-full items-center px-5 py-3.5 text-left active:bg-black/[.03]"
                  >
                    <span className="w-7 text-[15px] text-black/45">{cur ? <span style={{ color: "var(--brand)" }}>♪</span> : i + 1}</span>
                    <span className={`flex-1 text-[16px] ${cur ? "font-bold" : "font-medium"}`} style={{ color: cur ? "var(--brand)" : undefined }}>
                      {t.title}
                    </span>
                    <span className="text-[14px] text-black/45">{mmss(t.seconds)}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {now && track && (
          <motion.div
            key="mini"
            className="absolute inset-x-3 bottom-10 z-30 overflow-hidden rounded-2xl bg-white shadow-[0_6px_24px_rgba(0,0,0,.14)]"
            initial={{ y: 120 }}
            animate={{ y: 0 }}
            exit={{ y: 120 }}
            transition={fluid}
          >
            <div className="flex h-16 items-center">
              <XRay label="ContainerTransform" className="min-w-0 flex-1">
                <ContainerTransform
                  label={`${track.title}, ${now.album.artist}. 전체 플레이어 열기`}
                  radius={16}
                  closed={
                    <div className="flex h-16 items-center gap-3 pl-2">
                      <div className="grid size-12 shrink-0 place-items-center rounded-[10px] text-[24px]" style={{ background: grad(now.album) }}>
                        {now.album.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-bold">{track.title}</div>
                        <div className="text-[13px] text-black/45">{now.album.artist}</div>
                      </div>
                    </div>
                  }
                  open={(close) => (
                    <div className="flex h-full flex-col px-6 pb-12 pt-[52px]">
                      <button type="button" aria-label="플레이어 닫기" onClick={close} className="grid size-11 place-items-center text-[26px]">
                        ⌄
                      </button>
                      <div className="mt-3 grid aspect-square w-full place-items-center rounded-[24px] text-[120px]" style={{ background: grad(now.album) }}>
                        {now.album.emoji}
                      </div>
                      <div className="mt-7 text-[24px] font-extrabold">{track.title}</div>
                      <div className="text-[15px] text-black/45">
                        {now.album.artist} · {now.album.title}
                      </div>
                      <div className="mt-4">
                        <XRay label="HapticSlider">
                          <HapticSlider
                            value={Math.round(pos / 10) * 10}
                            min={0}
                            max={Math.floor(track.seconds / 10) * 10}
                            step={10}
                            format={mmss}
                            onChange={setPos}
                            label="재생 위치"
                          />
                        </XRay>
                        <div className="mt-1 flex justify-between text-[13px] text-black/45 tabular-nums">
                          <span>{mmss(pos)}</span>
                          <span>-{mmss(track.seconds - pos)}</span>
                        </div>
                      </div>
                      <div className="flex flex-1 items-center justify-center">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          aria-label={playing ? "일시정지" : "재생"}
                          onClick={toggle}
                          className="grid size-[76px] place-items-center rounded-full text-[30px] text-white"
                          style={{ background: "var(--brand)" }}
                        >
                          {playing ? "❚❚" : "▶"}
                        </motion.button>
                      </div>
                    </div>
                  )}
                />
              </XRay>
              <button type="button" aria-label={playing ? "일시정지" : "재생"} onClick={toggle} className="grid size-12 shrink-0 place-items-center text-[22px]">
                {playing ? "❚❚" : "▶"}
              </button>
            </div>
            <div className="h-0.5 bg-black/[.07]">
              <div className="h-full" style={{ width: `${(pos / track.seconds) * 100}%`, background: "var(--brand)" }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <HomeIndicator />
    </ScreenRoot>
  );
}

/* ───────────── AI Assistant Workspace Kit ───────────── */

type Turn = { id: number; prompt: string; answer?: string };
const STARTERS = ["회의록 요약해 줘", "메일 다듬어 줘", "주말 아이디어 3개"];
const FOLLOW_UPS = ["더 짧게", "표로 정리", "다른 톤으로"];

function answerFor(prompt: string) {
  if (prompt.includes("짧게")) return "다음 주 화요일 2시 괜찮으세요?";
  if (prompt.includes("요약")) return "핵심은 세 가지예요.\n1. 출시일은 다음 달 둘째 주로 확정\n2. 디자인 리뷰는 목요일에 한 번 더\n3. QA 인원 두 명 추가 요청";
  if (prompt.includes("메일")) return "안녕하세요, 지난 회의 때 말씀드린 일정 건으로 연락드려요. 다음 주 화요일 오후 2시는 어떠신가요?";
  if (prompt.includes("아이디어")) return "이런 건 어때요?\n• 동네 산책 스탬프 투어\n• 퇴근길 10분 사진 챌린지\n• 주말 아침 함께 요리하기";
  return `"${prompt}"에 대해 단계별로 정리해 볼게요. 먼저 목표를 한 문장으로 적고, 필요한 자료를 모은 뒤, 30분 단위로 나눠 진행해 보세요.`;
}

function Chip({ label, onTap, bolt }: { label: string; onTap: () => void; bolt?: boolean }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={() => {
        haptic("selectionClick");
        onTap();
      }}
      className="rounded-full border border-black/[.09] bg-white px-3.5 py-2 text-[14px] font-semibold"
    >
      {bolt && (
        <span aria-hidden className="mr-1" style={{ color: "var(--brand)" }}>
          ⚡
        </span>
      )}
      {label}
    </motion.button>
  );
}

export function AiKit() {
  const timeScale = useTimeScale();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [toast, setToast] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const seq = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const toBottom = () => requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }));
  const run = (id: number, prompt: string) => {
    timers.current.push(
      setTimeout(() => {
        setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, answer: answerFor(prompt) } : t)));
        toBottom();
      }, 1400 * timeScale),
    );
  };
  const ask = (prompt: string) => {
    const text = prompt.trim();
    if (!text) return;
    const id = ++seq.current;
    setTurns((ts) => [...ts, { id, prompt: text }]);
    toBottom();
    run(id, text);
  };
  const retry = (t: Turn) => {
    haptic("lightImpact");
    setTurns((ts) => ts.map((x) => (x.id === t.id ? { ...x, answer: undefined } : x)));
    run(t.id, t.prompt);
  };
  const say = (s: string) => {
    setToast(s);
    timers.current.push(setTimeout(() => setToast(""), 1800));
  };

  return (
    <ScreenRoot>
      <div style={{ background: "#F7F8FA" }}>
        <StatusBar />
      </div>
      <div ref={list} className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-4 pt-4" style={{ background: "#F7F8FA" }}>
        {turns.length === 0 ? (
          <div className="mt-auto px-2 pb-6">
            <div className="text-[34px]" style={{ color: "var(--brand)" }} aria-hidden>
              ✦
            </div>
            <div className="mt-2 text-[26px] font-extrabold">무엇을 도와드릴까요?</div>
            <XRay label="HapticActionChips" className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <Chip key={s} label={s} bolt onTap={() => ask(s)} />
              ))}
            </XRay>
          </div>
        ) : (
          turns.map((t, i) => {
            const last = i === turns.length - 1;
            return (
              <div key={t.id} className="mb-[18px]">
                <div className="ml-auto w-fit max-w-[280px] rounded-[18px] px-3.5 py-2.5 text-[15px] text-white" style={{ background: "var(--brand)" }}>
                  {t.prompt}
                </div>
                <div className="mt-2.5">
                  <XRay label="SkeletonShimmer">
                    <SkeletonSwitcher
                      loading={!t.answer}
                      skeleton={
                        <div className="rounded-[18px] bg-white p-4">
                          <SkeletonText lines={3} />
                        </div>
                      }
                    >
                      <ContextMenu
                        label={`답변: ${t.answer ?? ""}`}
                        actions={[
                          {
                            label: "복사",
                            icon: <span aria-hidden>⧉</span>,
                            onSelect: () => {
                              navigator.clipboard?.writeText(t.answer ?? "").catch(() => undefined);
                              say("답변을 복사했어요");
                            },
                          },
                          { label: "다시 만들기", icon: <span aria-hidden>↻</span>, onSelect: () => retry(t) },
                        ]}
                      >
                        <div aria-live={last ? "polite" : undefined} className="whitespace-pre-line rounded-[18px] bg-white p-4 text-[15px] leading-relaxed">
                          {t.answer}
                        </div>
                      </ContextMenu>
                      {last && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {FOLLOW_UPS.map((f) => (
                            <Chip key={f} label={f} onTap={() => ask(`${f}: ${t.prompt}`)} />
                          ))}
                        </div>
                      )}
                    </SkeletonSwitcher>
                  </XRay>
                </div>
              </div>
            );
          })
        )}
      </div>
      <div className="shrink-0 px-4 pb-10 pt-2" style={{ background: "#F7F8FA" }}>
        <XRay label="ContainerTransform">
          <ContainerTransform
            label="질문 쓰기"
            radius={28}
            closed={
              <div className="flex h-14 items-center gap-2.5 px-5 text-[16px] text-black/40 shadow-[0_2px_8px_rgba(0,0,0,.06)]">
                <span aria-hidden style={{ color: "var(--brand)" }}>
                  ✦
                </span>
                무엇이든 물어보세요
              </div>
            }
            open={(close) => <Composer onClose={close} onSend={(s) => (close(), ask(s))} />}
          />
        </XRay>
      </div>
      {toast && (
        <div role="status" className="absolute inset-x-0 bottom-28 z-40 mx-auto w-fit rounded-full bg-black/80 px-4 py-2 text-[13px] text-white">
          {toast}
        </div>
      )}
      <HomeIndicator />
    </ScreenRoot>
  );
}

function Composer({ onClose, onSend }: { onClose: () => void; onSend: (s: string) => void }) {
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim()) return;
    haptic("lightImpact");
    onSend(text);
  };
  return (
    <div className="flex h-full flex-col px-3 pb-12 pt-[52px]">
      <div className="flex items-center">
        <button type="button" aria-label="닫기" onClick={onClose} className="grid size-11 place-items-center text-[22px]">
          ✕
        </button>
        <div className="flex-1" />
        <button
          type="button"
          disabled={!text.trim()}
          onClick={send}
          className="rounded-full px-4 py-2 text-[15px] font-bold text-white disabled:opacity-35"
          style={{ background: "var(--brand)" }}
        >
          보내기
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        rows={4}
        placeholder="무엇이든 물어보세요"
        aria-label="질문"
        className="mt-2 resize-none bg-transparent px-3 text-[18px] leading-relaxed outline-none"
      />
      <div className="flex-1" />
      <div className="flex flex-wrap gap-2 px-2">
        {STARTERS.map((s) => (
          <Chip key={s} label={s} bolt onTap={() => setText(s)} />
        ))}
      </div>
    </div>
  );
}
