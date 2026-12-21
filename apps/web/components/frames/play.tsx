"use client";

import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic, type HapticType } from "@/lib/haptics";
import { XRay } from "@/components/phone";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { FanCardStack } from "@/components/motions/fan-card-stack";
import { FlipCard } from "@/components/motions/flip-card";
import { ProgressRing } from "@/components/motions/progress-ring";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { StreamingText } from "@/components/motions/streaming-text";
import { UndoSnackbar, useUndo } from "@/components/motions/undo-snackbar";
import { ValueFlash } from "@/components/motions/value-flash";
import { grad } from "@/components/frames/kit";

/** 눌렸다가 통통 튀어 오르는 버튼 */
function Bouncy({ children, onClick, className = "", style }: { children: ReactNode; onClick?: () => void; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scaleY: 0.82, scaleX: 1.08, y: 4 }}
      transition={{ type: "spring", stiffness: 700, damping: 9 }}
      onClick={() => {
        haptic("lightImpact");
        onClick?.();
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.button>
  );
}

/* ───────────── 게임: 보상 상자를 흔들어 열면 조각이 터진다 ───────────── */

const GAME_PEEK: Record<string, string> = { 모험: "🗺️ 별숲으로 출발! 도착하면 알려 드려요", 상점: "🛒 오늘의 특가 3개 · 자정에 바뀌어요", 가방: "🧪 물약 2 · 🗝️ 열쇠 1 · 🪙 코인", 친구: "🟢 지금 접속 중 2명 · 함께 모험 가능" };

