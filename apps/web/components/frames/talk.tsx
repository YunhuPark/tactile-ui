"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { CardDeck, type DeckHandle } from "@/components/motions/card-deck";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { ContextMenu } from "@/components/motions/context-menu";
import { ExpandableTile } from "@/components/motions/expandable-tile";
import { LiveTracker } from "@/components/motions/live-tracker";
import { ProgressRing } from "@/components/motions/progress-ring";
import { PullRing, usePullRefresh } from "@/components/motions/rubber-band-refresh";
import { SkeletonBox } from "@/components/motions/skeleton-shimmer";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { StreamingText } from "@/components/motions/streaming-text";
import { grad } from "@/components/frames/kit";

/* ───────────── 공통: 대화 말풍선 ───────────── */

type Msg = { id: number; me: boolean; text: ReactNode; reply?: string; react?: string; plain?: string };

function Header({ name, sub, color = "#94A3B8" }: { name: string; sub: string; color?: string }) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-black/5 bg-white px-4 py-2.5">
      <span className="size-9 rounded-full" style={{ background: color }} />
      <div className="min-w-0">
        <div className="text-[16px] font-bold">{name}</div>
        <div className="text-[12px] text-black/45">{sub}</div>
      </div>
    </div>
  );
}

function Typing() {
  return (
    <div className="flex w-fit gap-1 rounded-[18px] bg-[#F2F4F6] px-3.5 py-3">
      {[0, 1, 2].map((j) => (
        <motion.span key={j} className="size-1.5 rounded-full bg-black/40" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: j * 0.15 }} />
      ))}
    </div>
  );
}

const REACTS = ["❤️", "😂", "😮", "😢", "👍", "🙏"];

