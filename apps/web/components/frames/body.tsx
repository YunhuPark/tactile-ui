"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { BREATH, BreathingCircle } from "@/components/motions/breathing-circle";
import { DoubleTapLike } from "@/components/motions/double-tap-like";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { LiveTracker } from "@/components/motions/live-tracker";
import { ProgressRing } from "@/components/motions/progress-ring";
import { ReorderList, moveItem } from "@/components/motions/reorder-list";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { ScrubbingChart } from "@/components/motions/scrubbing-chart";
import { UndoSnackbar, useUndo } from "@/components/motions/undo-snackbar";
import { grad } from "@/components/frames/kit";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* ───────────── 건강: 세 겹 링이 차오르고, 주간 걸음을 훑는다 ───────────── */

export function HealthRings() {
  const [go, setGo] = useState(false);
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setGo(true), 300);
    return () => clearTimeout(id);
  }, []);
  const WEEK = [6200, 8100, 4300, 9800, 7600, 11200, 8432];
  const steps = day === null ? 8432 : WEEK[day];
  const rings = [
    { c: "#FA114F", p: 0.84, size: 210, name: "움직이기", v: "420 / 500kcal" },
    { c: "#92E82A", p: 0.6, size: 162, name: "운동", v: "18 / 30분" },
    { c: "#1EEAEF", p: 0.75, size: 114, name: "일어서기", v: "9 / 12시간" },
  ];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-black px-4 pb-6 pt-2 text-white [scrollbar-width:none]">
      <div className="text-[22px] font-extrabold">오늘 활동</div>
      <XRay label="ProgressRing" className="block">
        <div className="relative mx-auto mt-4 grid size-[210px] place-items-center">
          {rings.map((r) => (
            <div key={r.name} className="absolute">
              <ProgressRing progress={go ? r.p : 0} size={r.size} stroke={20} color={r.c} track={`${r.c}33`} label={`${r.name} ${Math.round(r.p * 100)}%`}>
                <span />
              </ProgressRing>
            </div>
          ))}
        </div>
      </XRay>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        {rings.map((r) => (
          <div key={r.name}>
            <div className="text-[13px] font-semibold" style={{ color: r.c }}>
              {r.name}
            </div>
            <div className="text-[13px] text-white/70">{r.v}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-[20px] bg-[#1C1C1E] p-4">
        <div className="text-[14px] text-white/55">{day === null ? "오늘 걸음" : `${["월", "화", "수", "목", "금", "토", "일"][day]}요일 걸음`}</div>
        <div className="text-[30px] font-extrabold tabular-nums">
          <XRay label="RollingCounter">
            <RollingCounter value={steps} suffix="보" />
          </XRay>
        </div>
        <div className="mt-2 [&_svg]:w-full">
          <XRay label="ScrubbingChart">
            <ScrubbingChart points={WEEK.map((v, j) => ({ label: ["월", "화", "수", "목", "금", "토", "일"][j], value: v }))} format={(v) => `${v.toLocaleString()}보`} onScrub={setDay} label="이번 주 걸음" />
          </XRay>
        </div>
      </div>
    </div>
  );
}

/* ───────────── 식단: 음식을 누르면 링이 차오르고, 실수는 되돌린다 ───────────── */

const FOODS = [
  { name: "현미밥", kcal: 300, e: "🍚", m: [60, 6, 2] },
  { name: "닭가슴살", kcal: 165, e: "🍗", m: [0, 31, 4] },
  { name: "샐러드", kcal: 90, e: "🥗", m: [12, 3, 4] },
  { name: "바나나", kcal: 105, e: "🍌", m: [27, 1, 0] },
  { name: "라떼", kcal: 190, e: "☕", m: [18, 10, 8] },
  { name: "달걀 2개", kcal: 155, e: "🥚", m: [1, 13, 11] },
];

export function DietLog() {
  const [eaten, setEaten] = useState<number[]>([0, 2]);
  const undo = useUndo();
  const kcal = eaten.reduce((s, j) => s + FOODS[j].kcal, 0);
  const mac = [0, 1, 2].map((k) => eaten.reduce((s, j) => s + FOODS[j].m[k], 0));
  const GOAL = 1800;
  const add = (j: number) => {
    haptic("lightImpact");
    setEaten((l) => [...l, j]);
    undo.show(`${FOODS[j].name}를 기록했어요`, () => setEaten((l) => l.slice(0, -1)));
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F6FBF4]">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-20 pt-2 [scrollbar-width:none]">
        <div className="text-[22px] font-extrabold">오늘 먹은 것</div>
        <div className="mt-4 flex items-center gap-5 rounded-[22px] bg-white p-5">
          <XRay label="ProgressRing">
            <ProgressRing progress={Math.min(1, kcal / GOAL)} size={120} stroke={12} color="#40C057" label={`${kcal}kcal`}>
              <div className="text-center">
                <div className="text-[22px] font-extrabold tabular-nums">
                  <RollingCounter value={kcal} />
                </div>
                <div className="text-[11px] text-black/45">/ {GOAL} kcal</div>
              </div>
            </ProgressRing>
          </XRay>
          <div className="flex-1 space-y-2.5">
            {["탄수화물", "단백질", "지방"].map((n, k) => (
              <div key={n}>
                <div className="flex justify-between text-[12px]">
                  <span className="font-semibold">{n}</span>
                  <span className="text-black/45 tabular-nums">{mac[k]}g</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/5">
                  <motion.div className="h-full rounded-full" style={{ background: ["#FAB005", "#FA5252", "#4C6EF5"][k] }} animate={{ width: `${Math.min(100, (mac[k] / [250, 90, 60][k]) * 100)}%` }} transition={{ type: "spring", stiffness: 160, damping: 20 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-5 text-[15px] font-bold">눌러서 바로 기록</div>
        <XRay label="QuickLog">
          <div className="mt-2 grid grid-cols-3 gap-2">
            {FOODS.map((f, j) => (
              <motion.button key={f.name} type="button" whileTap={{ scale: 0.9 }} onClick={() => add(j)} className="rounded-[16px] bg-white py-3 text-center">
                <span className="block text-[28px]">{f.e}</span>
                <span className="block text-[13px] font-semibold">{f.name}</span>
                <span className="block text-[11px] text-black/45">{f.kcal}kcal</span>
              </motion.button>
            ))}
          </div>
        </XRay>
      </div>
      <XRay label="UndoSnackbar">
        <UndoSnackbar state={undo} />
      </XRay>
    </div>
  );
}

/* ───────────── 약 챙기기: 눌러서 먹었어요, 체크가 튀어 오른다 ───────────── */

const DOSES = [
  { when: "아침", time: "08:00", items: ["혈압약", "비타민 D"] },
  { when: "점심", time: "13:00", items: ["유산균"] },
  { when: "저녁", time: "19:00", items: ["혈압약", "오메가3"] },
];

export function PillCheck() {
  const [done, setDone] = useState<string[]>(["아침-혈압약"]);
  const undo = useUndo();
  const total = DOSES.reduce((s, d) => s + d.items.length, 0);
  const toggle = (k: string, name: string) => {
    if (done.includes(k)) {
      haptic("selectionClick");
      setDone((l) => l.filter((x) => x !== k));
      return;
    }
    haptic("mediumImpact");
    setDone((l) => [...l, k]);
    undo.show(`${name} 먹었어요`, () => setDone((l) => l.filter((x) => x !== k)));
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F5F7FF]">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-20 pt-2 [scrollbar-width:none]">
        <div className="flex items-center gap-4">
          <XRay label="ProgressRing">
            <ProgressRing progress={done.length / total} size={72} stroke={8} color="#4C6EF5" label={`오늘 ${done.length}/${total}`}>
              <span className="text-[15px] font-extrabold">
                {done.length}/{total}
              </span>
            </ProgressRing>
          </XRay>
          <div>
            <div className="text-[20px] font-extrabold">{done.length === total ? "오늘 약을 다 챙겼어요 👏" : "오늘 챙길 약"}</div>
            <div className="text-[13px] text-black/50">다음: 저녁 7시 · 알림 켜짐</div>
          </div>
        </div>
        <XRay label="TapToTake" className="mt-5 block">
          <div className="space-y-4">
            {DOSES.map((d) => (
              <div key={d.when}>
                <div className="mb-2 flex items-baseline gap-2">
                  <span className="text-[16px] font-bold">{d.when}</span>
                  <span className="text-[13px] text-black/45">{d.time}</span>
                </div>
                <div className="space-y-2">
                  {d.items.map((it) => {
                    const k = `${d.when}-${it}`;
                    const on = done.includes(k);
                    return (
                      <button key={k} type="button" aria-pressed={on} onClick={() => toggle(k, it)} className="flex w-full items-center gap-3 rounded-[16px] bg-white px-4 py-3.5 text-left">
                        <span className="text-[22px]">💊</span>
                        <span className={`flex-1 text-[16px] font-semibold ${on ? "text-black/35 line-through" : ""}`}>{it}</span>
                        <motion.span
                          className="grid size-8 place-items-center rounded-full text-[16px] font-bold text-white"
                          animate={{ background: on ? "#4C6EF5" : "#E9ECEF", scale: on ? [1, 1.35, 1] : 1 }}
                          transition={{ duration: 0.35 }}
                        >
                          {on ? "✓" : ""}
                        </motion.span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </XRay>
      </div>
      <UndoSnackbar state={undo} />
    </div>
  );
}

/* ───────────── 운동: 세트를 밀어서 끝내면 큰 쉬는 시간 타이머 ───────────── */

function SwipeSet({ label, done, onDone }: { label: string; done: boolean; onDone: () => void }) {
  const spring = useSpring();
  const x = useMotionValue(0);
  const fill = useTransform(x, [0, 160], [0, 1]);
  const [w, setW] = useState(300);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setW(box.current?.clientWidth ?? 300), []);
  const fillW = useTransform(fill, (f) => f * w);
  return (
    <div ref={box} className={`relative h-14 overflow-hidden rounded-[14px] ${done ? "bg-[#D3F9D8]" : "bg-[#F1F3F5]"}`}>
      {!done && <motion.div className="absolute inset-y-0 left-0 bg-[#69DB7C]" style={{ width: fillW, opacity: fill }} />}
      <motion.div
        className="relative flex h-full touch-pan-y items-center gap-3 px-4"
        style={{ x: done ? 0 : x }}
        drag={done ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.9 }}
        onDragEnd={() => {
          if (x.get() > 120) {
            haptic("mediumImpact");
            onDone();
          }
          animate(x, 0, spring);
        }}
        role="button"
        aria-label={`${label}${done ? " 끝남" : ", 오른쪽으로 밀어 끝내기"}`}
        onKeyDown={(e) => e.key === "Enter" && !done && onDone()}
        tabIndex={0}
      >
        <span className={`grid size-7 place-items-center rounded-full text-[13px] font-bold ${done ? "bg-[#2F9E44] text-white" : "bg-white text-black/40"}`}>{done ? "✓" : "›"}</span>
        <span className={`flex-1 text-[15px] font-semibold ${done ? "text-[#2B8A3E]" : ""}`}>{label}</span>
        {!done && <span className="text-[12px] text-black/35">밀어서 끝</span>}
      </motion.div>
    </div>
  );
}

export function WorkoutTimer() {
  const [kg, setKg] = useState(40);
  const [sets, setSets] = useState([true, false, false, false]);
  const [rest, setRest] = useState(0);
  const REST = 60;
  useEffect(() => {
    if (rest <= 0) return;
    const id = setTimeout(() => {
      if (rest === 1) haptic("heavyImpact");
      else if (rest <= 4) haptic("selectionClick");
      setRest((r) => r - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [rest]);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-white px-4 pb-6 pt-2 [scrollbar-width:none]">
      <div className="text-[13px] font-semibold text-black/45">하체 · 2/5 종목</div>
      <div className="text-[24px] font-extrabold">바벨 스쿼트</div>
      <XRay label="BigTimer" className="block">
        <div className="relative mx-auto mt-4 grid size-[230px] place-items-center">
          <ProgressRing progress={rest / REST} size={230} stroke={14} color={rest > 0 ? "#FF6B00" : "#E9ECEF"} label={`쉬는 시간 ${rest}초`}>
            <span />
          </ProgressRing>
          <div className="absolute text-center">
            <motion.div key={rest > 0 ? "r" : "i"} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[64px] font-extrabold leading-none tabular-nums">
              {rest > 0 ? clock(rest) : "준비"}
            </motion.div>
            <div className="mt-1 text-[14px] text-black/45">{rest > 0 ? "쉬는 시간" : "세트를 밀면 시작"}</div>
            {rest > 0 && (
              <button type="button" onClick={() => setRest((r) => r + 15)} className="mt-2 rounded-full bg-[#FFF4E6] px-3 py-1 text-[13px] font-bold text-[#E8590C]">
                +15초
              </button>
            )}
          </div>
        </div>
      </XRay>
      <div className="mt-4">
        <XRay label="HapticSlider">
          <HapticSlider value={kg} onChange={setKg} min={20} max={100} step={5} format={(v) => `${v}kg`} label="무게" />
        </XRay>
      </div>
      <XRay label="SwipeToComplete" className="mt-4 block">
        <div className="space-y-2">
          {sets.map((d, j) => (
            <SwipeSet
              key={j}
              label={`${j + 1}세트 · ${kg}kg × 10회`}
              done={d}
              onDone={() => {
                setSets((s) => s.map((v, k) => (k === j ? true : v)));
                setRest(REST);
              }}
            />
          ))}
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 골프: 한 손으로 돌리는 큰 다이얼로 타수 ───────────── */

const PARS = [4, 3, 5, 4, 4, 3, 4, 5, 4];

export function GolfDial() {
  const [hole, setHole] = useState(0);
  const [score, setScore] = useState<number[]>([4, 3, 6]);
  const ang = useMotionValue(0);
  const cur = score[hole] ?? PARS[hole];
  const d = useRef<{ a: number; v: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const angleOf = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const set = (v: number) => {
    const nv = Math.max(1, Math.min(10, v));
    if (nv !== cur) haptic("selectionClick");
    setScore((s) => {
      const c = [...s];
      c[hole] = nv;
      return c;
    });
  };
  const total = score.reduce((a, b, j) => a + (b ?? PARS[j]), 0);
  const parSum = PARS.slice(0, score.length).reduce((a, b) => a + b, 0);
  const diff = cur - PARS[hole];
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F1F8F1] px-4 pt-2">
      <div className="flex items-baseline justify-between">
        <div className="text-[22px] font-extrabold">
          {hole + 1}번 홀 · 파{PARS[hole]}
        </div>
        <div className="text-[14px] text-black/50 tabular-nums">
          합계 <RollingCounter value={total} /> ({total - parSum >= 0 ? "+" : ""}
          {total - parSum})
        </div>
      </div>
      <XRay label="SnapCarousel">
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {PARS.map((p, j) => (
            <button
              key={j}
              type="button"
              aria-pressed={j === hole}
              onClick={() => {
                haptic("selectionClick");
                setHole(j);
              }}
              className={`w-12 shrink-0 rounded-[12px] py-2 text-center ${j === hole ? "bg-[#2B8A3E] text-white" : "bg-white"}`}
            >
              <div className="text-[11px] opacity-70">{j + 1}H</div>
              <div className="text-[16px] font-bold">{score[j] ?? "–"}</div>
            </button>
          ))}
        </div>
      </XRay>
      <XRay label="ScoreDial" className="block flex-1">
        <div className="flex h-full flex-col items-center justify-center gap-3">
          <div
            ref={box}
            className="relative grid size-[270px] touch-none place-items-center rounded-full bg-white shadow-[0_10px_30px_rgba(0,0,0,.1)]"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              d.current = { a: angleOf(e), v: cur };
            }}
            onPointerMove={(e) => {
              const s = d.current;
              if (!s) return;
              let da = angleOf(e) - s.a;
              if (da > 180) da -= 360;
              if (da < -180) da += 360;
              ang.set(ang.get() + da);
              s.a = angleOf(e);
              set(s.v + Math.round(ang.get() / 36));
            }}
            onPointerUp={() => {
              d.current = null;
              ang.set(0);
            }}
            role="slider"
            aria-label="타수, 돌려서 바꾸기"
            aria-valuenow={cur}
            aria-valuemin={1}
            aria-valuemax={10}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowRight") set(cur + 1);
              if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(cur - 1);
            }}
          >
            <motion.div className="absolute inset-3 rounded-full" style={{ rotate: ang }}>
              {Array.from({ length: 30 }, (_, j) => (
                <span key={j} className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2" style={{ transform: `rotate(${j * 12}deg)` }}>
                  <span className={`block w-full rounded-full ${j % 3 === 0 ? "h-4 bg-black/35" : "h-2.5 bg-black/15"}`} />
                </span>
              ))}
            </motion.div>
            <div className="text-center">
              <motion.div key={cur} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[84px] font-extrabold leading-none tabular-nums">
                {cur}
              </motion.div>
              <div className={`mt-1 text-[15px] font-bold ${diff < 0 ? "text-[#2B8A3E]" : diff > 0 ? "text-[#E03131]" : "text-black/50"}`}>
                {["앨버트로스", "이글", "버디", "파", "보기", "더블 보기", "트리플"][Math.max(0, Math.min(6, diff + 3))]}
              </div>
            </div>
          </div>
          <p className="text-[12px] text-black/40">다이얼을 돌려서 타수를 적어요</p>
        </div>
      </XRay>
    </div>
  );
}

/* ───────────── 명상·수면: 숨쉬기 원, 하늘이 아주 천천히 바뀐다 ───────────── */

export function SleepBreath() {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(false);
  const [n, setN] = useState(0);
  const [min, setMin] = useState(10);
  const SKY = ["#0B1026", "#1B1446", "#2A1B5C", "#102A4C"];
  return (
    <motion.div className="relative flex min-h-0 flex-1 flex-col items-center overflow-hidden px-6 pt-4 text-white" animate={{ background: run && !reduce ? SKY.map((c) => grad(c, "#000", 180)) : grad(SKY[0], "#000", 180) }} transition={{ duration: 24, repeat: Infinity, repeatType: "mirror" }}>
      {Array.from({ length: 14 }, (_, j) => (
        <motion.span key={j} className="absolute size-[2px] rounded-full bg-white" style={{ left: `${(j * 37) % 100}%`, top: `${(j * 23) % 45}%` }} animate={{ opacity: [0.2, 0.9, 0.2] }} transition={{ repeat: Infinity, duration: 3 + (j % 4), delay: j * 0.3 }} />
      ))}
      <div className="text-[14px] text-white/60">잠들기 전 숨쉬기</div>
      <div className="mt-1 text-[22px] font-bold">{run ? `${n + 1}번째 숨` : "편하게 앉아 볼까요"}</div>
      <XRay label="BreathingCircle" className="mt-8 block">
        <BreathingCircle running={run} size={230} color="#8EA2FF" onCycle={setN} />
      </XRay>
      <div className="mt-6 h-5 text-[15px] text-white/70">{run ? `${BREATH.inhale} 4초 · ${BREATH.exhale} 6초` : ""}</div>
      <div className="mt-auto w-full pb-5">
        {!run && (
          <div className="mb-4">
            <XRay label="HapticSlider">
              <HapticSlider value={min} onChange={setMin} min={5} max={30} step={5} format={(v) => `${v}분`} label="시간" dark />
            </XRay>
          </div>
        )}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            haptic("lightImpact");
            setRun((r) => !r);
            setN(0);
          }}
          className="h-14 w-full rounded-full bg-white/15 text-[17px] font-bold backdrop-blur"
        >
          {run ? "그만하기" : `${min}분 시작`}
        </motion.button>
      </div>
    </motion.div>
  );
}

/* ───────────── 요리: 단계 카드를 넘기고, 단계마다 타이머 ───────────── */

const STEPS = [
  { t: "재료 준비", d: "김치 한 컵, 돼지고기 150g, 두부 반 모를 한입 크기로 썰어요.", sec: 0 },
  { t: "고기 볶기", d: "냄비에 기름을 두르고 고기를 중불에 볶아요.", sec: 180 },
  { t: "김치 넣기", d: "김치를 넣고 함께 볶다가 물 두 컵을 부어요.", sec: 300 },
  { t: "끓이기", d: "두부를 넣고 뚜껑을 덮어 끓여요.", sec: 600 },
];

export function CookSteps() {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = setTimeout(() => {
      if (left === 1) haptic("heavyImpact");
      setLeft((x) => (x ?? 1) - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);
  const s = STEPS[at];
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#FFFAF3]">
      <div className="px-4 pt-2">
        <div className="text-[13px] font-semibold text-black/45">김치찌개 · 2인분 · 25분</div>
        <div className="mt-2 flex gap-1">
          {STEPS.map((_, j) => (
            <motion.span key={j} className="h-1.5 flex-1 rounded-full" animate={{ background: j <= at ? "#F76707" : "#FFE8CC" }} />
          ))}
        </div>
      </div>
      <XRay label="StepCards" className="mt-4 block">
        <div
          ref={box}
          onScroll={() => {
            const el = box.current;
            if (!el) return;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== at) {
              haptic("selectionClick");
              setAt(i);
              setLeft(null);
            }
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        >
          {STEPS.map((x, j) => (
            <div key={x.t} className="w-full shrink-0 snap-center px-4">
              <div className="h-[300px] rounded-[24px] bg-white p-6 shadow-[0_6px_24px_rgba(0,0,0,.06)]">
                <div className="text-[15px] font-bold text-[#F76707]">{j + 1}단계</div>
                <div className="mt-1 text-[26px] font-extrabold">{x.t}</div>
                <div className="mt-3 text-[17px] leading-relaxed text-black/65">{x.d}</div>
                <div className="mt-6 h-24 rounded-[16px]" style={{ background: grad("#FFD8A8", "#F76707", 150) }} />
              </div>
            </div>
          ))}
        </div>
      </XRay>
      <div className="mt-auto px-4 pb-4">
        {s.sec > 0 ? (
          <div className="flex items-center gap-4 rounded-[20px] bg-white p-4">
            <XRay label="ProgressRing">
              <ProgressRing progress={left === null ? 1 : left / s.sec} size={64} stroke={7} color="#F76707" label="타이머">
                <span className="text-[13px] font-bold tabular-nums">{clock(left ?? s.sec)}</span>
              </ProgressRing>
            </XRay>
            <div className="flex-1 text-[15px] font-semibold">{left === 0 ? "다 됐어요! 다음 단계로" : left ? "타이머가 끝나면 진동해요" : `${s.t} 타이머`}</div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                haptic("lightImpact");
                setLeft(left === null ? s.sec : null);
              }}
              className="h-11 rounded-full bg-[#F76707] px-5 font-bold text-white"
            >
              {left === null ? "시작" : "멈춤"}
            </motion.button>
          </div>
        ) : (
          <div className="rounded-[20px] bg-white p-4 text-center text-[14px] text-black/50">옆으로 넘기면 다음 단계</div>
        )}
      </div>
    </div>
  );
}

/* ───────────── 육아: 큰 기록 버튼 한 번, 시간이 바로 흐른다 ───────────── */

const LOGS = [
  { k: "수유", e: "🍼", c: "#FFE3E3" },
  { k: "잠", e: "😴", c: "#E5DBFF" },
  { k: "기저귀", e: "🧷", c: "#D3F9D8" },
  { k: "이유식", e: "🥣", c: "#FFF3BF" },
];

export function BabyLog() {
  const [now, setNow] = useState(0);
  const [items, setItems] = useState([
    { id: 2, k: "잠", at: -95 * 60 },
    { id: 1, k: "수유", at: -133 * 60 },
  ]);
  const n = useRef(3);
  const undo = useUndo();
  useEffect(() => {
    const id = setInterval(() => setNow((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const ago = (s: number) => {
    const d = now - s;
    if (d < 60) return `${d}초 전`;
    const m = Math.floor(d / 60);
    return m < 60 ? `${m}분 전` : `${Math.floor(m / 60)}시간 ${m % 60}분 전`;
  };
  const add = (k: string) => {
    haptic("mediumImpact");
    const id = n.current++;
    setItems((l) => [{ id, k, at: now }, ...l]);
    undo.show(`${k} 기록했어요`, () => setItems((l) => l.filter((x) => x.id !== id)));
  };
  const feeds = items.filter((x) => x.k === "수유").length;
  const lastFeed = items.find((x) => x.k === "수유");
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-20 pt-2 [scrollbar-width:none]">
        <div className="flex items-center gap-3">
          <span className="size-12 rounded-full" style={{ background: grad("#FFD8A8", "#FFA94D") }} />
          <div className="flex-1">
            <div className="text-[19px] font-extrabold">하늘이 · 7개월</div>
            <div className="text-[13px] text-black/50">마지막 수유 {lastFeed ? ago(lastFeed.at) : "-"}</div>
          </div>
          <XRay label="ProgressRing">
            <ProgressRing progress={Math.min(1, feeds / 6)} size={56} stroke={6} color="#FF8787" label={`수유 ${feeds}/6`}>
              <span className="text-[12px] font-bold">{feeds}/6</span>
            </ProgressRing>
          </XRay>
        </div>
        <XRay label="BigLogButtons" className="mt-5 block">
          <div className="grid grid-cols-2 gap-3">
            {LOGS.map((l) => (
              <motion.button key={l.k} type="button" whileTap={{ scale: 0.93 }} onClick={() => add(l.k)} className="h-[104px] rounded-[22px] text-center" style={{ background: l.c }}>
                <span className="block text-[34px]">{l.e}</span>
                <span className="block text-[16px] font-bold">{l.k}</span>
              </motion.button>
            ))}
          </div>
        </XRay>
        <div className="mt-6 text-[15px] font-bold">오늘 기록</div>
        <ul className="mt-2">
          <AnimatePresence initial={false}>
            {items.map((it) => (
              <motion.li key={it.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 border-b border-black/5 py-3">
                <span className="text-[22px]">{LOGS.find((l) => l.k === it.k)?.e}</span>
                <span className="flex-1 text-[15px] font-semibold">{it.k}</span>
                <span className="text-[13px] tabular-nums text-black/45">{ago(it.at)}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      <UndoSnackbar state={undo} />
    </div>
  );
}

/* ───────────── 돌봄: 선생님이 오는 단계 + 돌봄 일지 ───────────── */

export function CareJournal() {
  const [step, setStep] = useState(1);
  const [thanks, setThanks] = useState<number[]>([]);
  useEffect(() => {
    if (step >= 3) return;
    const id = setTimeout(() => {
      haptic("lightImpact");
      setStep((s) => s + 1);
    }, 3500);
    return () => clearTimeout(id);
  }, [step]);
  const NOTES = [
    { t: "10:20", d: "산책 30분 다녀왔어요. 오늘은 기분이 좋으셨어요.", c: ["#B2F2BB", "#2F9E44"] },
    { t: "12:00", d: "점심 죽 한 그릇 다 드셨어요.", c: ["#FFEC99", "#F59F00"] },
    { t: "14:30", d: "약 드시고 낮잠 주무시는 중이에요.", c: ["#D0BFFF", "#7048E8"] },
  ];
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#F8F9FA] px-4 pb-6 pt-2 [scrollbar-width:none]">
      <div className="rounded-[20px] bg-white p-4">
        <div className="flex items-center gap-3">
          <span className="size-11 rounded-full" style={{ background: grad("#A5D8FF", "#1C7ED6") }} />
          <div>
            <div className="text-[16px] font-bold">김온기 선생님</div>
            <div className="text-[13px] text-black/50">어머니 방문 돌봄 · 10:00 ~ 16:00</div>
          </div>
        </div>
        <div className="mt-4">
          <XRay label="LiveTracker">
            <LiveTracker steps={["출발", "도착", "돌봄 중", "마침"]} current={step} color="#1C7ED6" />
          </XRay>
        </div>
      </div>
      <div className="mb-2 mt-5 text-[15px] font-bold">오늘 돌봄 일지</div>
      <XRay label="CareTimeline">
        <div className="space-y-3">
          {NOTES.slice(0, step >= 2 ? 3 : 1).map((x, j) => (
            <motion.div key={x.t} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[18px] bg-white">
              <DoubleTapLike liked={thanks.includes(j)} onChange={(v) => setThanks((l) => (v ? [...l, j] : l.filter((k) => k !== j)))} label="고마워요">
                <div className="h-[120px]" style={{ background: grad(x.c[0], x.c[1], 160) }} />
              </DoubleTapLike>
              <div className="p-3">
                <div className="text-[12px] font-semibold text-black/40">{x.t}</div>
                <div className="text-[15px]">{x.d}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </XRay>
      <p className="mt-3 text-center text-[12px] text-black/35">사진을 두 번 누르면 고마움을 전해요</p>
    </div>
  );
}

/* ───────────── 반려동물: 아이 사진 머리가 내리면 작아지고, 다시 살 것 순서 바꾸기 ───────────── */

export function PetHome() {
  const box = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: box });
  const h = useTransform(scrollY, [0, 160], [240, 80]);
  const size = useTransform(scrollY, [0, 160], [96, 44]);
  const title = useTransform(scrollY, [0, 160], [24, 18]);
  const [list, setList] = useState(["연어 사료 2kg", "관절 간식", "배변 패드 100매", "장난감 쥐"]);
  const [walk, setWalk] = useState(23);
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto bg-[#FFF9F0] [scrollbar-width:none]">
      <XRay label="CollapsingHeader">
        <motion.div className="sticky top-0 z-10 flex items-end gap-3 px-4 pb-3" style={{ height: h, background: grad("#FFD8A8", "#FFF9F0", 180) }}>
          <motion.span className="shrink-0 rounded-full border-4 border-white" style={{ width: size, height: size, background: grad("#E8A87C", "#A0522D") }} />
          <div className="pb-1">
            <motion.div className="font-extrabold" style={{ fontSize: title }}>
              보리
            </motion.div>
            <div className="text-[13px] text-black/50">말티푸 · 3살 · 4.2kg</div>
          </div>
        </motion.div>
      </XRay>
      <div className="space-y-4 px-4 pb-8 pt-3">
        <div className="flex items-center gap-4 rounded-[20px] bg-white p-4">
          <XRay label="ProgressRing">
            <ProgressRing progress={walk / 40} size={78} stroke={9} color="#FD7E14" label={`산책 ${walk}분`}>
              <span className="text-[14px] font-extrabold">{walk}분</span>
            </ProgressRing>
          </XRay>
          <div className="flex-1">
            <div className="text-[16px] font-bold">오늘 산책 40분 목표</div>
            <button
              type="button"
              onClick={() => {
                haptic("lightImpact");
                setWalk((w) => Math.min(40, w + 5));
              }}
              className="mt-2 rounded-full bg-[#FFF4E6] px-3 py-1.5 text-[13px] font-bold text-[#E8590C]"
            >
              +5분 기록
            </button>
          </div>
        </div>
        <div>
          <div className="mb-2 text-[15px] font-bold">다시 살 것 · 끌어서 순서 바꾸기</div>
          <XRay label="ReorderList">
            <ReorderList
              items={list}
              keyOf={(x) => x}
              labelOf={(x) => x}
              onReorder={(a, b) => setList((l) => moveItem(l, a, b))}
              renderItem={(x, j, handle) => (
                <div className="flex items-center gap-3 rounded-[16px] bg-white px-4 py-3">
                  <span className="text-[13px] font-bold text-[#FD7E14]">{j + 1}</span>
                  <span className="flex-1 text-[15px] font-semibold">{x}</span>
                  <span className="text-black/35">{handle}</span>
                </div>
              )}
            />
          </XRay>
        </div>
        <div className="h-40" />
      </div>
    </div>
  );
}