export function GameReward() {
  const confetti = useRef<ConfettiHandle>(null);
  const box = useAnimationControls();
  const reduce = useReducedMotion();
  const [coins, setCoins] = useState(1240);
  const [state, setState] = useState<"shut" | "shaking" | "open">("shut");
  const [peek, setPeek] = useState<string | null>(null);
  const open = async () => {
    if (state !== "shut") return;
    setState("shaking");
    for (let k = 0; k < 3; k++) {
      haptic("selectionClick");
      if (!reduce) await box.start({ rotate: [0, -12, 12, -8, 8, 0], transition: { duration: 0.35 } });
    }
    haptic("heavyImpact");
    setState("open");
    confetti.current?.burst();
    setCoins((c) => c + 120);
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-2 text-white" style={{ background: grad("#312E81", "#1E1B4B", 180) }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5">
          <span>🪙</span>
          <span className="font-extrabold tabular-nums">
            <RollingCounter value={coins} />
          </span>
        </div>
        <div className="flex items-center gap-2 text-[13px] font-bold">
          레벨 12
          <span className="h-2 w-20 overflow-hidden rounded-full bg-black/30">
            <span className="block h-full w-2/3 rounded-full bg-[#FCD34D]" />
          </span>
        </div>
      </div>
      <div className="mt-6 text-center text-[22px] font-extrabold">{state === "open" ? "+120 코인!" : "오늘의 보상 상자"}</div>
      <div className="mt-1 text-center text-[13px] text-white/60">{state === "open" ? "내일 또 열 수 있어요" : "눌러서 열어 보세요"}</div>
      <XRay label="RewardBox" className="mt-8 block">
        <button type="button" onClick={open} aria-label="보상 상자 열기" className="relative mx-auto block h-[200px] w-[220px]">
          <motion.div animate={box} className="absolute inset-0">
            <div className="absolute inset-x-4 bottom-0 h-[120px] rounded-[18px] border-4 border-[#92400E] bg-[#D97706]">
              <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-[#FCD34D]" />
            </div>
            <motion.div
              className="absolute inset-x-1 top-[40px] h-[56px] origin-bottom-left rounded-[16px] border-4 border-[#92400E] bg-[#F59E0B]"
              animate={state === "open" ? { rotate: -38, y: -24, x: -10 } : { rotate: 0, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 12 }}
            >
              <div className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-[#FCD34D]" />
            </motion.div>
            <AnimatePresence>
              {state === "open" &&
                ["🪙", "💎", "⭐", "🪙", "🪙"].map((e, j) => (
                  <motion.span key={j} className="absolute left-1/2 top-[90px] text-[28px]" initial={{ x: "-50%", y: 0, scale: 0 }} animate={{ x: `${(j - 2) * 60 - 50}%`, y: -90 - (j % 2) * 30, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 12, delay: j * 0.05 }}>
                    {e}
                  </motion.span>
                ))}
            </AnimatePresence>
          </motion.div>
          {state === "shut" && <motion.div className="absolute inset-0 rounded-full bg-[#FCD34D]/20 blur-2xl" animate={{ opacity: [0.3, 0.8, 0.3] }} transition={{ repeat: Infinity, duration: 1.6 }} />}
        </button>
      </XRay>
      <XRay label="BouncyButton" className="mt-auto block pb-5">
        <div className="space-y-3">
          <Bouncy onClick={() => { setState("shut"); setPeek((p) => (p === "모험" ? null : "모험")); }} className="h-16 w-full rounded-[20px] text-[19px] font-extrabold text-[#1E1B4B] shadow-[0_6px_0_#B45309]" style={{ background: "#FCD34D" }}>
            모험 떠나기
          </Bouncy>
          <div className="grid grid-cols-3 gap-3">
            {["상점", "가방", "친구"].map((t) => (
              <Bouncy key={t} onClick={() => setPeek((p) => (p === t ? null : t))} className={`h-14 rounded-[16px] text-[15px] font-bold shadow-[0_5px_0_rgba(0,0,0,.35)] ${peek === t ? "bg-white/35" : "bg-white/15"}`}>
                {t}
              </Bouncy>
            ))}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            {peek && (
              <motion.div key={peek} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="rounded-[14px] bg-black/25 px-4 py-3 text-[14px] font-semibold">
                {GAME_PEEK[peek]}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </XRay>
      <div className="pointer-events-none absolute inset-0">
        <Confetti ref={confetti} />
      </div>
    </div>
  );
}

/* ───────────── 승부 예측: 점수가 바뀌면 번쩍, 맞히면 축하 ───────────── */

const GOALS: Record<number, 0 | 1> = { 23: 0, 61: 1, 84: 0 };

export function MatchLive() {
  const confetti = useRef<ConfettiHandle>(null);
  const [min, setMin] = useState(0);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [pick, setPick] = useState<number | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  useEffect(() => {
    if (min >= 90) return;
    const id = setTimeout(() => {
      const m = min + 1;
      setMin(m);
      if (m in GOALS) {
        const t = GOALS[m];
        haptic("heavyImpact");
        setScore((s) => (t === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
        setGoal(t === 0 ? "푸른 늑대" : "붉은 매");
        setTimeout(() => setGoal(null), 1400);
      }
    }, 180);
    return () => clearTimeout(id);
  }, [min]);
  const result = score[0] > score[1] ? 0 : score[0] === score[1] ? 1 : 2;
  const done = min >= 90;
  useEffect(() => {
    if (done && pick === result) {
      haptic("heavyImpact");
      confetti.current?.burst();
    }
  }, [done, pick, result]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-2 text-white" style={{ background: grad("#0B1F14", "#000", 180) }}>
      <div className="text-center text-[13px] font-semibold text-white/55">동네 리그 · {done ? "경기 끝" : `후반 ${min}'`}</div>
      <XRay label="ValueFlash" className="block">
        <div className="mt-3 flex items-center justify-center gap-5 rounded-[22px] bg-white/[.06] py-6">
          <div className="w-20 text-center">
            <div className="mx-auto size-12 rounded-full bg-[#3B82F6]" />
            <div className="mt-2 text-[13px] font-bold">푸른 늑대</div>
          </div>
          <div className="flex items-center gap-3 text-[52px] font-extrabold tabular-nums">
            <ValueFlash value={score[0]} up="#22C55E" label="푸른 늑대 점수" />
            <span className="text-white/30">:</span>
            <ValueFlash value={score[1]} up="#22C55E" label="붉은 매 점수" />
          </div>
          <div className="w-20 text-center">
            <div className="mx-auto size-12 rounded-full bg-[#EF4444]" />
            <div className="mt-2 text-[13px] font-bold">붉은 매</div>
          </div>
        </div>
      </XRay>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-[#22C55E]" style={{ width: `${(min / 90) * 100}%` }} />
      </div>
      <AnimatePresence>
        {goal && (
          <motion.div className="pointer-events-none absolute inset-x-0 top-[38%] z-20 text-center" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.6, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}>
            <div className="text-[56px] font-black italic text-[#FACC15] drop-shadow-[0_4px_0_#000]">골!</div>
            <div className="text-[15px] font-bold">{goal}</div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-6 text-[16px] font-bold">{done ? (pick === null ? "다음 경기에 맞혀 봐요" : pick === result ? "맞혔어요! +500P 🎉" : "아쉽게 틀렸어요") : "누가 이길까요?"}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {["푸른 늑대 승", "무승부", "붉은 매 승"].map((t, j) => (
          <motion.button
            key={t}
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-pressed={pick === j}
            disabled={done}
            onClick={() => {
              haptic("selectionClick");
              setPick(j);
            }}
            className={`h-14 rounded-[14px] text-[14px] font-bold ${pick === j ? "bg-[#22C55E] text-black" : "bg-white/10"} ${done && result === j ? "ring-2 ring-[#FACC15]" : ""}`}
          >
            {t}
            <span className="block text-[11px] font-semibold opacity-60">{[42, 23, 35][j]}%</span>
          </motion.button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setMin(0);
          setScore([0, 0]);
          setPick(null);
        }}
        className="mx-auto mb-5 mt-auto text-[14px] font-semibold text-white/50"
      >
        경기 다시 보기
      </button>
      <div className="pointer-events-none absolute inset-0 z-30">
        <Confetti ref={confetti} />
      </div>
    </div>
  );
}

/* ───────────── 악기: 건반을 맞게 누르면 음표가 초록, 틀리면 빨강 ───────────── */

const SONG = ["도", "도", "솔", "솔", "라", "라", "솔", "파", "파", "미", "미", "레", "레", "도"];
const KEYS = ["도", "레", "미", "파", "솔", "라", "시"];
const FREQ: Record<string, number> = { 도: 261.6, 레: 293.7, 미: 329.6, 파: 349.2, 솔: 392, 라: 440, 시: 493.9 };

export function PianoPractice() {
  const ctx = useRef<AudioContext | null>(null);
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<("ok" | "no" | null)[]>(SONG.map(() => null));
  const [wrong, setWrong] = useState(0);
  const lane = useRef<HTMLDivElement>(null);
  const play = (k: string) => {
    try {
      const AC = window.AudioContext;
      ctx.current ??= new AC();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = FREQ[k];
      g.gain.setValueAtTime(0.18, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.6);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 0.6);
    } catch {
      /* 소리가 안 나도 연습은 이어 간다 */
    }
  };
  const press = (k: string) => {
    play(k);
    if (at >= SONG.length) return;
    const ok = SONG[at] === k;
    haptic(ok ? "lightImpact" : "heavyImpact");
    setMarks((m) => m.map((v, j) => (j === at ? (ok ? "ok" : "no") : v)));
    if (ok) {
      setAt((a) => a + 1);
      const el = lane.current?.children[at + 1] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    } else setWrong((w) => w + 1);
  };
  const acc = at ? at / (at + wrong) : 1;
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#111827] text-white">
      <div className="flex items-center gap-4 px-4 pt-2">
        <XRay label="ProgressRing">
          <ProgressRing progress={at / SONG.length} size={60} stroke={6} color="#34D399" track="rgba(255,255,255,.1)" label={`진도 ${at}/${SONG.length}`}>
            <span className="text-[12px] font-bold">
              {at}/{SONG.length}
            </span>
          </ProgressRing>
        </XRay>
        <div>
          <div className="text-[19px] font-extrabold">작은 별</div>
          <div className="text-[13px] text-white/55">정확도 {Math.round(acc * 100)}%</div>
        </div>
      </div>
      <XRay label="NoteLane" className="mt-6 block">
        <div ref={lane} className="flex gap-2 overflow-x-auto px-[45%] py-6 [scrollbar-width:none]">
          {SONG.map((n, j) => (
            <motion.span
              key={j}
              className="grid size-12 shrink-0 place-items-center rounded-full text-[15px] font-bold"
              animate={{
                background: marks[j] === "ok" ? "#10B981" : j === at && marks[j] === "no" ? "#EF4444" : j === at ? "#FBBF24" : "rgba(255,255,255,.1)",
                scale: j === at ? 1.25 : 1,
                x: j === at && marks[j] === "no" ? [0, -6, 6, -4, 4, 0] : 0,
                color: j === at ? "#111" : "#fff",
              }}
              transition={{ duration: 0.3 }}
            >
              {n}
            </motion.span>
          ))}
        </div>
      </XRay>
      <div className="text-center text-[14px] text-white/55">{at >= SONG.length ? "다 쳤어요! 👏" : `다음 음: ${SONG[at]}`}</div>
      <XRay label="Keyboard" className="mt-auto block">
        <div className="relative flex h-[200px] gap-[2px] px-2 pb-3">
          {KEYS.map((k) => (
            <motion.button
              key={k}
              type="button"
              aria-label={k}
              whileTap={{ y: 4, backgroundColor: "#E5E7EB" }}
              onPointerDown={() => press(k)}
              className="flex flex-1 items-end justify-center rounded-b-[10px] pb-3 text-[14px] font-bold text-black/60"
              style={{ backgroundColor: "#FFFFFF" }}
            >
              {k}
            </motion.button>
          ))}
          {[0, 1, 3, 4, 5].map((j) => (
            <span key={j} className="pointer-events-none absolute top-0 h-[110px] w-[9%] rounded-b-[6px] bg-black" style={{ left: `calc(${((j + 1) / 7) * 100}% - 4.5%)` }} />
          ))}
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 운세: 부채꼴에서 한 장 고르고 뒤집으면 풀이가 한 글자씩 ───────────── */

const TAROT = [
  { id: "0", label: "별", e: "⭐", r: "오랫동안 바라던 일에 작은 빛이 보여요. 서두르지 말고 오늘은 한 걸음만 내디뎌 보세요." },
  { id: "1", label: "태양", e: "☀️", r: "기운이 넘치는 날이에요. 미뤄 둔 연락을 오늘 해 보면 반가운 답이 올 거예요." },
  { id: "2", label: "달", e: "🌙", r: "마음이 조금 흔들릴 수 있어요. 큰 결정은 내일로 미루고 푹 쉬어요." },
  { id: "3", label: "바퀴", e: "🎡", r: "흐름이 바뀌는 때예요. 새로운 제안이 오면 가볍게 들어 보세요." },
  { id: "4", label: "연인", e: "💞", r: "가까운 사람과 마음이 통하는 날이에요. 고맙다는 말을 먼저 건네 보세요." },
  { id: "5", label: "탑", e: "🗼", r: "익숙한 방식을 바꿔 볼 때예요. 작은 변화가 큰 숨통이 돼요." },
  { id: "6", label: "세계", e: "🌍", r: "하나가 마무리되고 다음이 열려요. 스스로를 칭찬해 주세요." },
];

export function TarotPick() {
  const [sel, setSel] = useState(3);
  const [drawn, setDrawn] = useState<number | null>(null);
  const [flip, setFlip] = useState(false);
  const back = (
    <div className="h-full w-full rounded-[16px] border-2 border-[#C4B5FD]/60 p-2" style={{ background: grad("#4C1D95", "#1E1B4B", 160) }}>
      <div className="grid h-full place-items-center rounded-[10px] border border-[#C4B5FD]/40 text-[28px] text-[#C4B5FD]">✦</div>
    </div>
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-2 text-white" style={{ background: grad("#1A1033", "#0B0616", 180) }}>
      <div className="text-center text-[20px] font-extrabold">{drawn === null ? "카드 더미를 눌러 펼쳐 보세요" : "오늘의 카드"}</div>
      <AnimatePresence mode="wait">
        {drawn === null ? (
          <motion.div key="fan" exit={{ opacity: 0, y: 40 }} className="flex flex-1 flex-col">
            <XRay label="FanCardStack" className="mx-auto my-auto block">
              <FanCardStack items={TAROT} selected={sel} onSelect={setSel} renderCard={() => back} cardWidth={150} cardHeight={230} />
            </XRay>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                haptic("mediumImpact");
                setDrawn(sel);
                setFlip(false);
              }}
              className="mx-auto mb-6 mt-auto h-14 w-full rounded-full bg-[#7C3AED] text-[17px] font-bold"
            >
              이 카드 뽑기
            </motion.button>
          </motion.div>
        ) : (
          <motion.div key="card" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col">
            <div className="mx-auto mt-5 w-[190px]">
              <XRay label="FlipCard">
                <FlipCard
                  label="뽑은 카드"
                  height={290}
                  flipped={flip}
                  onFlip={(v) => {
                    haptic("heavyImpact");
                    setFlip(v);
                  }}
                  front={back}
                  back={
                    <div className="grid h-full place-items-center rounded-[16px] text-center" style={{ background: grad("#FDE68A", "#F59E0B", 160) }}>
                      <div>
                        <div className="text-[64px]">{TAROT[drawn].e}</div>
                        <div className="text-[22px] font-extrabold text-[#451A03]">{TAROT[drawn].label}</div>
                      </div>
                    </div>
                  }
                />
              </XRay>
            </div>
            <div className="mt-5 min-h-[90px] rounded-[18px] bg-white/[.07] p-4 text-[15px] leading-relaxed">
              {flip ? (
                <XRay label="StreamingText">
                  <StreamingText text={TAROT[drawn].r} charsPerSecond={22} />
                </XRay>
              ) : (
                <span className="text-white/50">카드를 눌러 뒤집어 보세요</span>
              )}
            </div>
            <button type="button" onClick={() => setDrawn(null)} className="mx-auto mb-5 mt-auto text-[14px] font-semibold text-white/55">
              다시 고르기
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────── 공부: 연속 학습 불꽃, 틀리면 흔들림, 연속 정답 진동 ───────────── */

const QUIZ = [
  { q: "'사과'를 영어로?", a: ["apple", "orange", "grape"], ok: 0 },
  { q: "'고양이'를 영어로?", a: ["dog", "cat", "bird"], ok: 1 },
  { q: "'물'을 영어로?", a: ["fire", "tree", "water"], ok: 2 },
  { q: "'책'을 영어로?", a: ["book", "desk", "pen"], ok: 0 },
  { q: "'하늘'을 영어로?", a: ["sea", "sky", "sun"], ok: 1 },
];
const COMBO: HapticType[] = ["lightImpact", "lightImpact", "mediumImpact", "mediumImpact", "heavyImpact"];

export function LessonQuiz() {
  const card = useAnimationControls();
  const reduce = useReducedMotion();
  const [k, setK] = useState(0);
  const [combo, setCombo] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const [hit, setHit] = useState<number | null>(null);
  const done = k >= QUIZ.length;
  const streak = done ? 13 : 12;
  const answer = (j: number) => {
    if (hit !== null) return;
    const q = QUIZ[k];
    if (j === q.ok) {
      haptic(COMBO[Math.min(combo, 4)]);
      setHit(j);
      setCombo((c) => c + 1);
      setTimeout(() => {
        setHit(null);
        setMiss(null);
        setK((x) => x + 1);
      }, 550);
    } else {
      haptic("heavyImpact");
      setMiss(j);
      setCombo(0);
      if (!reduce) card.start({ x: [0, -14, 14, -10, 10, -4, 0], transition: { duration: 0.42 } });
    }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white px-4 pt-2">
      <div className="flex items-center gap-3">
        <XRay label="StreakFlame">
          <motion.div className="flex items-center gap-1 rounded-full bg-[#FFF4E6] px-3 py-1.5" animate={done ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 0.6 }}>
            <motion.span className="text-[22px]" animate={{ rotate: [-6, 6, -6], scale: done ? 1.3 : 1 }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ filter: done ? "none" : "grayscale(.7)" }}>
              🔥
            </motion.span>
            <span className="text-[16px] font-extrabold text-[#E8590C] tabular-nums">
              <RollingCounter value={streak} suffix="일" />
            </span>
          </motion.div>
        </XRay>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#F1F3F5]">
          <motion.div className="h-full rounded-full bg-[#58CC02]" animate={{ width: `${(k / QUIZ.length) * 100}%` }} transition={{ type: "spring", stiffness: 160, damping: 18 }} />
        </div>
      </div>
      <AnimatePresence>
        {combo >= 2 && !done && (
          <motion.div key={combo} className="mt-3 self-center rounded-full bg-[#58CC02] px-3 py-1 text-[14px] font-extrabold text-white" initial={{ scale: 0.4, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 600, damping: 12 }}>
            {combo} 콤보!
          </motion.div>
        )}
      </AnimatePresence>
      {!done ? (
        <XRay label="ShakeWrong" className="mt-6 block">
          <motion.div animate={card}>
            <div className="text-[13px] font-bold text-black/40">알맞은 말을 고르세요</div>
            <div className="mt-1 text-[26px] font-extrabold">{QUIZ[k].q}</div>
            <div className="mt-6 space-y-2.5">
              {QUIZ[k].a.map((a, j) => (
                <motion.button
                  key={a}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => answer(j)}
                  className="h-14 w-full rounded-[16px] border-2 border-b-4 text-[18px] font-bold"
                  animate={{
                    borderColor: hit === j ? "#58CC02" : miss === j ? "#FF4B4B" : "#E5E5E5",
                    background: hit === j ? "#D7FFB8" : miss === j ? "#FFDFE0" : "#fff",
                  }}
                >
                  {a}
                </motion.button>
              ))}
            </div>
          </motion.div>
        </XRay>
      ) : (
        <motion.div className="mt-10 text-center" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>
          <motion.div className="text-[90px]" animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
            🔥
          </motion.div>
          <div className="text-[26px] font-extrabold">13일 연속 학습!</div>
          <div className="mt-1 text-[15px] text-black/50">오늘 공부를 마쳤어요</div>
          <button
            type="button"
            onClick={() => {
              setK(0);
              setCombo(0);
            }}
            className="mt-6 h-13 w-full rounded-[16px] bg-[#58CC02] py-3.5 text-[17px] font-extrabold text-white shadow-[0_4px_0_#46A302]"
          >
            한 번 더
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* ───────────── 기부: 누를 때마다 게이지가 차고, 다 차면 축하 ───────────── */

export function DonateTap() {
  const confetti = useRef<ConfettiHandle>(null);
  const [mine, setMine] = useState(0);
  const [all, setAll] = useState(8_412_300);
  const [ripples, setRipples] = useState<number[]>([]);
  const n = useRef(0);
  const GOAL = 10;
  const full = mine >= GOAL;
  const tap = () => {
    if (full) return;
    const next = mine + 1;
    setMine(next);
    setAll((a) => a + 100);
    const id = n.current++;
    setRipples((r) => [...r, id]);
    setTimeout(() => setRipples((r) => r.filter((x) => x !== id)), 700);
    if (next >= GOAL) {
      haptic("heavyImpact");
      confetti.current?.burst();
    } else haptic("lightImpact");
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F3FBF5] px-4 pt-2">
      <div className="overflow-hidden rounded-[22px] bg-white">
        <div className="h-[140px]" style={{ background: grad("#8CE99A", "#2B8A3E", 160) }} />
        <div className="p-4">
          <div className="text-[18px] font-extrabold">산불 난 숲에 나무 심기</div>
          <div className="mt-1 text-[13px] text-black/50">
            모인 돈 <RollingCounter value={all} suffix="원" /> · 목표 1,000만 원
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/5">
            <motion.div className="h-full rounded-full bg-[#2B8A3E]" animate={{ width: `${(all / 10_000_000) * 100}%` }} />
          </div>
        </div>
      </div>
      <XRay label="TapToFill" className="mt-6 block">
        <button type="button" onClick={tap} aria-label={`눌러서 100원 기부, ${mine}/${GOAL}`} className="relative mx-auto grid size-[200px] place-items-center">
          <ProgressRing progress={mine / GOAL} size={200} stroke={16} color="#40C057" label={`${mine}/${GOAL}`}>
            <span />
          </ProgressRing>
          <AnimatePresence>
            {ripples.map((r) => (
              <motion.span key={r} className="absolute inset-6 rounded-full bg-[#40C057]/30" initial={{ scale: 0.6, opacity: 1 }} animate={{ scale: 1.3, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} />
            ))}
          </AnimatePresence>
          <motion.span className="absolute text-center" key={mine} initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 12 }}>
            <span className="block text-[44px]">{full ? "🌳" : "🌱"}</span>
            <span className="block text-[15px] font-bold">{full ? "한 그루 심었어요!" : "눌러서 100원"}</span>
          </motion.span>
        </button>
      </XRay>
      <div className="mt-3 text-center text-[14px] text-black/50">{full ? "내일 또 와서 심어 주세요" : `${GOAL - mine}번 더 누르면 나무 한 그루`}</div>
      <div className="pointer-events-none absolute inset-0">
        <Confetti ref={confetti} />
      </div>
    </div>
  );
}

/* ───────────── 그림·글쓰기: 두 손가락으로 톡 치면 되돌리기, 벌리면 확대 ───────────── */

const INKS = ["#191F28", "#E03131", "#1C7ED6", "#2F9E44", "#F59F00"];

export function DrawPad() {
  const [lines, setLines] = useState<{ c: string; w: number; d: string }[]>([
    { c: "#1C7ED6", w: 6, d: "M60,120 C120,60 200,180 280,110" },
    { c: "#F59F00", w: 10, d: "M90,260 Q170,200 250,270" },
  ]);
  const [gone, setGone] = useState<{ c: string; w: number; d: string }[]>([]);
  const [ink, setInk] = useState(0);
  const [w, setW] = useState(6);
  const [scale, setScale] = useState(1);
  const undo = useUndo(2500);
  const pts = useRef(new Map<number, { x: number; y: number; x0: number; y0: number }>());
  const t0 = useRef(0);
  const pinch = useRef<{ d: number; s: number } | null>(null);
  const moved = useRef(false);
  const drawing = useRef(false);
  const local = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  const back = () => {
    if (!lines.length) return;
    haptic("mediumImpact");
    const last = lines[lines.length - 1];
    setLines((l) => l.slice(0, -1));
    setGone((g) => [...g, last]);
    undo.show("한 획 되돌렸어요", () => {
      setLines((l) => [...l, last]);
      setGone((g) => g.slice(0, -1));
    });
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F8F9FA]">
      <div className="flex items-center gap-2 px-4 py-2">
        {INKS.map((c, j) => (
          <motion.button
            key={c}
            type="button"
            aria-label={`색 ${j + 1}`}
            aria-pressed={ink === j}
            onClick={() => {
              haptic("selectionClick");
              setInk(j);
            }}
            className="size-8 rounded-full"
            style={{ background: c }}
            animate={{ scale: ink === j ? 1.15 : 1, boxShadow: ink === j ? `0 0 0 3px #fff, 0 0 0 5px ${c}` : "none" }}
          />
        ))}
        <div className="ml-auto flex gap-1.5">
          {[3, 6, 12].map((s) => (
            <button key={s} type="button" aria-label={`굵기 ${s}`} aria-pressed={w === s} onClick={() => setW(s)} className={`grid size-8 place-items-center rounded-full ${w === s ? "bg-white shadow" : ""}`}>
              <span className="rounded-full bg-black/70" style={{ width: s + 2, height: s + 2 }} />
            </button>
          ))}
        </div>
      </div>
      <XRay label="TwoFingerUndo" className="mx-3 block flex-1">
        <div
          className="relative h-full touch-none overflow-hidden rounded-[18px] bg-white shadow-[0_2px_12px_rgba(0,0,0,.06)]"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            const p = local(e);
            pts.current.set(e.pointerId, { ...p, x0: p.x, y0: p.y });
            if (pts.current.size === 1) {
              t0.current = e.timeStamp;
              moved.current = false;
              drawing.current = true;
              setLines((l) => [...l, { c: INKS[ink], w, d: `M${p.x},${p.y}` }]);
            } else if (pts.current.size === 2) {
              // 두 번째 손가락: 그리던 점을 지우고 두 손가락 모드
              if (drawing.current && !moved.current) setLines((l) => l.slice(0, -1));
              drawing.current = false;
              const [a, b] = [...pts.current.values()];
              pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: scale };
            }
          }}
          onPointerMove={(e) => {
            const prev = pts.current.get(e.pointerId);
            if (!prev) return;
            const p = local(e);
            pts.current.set(e.pointerId, { ...prev, ...p });
            if (Math.hypot(p.x - prev.x0, p.y - prev.y0) > 6) moved.current = true;
            if (pts.current.size === 2 && pinch.current) {
              const [a, b] = [...pts.current.values()];
              setScale(Math.min(3, Math.max(1, (pinch.current.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.d)));
            } else if (drawing.current) {
              setLines((l) => {
                const c = [...l];
                const last = c[c.length - 1];
                c[c.length - 1] = { ...last, d: `${last.d} L${p.x.toFixed(1)},${p.y.toFixed(1)}` };
                return c;
              });
            }
          }}
          onPointerUp={(e) => {
            const two = pts.current.size === 2;
            pts.current.delete(e.pointerId);
            if (two && !moved.current && e.timeStamp - t0.current < 300) back();
            if (!pts.current.size) {
              pinch.current = null;
              drawing.current = false;
            }
          }}
          onPointerCancel={(e) => pts.current.delete(e.pointerId)}
          role="img"
          aria-label="그림판"
        >
          <motion.svg className="absolute left-0 top-0 h-full w-full origin-top-left" animate={{ scale }}>
            {lines.map((l, j) => (
              <path key={j} d={l.d} fill="none" stroke={l.c} strokeWidth={l.w} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </motion.svg>
          {scale > 1 && <div className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-bold text-white">{scale.toFixed(1)}×</div>}
        </div>
      </XRay>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[12px] text-black/40">두 손가락으로 톡 → 되돌리기 · 벌리면 확대</span>
        <div className="flex gap-2">
          <button type="button" aria-label="되돌리기" onClick={back} className="grid size-10 place-items-center rounded-full bg-white text-[18px] shadow">
            ↶
          </button>
          <button
            type="button"
            aria-label="다시 하기"
            onClick={() => {
              if (!gone.length) return;
              haptic("lightImpact");
              setLines((l) => [...l, gone[gone.length - 1]]);
              setGone((g) => g.slice(0, -1));
            }}
            className="grid size-10 place-items-center rounded-full bg-white text-[18px] shadow"
          >
            ↷
          </button>
        </div>
      </div>
      <UndoSnackbar state={undo} bottom={64} />
    </div>
  );
}