/** 오른쪽으로 밀면 답장, 꾹 누르면 반응 고르기 */
function Bubble({ m, color, onReply, onReact }: { m: Msg; color: string; onReply: () => void; onReact: (e: string) => void }) {
  const spring = useSpring();
  const x = useMotionValue(0);
  const icon = useTransform(x, [0, 60], [0, 1]);
  const [menu, setMenu] = useState(false);
  const d = useRef<{ x: number; y: number; armed: boolean; t: ReturnType<typeof setTimeout> | null; drag: boolean } | null>(null);
  const end = () => {
    const s = d.current;
    d.current = null;
    if (s?.t) clearTimeout(s.t);
    if (s?.drag && x.get() >= 60) onReply();
    animate(x, 0, spring);
  };
  return (
    <div className={`relative flex ${m.me ? "justify-end" : "justify-start"}`}>
      <motion.span className="absolute left-1 top-1/2 -translate-y-1/2 text-[18px] text-black/40" style={{ opacity: icon, scale: icon }}>
        ↩
      </motion.span>
      <motion.div
        className="relative max-w-[76%] touch-pan-y select-none"
        style={{ x }}
        onPointerDown={(e) => {
          const t = setTimeout(() => {
            haptic("mediumImpact");
            setMenu(true);
            if (d.current) d.current.t = null;
          }, 450);
          d.current = { x: e.clientX, y: e.clientY, armed: false, t, drag: false };
        }}
        onPointerMove={(e) => {
          const s = d.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (!s.drag && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
            s.drag = true;
            if (s.t) clearTimeout(s.t);
            s.t = null;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }
          if (!s.drag) return;
          const v = Math.max(0, Math.min(90, dx * 0.7));
          if (v >= 60 && !s.armed) {
            s.armed = true;
            haptic("selectionClick");
          }
          if (v < 60) s.armed = false;
          x.set(v);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onContextMenu={(e) => e.preventDefault()}
        role="group"
        aria-label={`${m.me ? "내 말" : "받은 말"}: ${m.plain || (typeof m.text === "string" ? m.text : "")}. 오른쪽으로 밀면 답장, 꾹 누르면 반응`}
      >
        {m.reply && <div className={`mb-0.5 truncate rounded-[12px] bg-black/5 px-3 py-1 text-[12px] text-black/50 ${m.me ? "ml-6" : "mr-6"}`}>↩ {m.reply}</div>}
        <div className={`rounded-[18px] px-3.5 py-2 text-[15px] leading-snug ${m.me ? "text-white" : "bg-[#F2F4F6] text-[#191F28]"}`} style={m.me ? { background: color } : undefined}>
          {m.text}
        </div>
        <AnimatePresence>
          {m.react && (
            <motion.span
              key={m.react}
              className={`absolute -bottom-3 rounded-full bg-white px-1.5 text-[14px] shadow ${m.me ? "left-0" : "right-0"}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 600, damping: 14 }}
            >
              {m.react}
            </motion.span>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {menu && (
            <motion.div
              className={`absolute -top-12 z-20 flex gap-1 rounded-full bg-white p-1.5 shadow-[0_6px_24px_rgba(0,0,0,.18)] ${m.me ? "right-0" : "left-0"}`}
              initial={{ scale: 0.5, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 26 }}
            >
              {REACTS.map((r, j) => (
                <motion.button
                  key={r}
                  type="button"
                  aria-label={`${r} 반응`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1, transition: { delay: j * 0.03 } }}
                  whileTap={{ scale: 1.5 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    haptic("lightImpact");
                    onReact(r);
                    setMenu(false);
                  }}
                  className="grid size-9 place-items-center text-[22px]"
                >
                  {r}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {menu && <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />}
    </div>
  );
}

function useChat(start: Msg[], answers: string[]) {
  const [msgs, setMsgs] = useState(start);
  const [typing, setTyping] = useState(false);
  const n = useRef(100);
  const k = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const send = (text: string, reply?: string) => {
    haptic("lightImpact");
    setMsgs((l) => [...l, { id: n.current++, me: true, text, plain: text, reply }]);
    timers.current.push(
      setTimeout(() => setTyping(true), 500),
      setTimeout(() => {
        setTyping(false);
        const a = answers[k.current++ % answers.length];
        haptic("selectionClick");
        setMsgs((l) => [...l, { id: n.current++, me: false, text: a, plain: a }]);
      }, 1700),
    );
  };
  const react = (id: number, e: string) => setMsgs((l) => l.map((m) => (m.id === id ? { ...m, react: m.react === e ? undefined : e } : m)));
  const push = (m: Omit<Msg, "id">) => setMsgs((l) => [...l, { ...m, id: n.current++ }]);
  return { msgs, typing, send, react, push, setMsgs };
}

function Composer({ onSend, reply, clearReply, color, placeholder = "메시지 보내기" }: { onSend: (t: string) => void; reply?: string; clearReply?: () => void; color: string; placeholder?: string }) {
  const [text, setText] = useState("");
  return (
    <div className="shrink-0 border-t border-black/5 bg-white px-3 pb-2 pt-2">
      <AnimatePresence>
        {reply && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-2 flex items-center gap-2 rounded-[10px] bg-[#F2F4F6] px-3 py-1.5 text-[13px]">
              <span className="font-bold" style={{ color }}>
                답장
              </span>
              <span className="min-w-0 flex-1 truncate text-black/55">{reply}</span>
              <button type="button" aria-label="답장 취소" onClick={clearReply} className="text-black/40">
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          onSend(text.trim());
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="h-10 min-w-0 flex-1 rounded-full bg-[#F2F4F6] px-4 text-[15px] outline-none" />
        <motion.button type="submit" whileTap={{ scale: 0.85 }} aria-label="보내기" className="grid size-10 place-items-center rounded-full text-white" style={{ background: text.trim() ? color : "#D1D6DB" }}>
          ↑
        </motion.button>
      </form>
    </div>
  );
}

/* ───────────── 채팅 ───────────── */

const CHAT_START: Msg[] = [
  { id: 1, me: false, text: "이번 주말에 시간 돼?", plain: "이번 주말에 시간 돼?" },
  { id: 2, me: true, text: "토요일 오후는 괜찮아!", plain: "토요일 오후는 괜찮아!" },
  { id: 3, me: false, text: "그럼 2시에 공원 앞에서 보자", plain: "그럼 2시에 공원 앞에서 보자" },
  { id: 4, me: false, text: "돗자리는 내가 챙길게 🧺", plain: "돗자리는 내가 챙길게" },
  { id: 5, me: true, text: "좋아 나는 간식 챙겨 갈게", plain: "좋아 나는 간식 챙겨 갈게" },
];

export function ChatRoom() {
  const c = useChat(CHAT_START, ["오 좋아!", "ㅋㅋㅋ 그러자", "그럼 그때 봐 👋"]);
  const [reply, setReply] = useState<string | undefined>();
  const box = useRef<HTMLDivElement>(null);
  const [older, setOlder] = useState(false);
  const { pull, refreshing } = usePullRefresh(box, async () => {
    await new Promise((r) => setTimeout(r, 700));
    setOlder(true);
  });
  const color = "#3182F6";
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [c.msgs.length, c.typing]);
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <Header name="민지" sub="방금 전 활동" color="#FDA4AF" />
      <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto px-4 py-3 [scrollbar-width:none]">
        <XRay label="RubberBandRefresh">
          <div className="flex justify-center">
            <PullRing pull={pull} refreshing={refreshing} />
          </div>
        </XRay>
        <motion.div className="space-y-4" style={{ y: pull }}>
          {older && <div className="text-center text-[12px] text-black/35">어제</div>}
          {older && <Bubble m={{ id: 0, me: false, text: "어제 보낸 사진 봤어?", plain: "" }} color={color} onReply={() => setReply("어제 보낸 사진 봤어?")} onReact={() => {}} />}
          <div className="text-center text-[12px] text-black/35">오늘</div>
          <XRay label="SwipeToReply">
            <div className="space-y-4">
              {c.msgs.map((m) => (
                <Bubble key={m.id} m={m} color={color} onReply={() => setReply(m.plain)} onReact={(e) => c.react(m.id, e)} />
              ))}
            </div>
          </XRay>
          {c.typing && <Typing />}
          <p className="pt-2 text-center text-[12px] text-black/30">말풍선을 오른쪽으로 밀면 답장 · 꾹 누르면 반응</p>
        </motion.div>
      </div>
      <Composer
        color={color}
        reply={reply}
        clearReply={() => setReply(undefined)}
        onSend={(t) => {
          c.send(t, reply);
          setReply(undefined);
        }}
      />
    </div>
  );
}

/* ───────────── AI 비서: 생각하는 동안 빛 흐르는 줄 → 한 글자씩 답 ───────────── */

const AI_ANSWERS: Record<string, string[]> = {
  "주말 나들이 코스 짜 줘": [
    "토요일 하루 코스예요.\n1. 오전 10시 강변 자전거 길 (1시간)\n2. 점심은 시장 국숫집\n3. 오후엔 작은 미술관과 카페\n해 질 녘 다리 위 노을로 마무리하면 좋아요.",
    "느긋한 코스로 다시 짰어요.\n1. 늦은 아침 브런치\n2. 식물원 온실 산책\n3. 책방에서 한 시간\n걷는 거리가 짧아서 편해요.",
  ],
  "이메일 공손하게 고쳐 줘": ["이렇게 바꿔 보면 어떨까요?\n\"안녕하세요. 요청하신 자료를 첨부해 드립니다. 확인해 주시면 감사하겠습니다.\"", "조금 더 부드럽게:\n\"바쁘신 중에 죄송합니다. 말씀하신 자료를 보내 드려요. 편하실 때 봐 주세요.\""],
  "냉장고 재료로 저녁 메뉴": ["달걀, 대파, 밥이 있다면 대파 달걀볶음밥 어때요? 10분이면 돼요.", "두부와 김치가 있다면 김치 두부 조림도 좋아요. 밥 한 공기 뚝딱이에요."],
};

export function AiChat() {
  const [items, setItems] = useState<{ id: number; q: string; v: number; thinking: boolean }[]>([]);
  const n = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [items]);
  const think = (id: number) => timers.current.push(setTimeout(() => setItems((l) => l.map((x) => (x.id === id ? { ...x, thinking: false } : x))), 1100));
  const ask = (q: string) => {
    haptic("lightImpact");
    const id = n.current++;
    setItems((l) => [...l, { id, q, v: 0, thinking: true }]);
    think(id);
  };
  const again = (id: number) => {
    haptic("selectionClick");
    setItems((l) => l.map((x) => (x.id === id ? { ...x, v: x.v + 1, thinking: true } : x)));
    think(id);
  };
  const color = "#7C3AED";
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div ref={box} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 [scrollbar-width:none]">
        {!items.length && (
          <div className="pt-10 text-center">
            <motion.div className="mx-auto size-14 rounded-full" style={{ background: grad("#A78BFA", "#7C3AED") }} animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 2.4 }} />
            <div className="mt-4 text-[20px] font-extrabold">무엇을 도와드릴까요?</div>
          </div>
        )}
        {items.map((it) => {
          const list = AI_ANSWERS[it.q] ?? [`"${it.q}"에 대해 정리해 볼게요. 핵심은 세 가지예요: 지금 할 일, 나중에 할 일, 하지 않아도 될 일.`];
          const a = list[it.v % list.length];
          return (
            <div key={it.id} className="space-y-3">
              <div className="ml-auto w-fit max-w-[80%] rounded-[18px] px-3.5 py-2 text-[15px] text-white" style={{ background: color }}>
                {it.q}
              </div>
              {it.thinking ? (
                <XRay label="SkeletonShimmer">
                  <div className="space-y-2 pr-10">
                    <SkeletonBox className="h-3.5 w-full" />
                    <SkeletonBox className="h-3.5 w-5/6" />
                    <SkeletonBox className="h-3.5 w-2/3" />
                  </div>
                </XRay>
              ) : (
                <XRay label="ContextMenu">
                  <ContextMenu
                    label="답 메뉴"
                    actions={[
                      { label: "다시 쓰기", icon: "↻", onSelect: () => again(it.id) },
                      { label: "복사", icon: "⧉", onSelect: () => haptic("lightImpact") },
                    ]}
                  >
                    <div className="rounded-[18px] bg-[#F5F3FF] px-3.5 py-3 text-[15px] leading-relaxed">
                      <XRay label="StreamingText">
                        <StreamingText key={`${it.id}-${it.v}`} text={a} className="whitespace-pre-line" />
                      </XRay>
                    </div>
                  </ContextMenu>
                </XRay>
              )}
            </div>
          );
        })}
        {items.length > 0 && <p className="text-center text-[12px] text-black/30">답을 꾹 누르면 다시 쓰기</p>}
      </div>
      <div className="-mx-0 flex shrink-0 gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none]">
        {Object.keys(AI_ANSWERS).map((q) => (
          <motion.button key={q} type="button" whileTap={{ scale: 0.95 }} onClick={() => ask(q)} className="shrink-0 rounded-full border border-black/10 px-3 py-1.5 text-[13px] font-semibold">
            {q}
          </motion.button>
        ))}
      </div>
      <Composer color={color} onSend={ask} placeholder="무엇이든 물어보세요" />
    </div>
  );
}

/* ───────────── 중고거래: 물건 카드를 위에 둔 대화, 밀어서 보내기 ───────────── */

export function MarketChat() {
  const c = useChat(
    [
      { id: 1, me: true, text: "안녕하세요! 자전거 아직 있나요?", plain: "" },
      { id: 2, me: false, text: "네 있어요 😊 오늘 저녁 가능해요", plain: "" },
      { id: 3, me: false, text: "역 2번 출구 앞에서 7시 어때요?", plain: "" },
      { id: 4, me: true, text: "좋아요! 그때 뵐게요", plain: "" },
    ],
    ["네 확인했어요!", "감사합니다 🙏"],
  );
  const [paid, setPaid] = useState(false);
  const color = "#FF6F0F";
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <Header name="자전거 판매자" sub="매너 온도 38.2℃" color="#FDBA74" />
      <XRay label="PinnedItem">
        <div className="flex shrink-0 items-center gap-3 border-b border-black/5 px-4 py-2.5">
          <span className="size-12 rounded-[8px]" style={{ background: grad("#94A3B8", "#334155") }} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <motion.span key={String(paid)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${paid ? "bg-[#191F28] text-white" : "bg-[#E7F5EC] text-[#2F9E44]"}`}>
                {paid ? "거래 완료" : "예약 중"}
              </motion.span>
              <span className="truncate text-[14px] font-semibold">출퇴근용 접이식 자전거</span>
            </div>
            <div className="text-[14px] font-extrabold">30,000원</div>
          </div>
        </div>
      </XRay>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3 [scrollbar-width:none]">
        {c.msgs.map((m) => (
          <Bubble key={m.id} m={m} color={color} onReply={() => {}} onReact={(e) => c.react(m.id, e)} />
        ))}
        {c.typing && <Typing />}
      </div>
      <div className="shrink-0 px-4 pb-2">
        <XRay label="SlideToAct">
          {paid ? (
            <div className="grid h-14 place-items-center rounded-full bg-[#F2F4F6] text-[15px] font-bold text-black/50">30,000원을 보냈어요</div>
          ) : (
            <SlideToAct
              label="밀어서 30,000원 보내기"
              doneLabel="보냈어요"
              onComplete={() => {
                setPaid(true);
                c.push({ me: true, text: <span className="font-bold">💸 30,000원 보냈어요</span>, plain: "30,000원 보냈어요" });
              }}
            />
          )}
        </XRay>
      </div>
      <Composer color={color} onSend={(t) => c.send(t)} />
    </div>
  );
}

/* ───────────── 모임: 관심사 카드 → 가입 → 그 자리에서 대화방 ───────────── */

const CLUBS = [
  { name: "토요일 아침 달리기", tag: "운동", n: 38, c: ["#22C55E", "#14532D"] },
  { name: "한 달 한 권 책 모임", tag: "독서", n: 21, c: ["#F59E0B", "#78350F"] },
  { name: "동네 보드게임", tag: "게임", n: 54, c: ["#6366F1", "#1E1B4B"] },
  { name: "필름 사진 산책", tag: "사진", n: 17, c: ["#EC4899", "#500724"] },
];

export function ClubFinder() {
  const [joining, setJoining] = useState<number | null>(null);
  const [room, setRoom] = useState<number | null>(null);
  const [tag, setTag] = useState("전체");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const list = CLUBS.filter((c) => tag === "전체" || c.tag === tag);
  const join = (j: number) => {
    haptic("lightImpact");
    setJoining(j);
    timer.current = setTimeout(() => {
      haptic("mediumImpact");
      setRoom(j);
      setJoining(null);
    }, 900);
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="px-4 pt-2">
        <div className="text-[22px] font-extrabold">관심 있는 모임</div>
        <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          {["전체", "운동", "독서", "게임", "사진"].map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === tag}
              onClick={() => {
                haptic("selectionClick");
                setTag(t);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold ${t === tag ? "bg-[#191F28] text-white" : "bg-[#F2F4F6] text-black/60"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <XRay label="SnapCarousel" className="mt-4 block">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-[calc(50%-140px)] pb-2 [scrollbar-width:none]">
          {list.map((c) => {
            const j = CLUBS.indexOf(c);
            return (
              <motion.div key={c.name} layoutId={`club-${j}`} className="relative h-[380px] w-[280px] shrink-0 snap-center overflow-hidden rounded-[24px] text-white" style={{ background: grad(c.c[0], c.c[1], 165) }}>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <span className="rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-bold">{c.tag}</span>
                  <div className="mt-2 text-[24px] font-extrabold leading-tight">{c.name}</div>
                  <div className="mt-1 text-[13px] opacity-80">멤버 {c.n}명 · 이번 주 모임 있음</div>
                  <XRay label="MorphingButton">
                    <motion.button
                      type="button"
                      layout
                      onClick={() => join(j)}
                      disabled={joining !== null}
                      className="mt-4 flex h-12 items-center justify-center rounded-full bg-white font-bold text-[#191F28]"
                      style={{ width: joining === j ? 48 : "100%" }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    >
                      {joining === j ? <motion.span className="size-5 rounded-full border-2 border-black/20 border-t-black" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }} /> : "가입하기"}
                    </motion.button>
                  </XRay>
                </div>
              </motion.div>
            );
          })}
        </div>
      </XRay>
      <AnimatePresence>
        {room !== null && (
          <motion.div layoutId={`club-${room}`} className="absolute inset-0 z-20 flex flex-col overflow-hidden bg-white" style={{ borderRadius: 0 }}>
            <div className="shrink-0 px-4 pb-4 pt-3 text-white" style={{ background: grad(CLUBS[room].c[0], CLUBS[room].c[1], 165) }}>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => {
                  haptic("selectionClick");
                  setRoom(null);
                }}
                className="text-[20px]"
              >
                ‹
              </button>
              <div className="mt-1 text-[20px] font-extrabold">{CLUBS[room].name}</div>
              <div className="text-[13px] opacity-80">방금 가입했어요 · {CLUBS[room].n + 1}명</div>
            </div>
            <motion.div className="flex-1 space-y-3 px-4 py-4" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.25 } }}>
              {["새로 오신 분 환영해요! 🎉", "이번 주 토요일 7시에 만나요", "처음엔 가볍게 와서 인사만 해도 돼요"].map((t, j) => (
                <motion.div key={t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.35 + j * 0.25 } }} className="w-fit max-w-[80%] rounded-[18px] bg-[#F2F4F6] px-3.5 py-2 text-[15px]">
                  {t}
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────── 데이팅: 카드를 넘기고, 서로 좋아하면 축하 ───────────── */

const PEOPLE = [
  { name: "서연", age: 28, tags: ["등산", "커피", "고양이"], c: ["#FDA4AF", "#BE123C"], bio: "주말마다 낮은 산을 올라요. 내려와서 마시는 커피가 제일 좋아요." },
  { name: "지후", age: 30, tags: ["요리", "여행"], c: ["#93C5FD", "#1D4ED8"], bio: "냉장고 털어서 요리하는 걸 좋아해요. 같이 먹을 사람 구해요.", match: true },
  { name: "하은", age: 27, tags: ["사진", "전시"], c: ["#C4B5FD", "#6D28D9"], bio: "필름 카메라 들고 골목 걷는 게 취미예요." },
  { name: "도윤", age: 31, tags: ["달리기", "음악"], c: ["#86EFAC", "#15803D"], bio: "아침 달리기 하고 하루를 시작해요." },
];

export function DatingDeck() {
  const deck = useRef<DeckHandle>(null);
  const confetti = useRef<ConfettiHandle>(null);
  const [left, setLeft] = useState(PEOPLE);
  const [match, setMatch] = useState<(typeof PEOPLE)[number] | null>(null);
  const top = left[0];
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white px-4 pt-2">
      <div className="text-[22px] font-extrabold">오늘의 소개</div>
      <div className="relative mt-3 flex-1">
        {left.length ? (
          <XRay label="SwipeCardDeck">
            <CardDeck
              key={left.length}
              ref={deck}
              items={left}
              onSwipe={(it, dir) => {
                setLeft((l) => l.filter((x) => x !== it));
                if (dir === "right" && "match" in it && it.match) {
                  setTimeout(() => {
                    haptic("heavyImpact");
                    setMatch(it);
                    confetti.current?.burst();
                  }, 250);
                }
              }}
              render={(p) => (
                <div className="relative h-[430px] overflow-hidden rounded-[24px] text-white" style={{ background: grad(p.c[0], p.c[1], 170) }}>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 pt-16">
                    <div className="text-[26px] font-extrabold">
                      {p.name} <span className="font-semibold opacity-80">{p.age}</span>
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      {p.tags.map((t) => (
                        <span key={t} className="rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-semibold">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            />
          </XRay>
        ) : (
          <div className="grid h-[430px] place-items-center text-center text-black/50">
            <div>
              오늘 소개를 다 봤어요
              <button type="button" onClick={() => setLeft(PEOPLE)} className="mt-2 block w-full font-semibold text-[#E11D48]">
                다시 보기
              </button>
            </div>
          </div>
        )}
      </div>
      {top && (
        <div className="mb-3">
          <XRay label="ExpandableTile">
            <ExpandableTile title={`${top.name} 소개 더 보기`}>
              <p className="text-[14px] leading-relaxed text-black/60">{top.bio}</p>
            </ExpandableTile>
          </XRay>
          <div className="mt-3 flex justify-center gap-6">
            <motion.button type="button" whileTap={{ scale: 0.85 }} aria-label="패스" onClick={() => deck.current?.swipe("left")} className="grid size-14 place-items-center rounded-full bg-white text-[22px] shadow-[0_4px_16px_rgba(0,0,0,.12)]">
              ✕
            </motion.button>
            <motion.button type="button" whileTap={{ scale: 0.85 }} aria-label="좋아요" onClick={() => deck.current?.swipe("right")} className="grid size-14 place-items-center rounded-full bg-[#E11D48] text-[22px] text-white shadow-[0_4px_16px_rgba(225,29,72,.35)]">
              ♥
            </motion.button>
          </div>
        </div>
      )}
      <AnimatePresence>
        {match && (
          <motion.div className="absolute inset-0 z-30 grid place-items-center bg-[#E11D48]/95 px-8 text-center text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div>
              <div className="flex justify-center">
                <motion.span className="size-24 rounded-full border-4 border-white" style={{ background: grad("#FDE68A", "#F59E0B") }} initial={{ x: -120, rotate: -20 }} animate={{ x: 12, rotate: -8 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} />
                <motion.span className="size-24 rounded-full border-4 border-white" style={{ background: grad(match.c[0], match.c[1]) }} initial={{ x: 120, rotate: 20 }} animate={{ x: -12, rotate: 8 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} />
              </div>
              <motion.div className="mt-6 text-[30px] font-extrabold" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 12, delay: 0.15 }}>
                서로 좋아해요!
              </motion.div>
              <div className="mt-2 text-[15px] opacity-85">{match.name}님도 회원님을 좋아해요</div>
              <button type="button" onClick={() => setMatch(null)} className="mt-8 h-13 w-full rounded-full bg-white py-3.5 text-[16px] font-bold text-[#E11D48]">
                메시지 보내기
              </button>
              <button type="button" onClick={() => setMatch(null)} className="mt-3 text-[14px] font-semibold opacity-80">
                계속 둘러보기
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 z-40">
        <Confetti ref={confetti} />
      </div>
    </div>
  );
}

/* ───────────── 설문·투표: 한 화면 한 질문 → 결과 막대 ───────────── */

const QS = [
  { q: "점심 메뉴는?", a: ["국밥", "샐러드", "김밥", "짜장면"], r: [38, 17, 21, 24] },
  { q: "회식은 언제가 좋아요?", a: ["금요일 저녁", "수요일 점심", "안 해도 돼요"], r: [31, 22, 47] },
  { q: "사무실 온도는?", a: ["더 시원하게", "지금 딱 좋아요", "더 따뜻하게"], r: [29, 44, 27] },
];

export function SurveyFlow() {
  const reduce = useReducedMotion();
  const [k, setK] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const done = k >= QS.length;
  const pick = (j: number) => {
    haptic("selectionClick");
    setPicks((p) => [...p, j]);
    setTimeout(() => setK((x) => x + 1), reduce ? 0 : 220);
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white px-5 pt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-[#F2F4F6]">
        <motion.div className="h-full rounded-full bg-[#3182F6]" animate={{ width: `${(Math.min(k, QS.length) / QS.length) * 100}%` }} />
      </div>
      <div className="mt-2 text-[13px] font-semibold text-black/40">{done ? "결과" : `${k + 1} / ${QS.length}`}</div>
      <XRay label="StepWizard" className="relative mt-4 block flex-1">
        <AnimatePresence mode="popLayout" initial={false}>
          {!done ? (
            <motion.div key={k} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -60, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 34 }}>
              <div className="text-[26px] font-extrabold">{QS[k].q}</div>
              <div className="mt-6 space-y-2.5">
                {QS[k].a.map((a, j) => (
                  <motion.button key={a} type="button" whileTap={{ scale: 0.97 }} onClick={() => pick(j)} className="flex h-14 w-full items-center rounded-[16px] border border-black/10 px-5 text-left text-[17px] font-semibold active:border-[#3182F6]">
                    {a}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="r" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-center gap-4">
                <XRay label="ProgressRing">
                  <ProgressRing progress={0.68} size={72} label="참여율 68%">
                    <span className="text-[16px] font-extrabold">68%</span>
                  </ProgressRing>
                </XRay>
                <div>
                  <div className="text-[18px] font-extrabold">팀 34명 중 23명 참여</div>
                  <button
                    type="button"
                    onClick={() => {
                      setK(0);
                      setPicks([]);
                    }}
                    className="text-[14px] font-semibold text-[#3182F6]"
                  >
                    다시 하기
                  </button>
                </div>
              </div>
              {QS.map((q, qi) => (
                <div key={q.q}>
                  <div className="mb-2 text-[15px] font-bold">{q.q}</div>
                  <div className="space-y-1.5">
                    {q.a.map((a, j) => {
                      const mine = picks[qi] === j;
                      return (
                        <div key={a} className="relative h-9 overflow-hidden rounded-[10px] bg-[#F2F4F6]">
                          <motion.div className="absolute inset-y-0 left-0" style={{ background: mine ? "#A9CDFF" : "#D1D6DB" }} initial={{ width: 0 }} animate={{ width: `${q.r[j]}%` }} transition={{ type: "spring", stiffness: 120, damping: 20, delay: qi * 0.15 + j * 0.05 }} />
                          <div className={`relative flex h-full items-center justify-between px-3 text-[14px] ${mine ? "font-extrabold" : "font-semibold"}`}>
                            <span>
                              {a}
                              {mine ? " · 내 선택" : ""}
                            </span>
                            <span className="font-semibold text-black/60">{q.r[j]}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </XRay>
    </div>
  );
}

/* ───────────── 취업: 공고 카드 넘기기 → 한 번에 지원 → 진행 단계 ───────────── */

const JOBS = [
  { co: "동네 빵집 연구소", role: "모바일 앱 디자이너", pay: "연 4,200만", where: "판교 · 경력 2년+", c: "#F59E0B" },
  { co: "초록 물류", role: "프런트엔드 개발자", pay: "연 5,000만", where: "성수 · 경력 3년+", c: "#10B981" },
  { co: "하늘 여행사", role: "서비스 기획자", pay: "연 4,600만", where: "을지로 · 신입 가능", c: "#3B82F6" },
];

export function JobsDeck() {
  const [left, setLeft] = useState(JOBS);
  const [applied, setApplied] = useState<(typeof JOBS)[number] | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [step, setStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const top = left[0];
  const apply = () => {
    if (!top) return;
    haptic("lightImpact");
    setState("busy");
    timers.current.push(
      setTimeout(() => {
        haptic("mediumImpact");
        setState("done");
        setApplied(top);
        setStep(1);
      }, 900),
      setTimeout(() => setStep(2), 2600),
      setTimeout(() => {
        setState("idle");
        setLeft((l) => l.slice(1));
      }, 1800),
    );
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#F7F8FA] px-4 pt-2 [scrollbar-width:none]">
      <div className="text-[22px] font-extrabold">나에게 맞는 공고</div>
      <div className="relative mt-3 h-[260px] shrink-0">
        {left.length ? (
          <XRay label="SwipeCardDeck">
            <CardDeck
              key={left.length}
              items={left}
              likeLabel="저장"
              passLabel="넘기기"
              onSwipe={(it) => setLeft((l) => l.filter((x) => x !== it))}
              render={(j) => (
                <div className="h-[250px] rounded-[22px] bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,.07)]">
                  <span className="grid size-11 place-items-center rounded-[12px] text-[18px] font-extrabold text-white" style={{ background: j.c }}>
                    {j.co[0]}
                  </span>
                  <div className="mt-3 text-[13px] text-black/50">{j.co}</div>
                  <div className="text-[21px] font-extrabold">{j.role}</div>
                  <div className="mt-2 text-[14px] text-black/60">
                    {j.where} · {j.pay}
                  </div>
                </div>
              )}
            />
          </XRay>
        ) : (
          <div className="grid h-[250px] place-items-center rounded-[22px] bg-white text-black/45">새 공고가 오면 알려 드릴게요</div>
        )}
      </div>
      {top && (
        <XRay label="MorphingButton" className="block">
          <motion.button
            type="button"
            layout
            onClick={apply}
            disabled={state !== "idle"}
            className={`mx-auto flex h-14 items-center justify-center rounded-full text-[16px] font-bold text-white ${state === "done" ? "bg-[#20C997]" : "bg-[#191F28]"}`}
            style={{ width: state === "busy" ? 56 : "100%" }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            {state === "busy" ? <motion.span className="size-5 rounded-full border-2 border-white/30 border-t-white" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }} /> : state === "done" ? "✓ 지원 완료" : "이력서로 바로 지원"}
          </motion.button>
        </XRay>
      )}
      {applied && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-4 mt-5 rounded-[20px] bg-white p-4">
          <div className="mb-3 text-[15px] font-bold">
            {applied.co} · {applied.role}
          </div>
          <XRay label="LiveTracker">
            <LiveTracker steps={["지원", "서류 확인", "면접", "결과"]} current={step} color="#20C997" />
          </XRay>
        </motion.div>
      )}
    </div>
  );
}

/* ───────────── 학교·학원: 알림장을 눌러 확인 도장 ───────────── */

const NOTES = [
  { t: "내일 현장 체험 학습", d: "도시락과 물을 챙겨 주세요. 8시 40분까지 등교해요.", who: "3학년 2반 담임" },
  { t: "수학 학원 보강 안내", d: "목요일 수업이 토요일 오전 10시로 바뀌었어요.", who: "수학 학원" },
  { t: "급식 알레르기 조사", d: "금요일까지 알레르기 정보를 보내 주세요.", who: "보건실" },
];

export function SchoolNotes() {
  const [ok, setOk] = useState<number[]>([]);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#F7F8FA] px-4 pb-6 pt-2 [scrollbar-width:none]">
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-full" style={{ background: grad("#FDE68A", "#F59E0B") }} />
        <div>
          <div className="text-[18px] font-extrabold">하늘이의 알림장</div>
          <div className="text-[13px] text-black/50">
            새 알림 {NOTES.length - ok.length}개
          </div>
        </div>
      </div>
      <XRay label="TapToConfirm" className="mt-4 block">
        <div className="space-y-3">
          {NOTES.map((n, j) => {
            const done = ok.includes(j);
            return (
              <div key={n.t} className="relative overflow-hidden rounded-[18px] bg-white p-4">
                <div className="text-[12px] font-semibold text-black/45">{n.who}</div>
                <div className="mt-0.5 text-[17px] font-bold">{n.t}</div>
                <div className="mt-1 text-[14px] leading-relaxed text-black/60">{n.d}</div>
                {!done ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      haptic("mediumImpact");
                      setOk((l) => [...l, j]);
                    }}
                    className="mt-3 h-10 rounded-[10px] bg-[#FFF4E5] px-4 text-[14px] font-bold text-[#E8590C]"
                  >
                    확인했어요
                  </motion.button>
                ) : (
                  <motion.div
                    className="absolute right-4 top-4 grid size-16 place-items-center rounded-full border-[3px] border-[#E03131] text-[15px] font-extrabold text-[#E03131]"
                    initial={{ scale: 2.4, rotate: -30, opacity: 0 }}
                    animate={{ scale: 1, rotate: -14, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  >
                    확인
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </XRay>
      <div className="mt-5">
        <XRay label="ExpandableTile">
          <ExpandableTile title="오늘 시간표">
            <ol className="space-y-1 text-[14px] text-black/65">
              {["국어", "수학", "과학", "체육", "음악"].map((s, j) => (
                <li key={s}>
                  {j + 1}교시 · {s}
                </li>
              ))}
            </ol>
          </ExpandableTile>
        </XRay>
      </div>
    </div>
  );
}
