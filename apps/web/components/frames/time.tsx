"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { XRay } from "@/components/phone";
import { LiveTracker } from "@/components/motions/live-tracker";
import { ProgressRing } from "@/components/motions/progress-ring";
import { PullRing, usePullRefresh } from "@/components/motions/rubber-band-refresh";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { StreamingText } from "@/components/motions/streaming-text";
import { SwipeActionRow } from "@/components/motions/swipe-action-row";
import { UndoSnackbar, useUndo } from "@/components/motions/undo-snackbar";
import { WheelPicker } from "@/components/motions/wheel-picker";

const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

/* ───────────── 일정: 블록을 끌어 시간 옮기기, 달 ↔ 주 보기 ───────────── */

type Ev = { id: number; t: string; start: number; len: number; c: string };
const HOUR = 52;
const FROM = 8 * 60;

function Block({ ev, onMove, onMenu }: { ev: Ev; onMove: (start: number) => void; onMenu: () => void }) {
  const spring = useSpring();
  const y = useMotionValue(((ev.start - FROM) / 60) * HOUR);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState(ev.start);
  const d = useRef<{ y0: number; v0: number; t: ReturnType<typeof setTimeout> | null; moved: boolean; last: number } | null>(null);
  useEffect(() => {
    if (!d.current) animate(y, ((ev.start - FROM) / 60) * HOUR, spring);
    // 놓은 뒤 새 시간에 맞춘다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev.start]);
  const snap = (px: number) => Math.round(((px / HOUR) * 60) / 15) * 15 + FROM;
  return (
    <motion.div
      className="absolute left-12 right-2 cursor-grab touch-none rounded-[10px] px-2.5 py-1.5 text-white"
      style={{ y, height: (ev.len / 60) * HOUR - 3, background: ev.c, zIndex: drag ? 5 : 1 }}
      animate={{ scale: drag ? 1.03 : 1, boxShadow: drag ? "0 10px 24px rgba(0,0,0,.25)" : "0 0 0 rgba(0,0,0,0)" }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        const t = setTimeout(() => {
          if (d.current && !d.current.moved) {
            haptic("mediumImpact");
            onMenu();
            d.current = null;
          }
        }, 550);
        d.current = { y0: e.clientY, v0: y.get(), t, moved: false, last: ev.start };
      }}
      onPointerMove={(e) => {
        const s = d.current;
        if (!s) return;
        if (!s.moved && Math.abs(e.clientY - s.y0) > 5) {
          s.moved = true;
          if (s.t) clearTimeout(s.t);
          setDrag(true);
          haptic("lightImpact");
        }
        if (!s.moved) return;
        const v = Math.max(0, Math.min(12 * HOUR - (ev.len / 60) * HOUR, s.v0 + e.clientY - s.y0));
        y.set(v);
        const st = snap(v);
        if (st !== s.last) {
          haptic("selectionClick");
          s.last = st;
          setPreview(st);
        }
      }}
      onPointerUp={() => {
        const s = d.current;
        d.current = null;
        if (s?.t) clearTimeout(s.t);
        setDrag(false);
        if (s?.moved) {
          const st = snap(y.get());
          animate(y, ((st - FROM) / 60) * HOUR, spring);
          onMove(st);
        }
      }}
      role="button"
      aria-label={`${ev.t} ${hm(ev.start)}부터, 위아래로 끌어 시간 옮기기`}
    >
      <div className="text-[13px] font-bold leading-tight">{ev.t}</div>
      <div className="text-[11px] opacity-85 tabular-nums">
        {hm(drag ? preview : ev.start)} – {hm((drag ? preview : ev.start) + ev.len)}
      </div>
    </motion.div>
  );
}

export function CalendarDay() {
  const [month, setMonth] = useState(true);
  const [day, setDay] = useState(18);
  const [evs, setEvs] = useState<Ev[]>([
    { id: 1, t: "팀 회의", start: 9 * 60 + 30, len: 60, c: "#4263EB" },
    { id: 2, t: "점심 약속", start: 12 * 60, len: 90, c: "#F76707" },
    { id: 3, t: "치과", start: 15 * 60 + 15, len: 45, c: "#0CA678" },
  ]);
  const [menu, setMenu] = useState<number | null>(null);
  const undo = useUndo();
  const first = 2; // 이달 1일의 요일
  const days = Array.from({ length: 35 }, (_, j) => j - first + 1);
  const week = Math.floor((day + first - 1) / 7);
  const shown = month ? days : days.slice(week * 7, week * 7 + 7);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="flex items-center justify-between px-4 pt-1">
        <div className="text-[22px] font-extrabold">12월</div>
        <XRay label="MonthWeekMorph">
          <div className="flex rounded-full bg-[#F1F3F5] p-1 text-[13px] font-bold">
            {["달", "주"].map((t, j) => (
              <button
                key={t}
                type="button"
                aria-pressed={month === (j === 0)}
                onClick={() => {
                  haptic("selectionClick");
                  setMonth(j === 0);
                }}
                className={`relative rounded-full px-3.5 py-1 ${month === (j === 0) ? "text-white" : "text-black/45"}`}
              >
                {month === (j === 0) && <motion.span layoutId="mw" className="absolute inset-0 rounded-full bg-[#191F28]" />}
                <span className="relative">{t}</span>
              </button>
            ))}
          </div>
        </XRay>
      </div>
      <div className="mt-2 grid grid-cols-7 px-3 text-center text-[11px] font-semibold text-black/40">
        {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <motion.div layout className="grid grid-cols-7 gap-y-1 overflow-hidden px-3 pb-2 text-center" transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        {shown.map((d) => (
          <motion.button
            layout
            key={d}
            type="button"
            disabled={d < 1 || d > 31}
            onClick={() => {
              haptic("selectionClick");
              setDay(d);
            }}
            className="mx-auto grid size-9 place-items-center rounded-full text-[14px] font-semibold"
            style={{ background: d === day ? "#191F28" : "transparent", color: d === day ? "#fff" : d < 1 || d > 31 ? "transparent" : undefined }}
          >
            {d}
            {[5, 12, 18, 24].includes(d) && d !== day && <span className="-mt-2 size-1 rounded-full bg-[#4263EB]" />}
          </motion.button>
        ))}
      </motion.div>
      <XRay label="DragToReschedule" className="block min-h-0 flex-1">
        <div className="h-full overflow-y-auto border-t border-black/5 [scrollbar-width:none]">
          <div className="relative" style={{ height: 12 * HOUR + 12 }}>
            {Array.from({ length: 13 }, (_, j) => (
              <div key={j} className="absolute inset-x-0 flex items-start gap-2 px-2" style={{ top: j * HOUR }}>
                <span className="w-9 -translate-y-2 text-right text-[11px] text-black/35">{j + 8}시</span>
                <span className="mt-0 h-px flex-1 bg-black/[.06]" />
              </div>
            ))}
            {evs.map((ev) => (
              <Block key={ev.id} ev={ev} onMove={(st) => setEvs((l) => l.map((x) => (x.id === ev.id ? { ...x, start: st } : x)))} onMenu={() => setMenu(ev.id)} />
            ))}
          </div>
        </div>
      </XRay>
      <AnimatePresence>
        {menu !== null && (
          <>
            <motion.div className="absolute inset-0 z-20 bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(null)} />
            <motion.div className="absolute inset-x-8 top-1/3 z-30 overflow-hidden rounded-[16px] bg-white" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }}>
              {[
                { t: "하루 뒤로", f: () => {} },
                { t: "복제", f: () => setEvs((l) => [...l, { ...l.find((x) => x.id === menu)!, id: Math.max(...l.map((x) => x.id)) + 1, start: l.find((x) => x.id === menu)!.start + 120 }]) },
                {
                  t: "삭제",
                  f: () => {
                    const gone = evs.find((x) => x.id === menu)!;
                    setEvs((l) => l.filter((x) => x.id !== menu));
                    undo.show(`${gone.t} 지웠어요`, () => setEvs((l) => [...l, gone]));
                  },
                },
              ].map((a) => (
                <button
                  key={a.t}
                  type="button"
                  onClick={() => {
                    haptic("lightImpact");
                    a.f();
                    setMenu(null);
                  }}
                  className={`block w-full border-b border-black/5 px-5 py-3.5 text-left text-[16px] font-semibold ${a.t === "삭제" ? "text-[#E03131]" : ""}`}
                >
                  {a.t}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <UndoSnackbar state={undo} />
    </div>
  );
}

/* ───────────── 예약·집안일: 고르기 → 날짜 칩·시간 칩 → 확정 → 진행 ───────────── */

const BOOK = {
  예약: {
    title: "머리 하러 가기",
    color: "#7048E8",
    services: [
      { n: "커트", d: "40분 · 25,000원" },
      { n: "펌", d: "2시간 · 89,000원" },
      { n: "염색", d: "1시간 30분 · 70,000원" },
    ],
    wheel: { label: "인원", items: ["1명", "2명", "3명"] },
    steps: ["예약 확정", "방문 하루 전 알림", "방문", "완료"],
  },
  집안일: {
    title: "집 청소 맡기기",
    color: "#0CA678",
    services: [
      { n: "기본 청소", d: "3시간 · 45,000원" },
      { n: "꼼꼼 청소", d: "5시간 · 75,000원" },
      { n: "이사 청소", d: "8시간 · 160,000원" },
    ],
    wheel: { label: "평수", items: ["10평대", "20평대", "30평대", "40평대"] },
    steps: ["예약 확정", "매니저 배정", "방문 중", "완료"],
  },
};

export function BookingFlow({ id }: { id: string }) {
  const cfg = BOOK[id as keyof typeof BOOK] ?? BOOK.예약;
  const reduce = useReducedMotion();
  const [svc, setSvc] = useState<number | null>(null);
  const [date, setDate] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [wheel, setWheel] = useState(0);
  const [step, setStep] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const DATES = Array.from({ length: 10 }, (_, j) => ({ d: 18 + j, w: ["목", "금", "토", "일", "월", "화", "수"][j % 7], full: j === 2 }));
  const TIMES = ["10:00", "11:00", "13:00", "14:30", "16:00", "17:30"];
  const open = (t: string) => date !== null && (date + t.length + Number(t.slice(0, 2))) % 3 !== 0;
  const stage = svc === null ? 0 : !time ? 1 : 2;
  const confirm = () => {
    haptic("heavyImpact");
    setStep(0);
    [1, 2].forEach((s, j) => timers.current.push(setTimeout(() => (haptic("lightImpact"), setStep(s)), 1800 * (j + 1))));
  };
  if (step >= 0)
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-white px-5 pt-6">
        <motion.div className="mx-auto grid size-20 place-items-center rounded-full text-[36px] text-white" style={{ background: cfg.color }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 14 }}>
          ✓
        </motion.div>
        <div className="mt-4 text-center text-[24px] font-extrabold">예약했어요</div>
        <div className="mt-1 text-center text-[15px] text-black/55">
          12월 {date}일 {time} · {cfg.services[svc!].n} · {cfg.wheel.items[wheel]}
        </div>
        <div className="mt-8">
          <XRay label="LiveTracker">
            <LiveTracker steps={cfg.steps} current={step} color={cfg.color} />
          </XRay>
        </div>
        <button
          type="button"
          onClick={() => {
            setStep(-1);
            setSvc(null);
            setDate(null);
            setTime(null);
          }}
          className="mb-4 mt-auto h-12 rounded-[14px] bg-[#F2F4F6] font-bold text-black/60"
        >
          새로 예약하기
        </button>
      </div>
    );
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="px-5 pt-1">
        <div className="text-[22px] font-extrabold">{cfg.title}</div>
        <XRay label="StepWizard">
          <div className="mt-2 flex gap-1">
            {[0, 1, 2].map((j) => (
              <motion.span key={j} className="h-1.5 flex-1 rounded-full" animate={{ background: j <= stage ? cfg.color : "#E9ECEF" }} />
            ))}
          </div>
        </XRay>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-28 pt-4 [scrollbar-width:none]">
        <div className="text-[15px] font-bold">무엇을 할까요?</div>
        <div className="mt-2 space-y-2">
          {cfg.services.map((s, j) => (
            <motion.button
              key={s.n}
              type="button"
              whileTap={{ scale: 0.98 }}
              aria-pressed={svc === j}
              onClick={() => {
                haptic("selectionClick");
                setSvc(j);
              }}
              className="flex w-full items-center justify-between rounded-[14px] border-2 px-4 py-3 text-left"
              style={{ borderColor: svc === j ? cfg.color : "rgba(0,0,0,.07)" }}
            >
              <span>
                <span className="block text-[16px] font-bold">{s.n}</span>
                <span className="block text-[13px] text-black/50">{s.d}</span>
              </span>
              <motion.span className="grid size-6 place-items-center rounded-full text-[12px] text-white" animate={{ background: svc === j ? cfg.color : "#E9ECEF", scale: svc === j ? [1, 1.3, 1] : 1 }}>
                ✓
              </motion.span>
            </motion.button>
          ))}
        </div>
        <AnimatePresence>
          {svc !== null && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.3 }}>
              <div className="mt-6 text-[15px] font-bold">{cfg.wheel.label}</div>
              <XRay label="WheelPicker">
                <WheelPicker columns={[cfg.wheel.items]} labels={[cfg.wheel.label]} onChange={([v]) => setWheel(v)} visible={3} />
              </XRay>
              <div className="mt-5 text-[15px] font-bold">날짜</div>
              <XRay label="DateChips">
                <div className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                  {DATES.map((x) => (
                    <motion.button
                      key={x.d}
                      type="button"
                      disabled={x.full}
                      whileTap={{ scale: 0.92 }}
                      aria-pressed={date === x.d}
                      onClick={() => {
                        haptic("selectionClick");
                        setDate(x.d);
                        setTime(null);
                      }}
                      className="w-[52px] shrink-0 rounded-[14px] py-2 text-center disabled:opacity-30"
                      style={{ background: date === x.d ? cfg.color : "#F1F3F5", color: date === x.d ? "#fff" : undefined }}
                    >
                      <span className="block text-[11px] opacity-70">{x.w}</span>
                      <span className="block text-[17px] font-bold">{x.d}</span>
                    </motion.button>
                  ))}
                </div>
              </XRay>
              {date !== null && (
                <>
                  <div className="mt-5 text-[15px] font-bold">시간</div>
                  <XRay label="TimeChips">
                    <motion.div className="mt-2 grid grid-cols-3 gap-2" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.04 } } }}>
                      {TIMES.map((t) => {
                        const ok = open(t);
                        return (
                          <motion.button
                            key={t}
                            type="button"
                            variants={{ h: { opacity: 0, y: 8 }, s: { opacity: 1, y: 0 } }}
                            disabled={!ok}
                            aria-pressed={time === t}
                            onClick={() => {
                              haptic("lightImpact");
                              setTime(t);
                            }}
                            className="h-11 rounded-[12px] border text-[15px] font-semibold disabled:line-through disabled:opacity-30"
                            style={{ borderColor: time === t ? cfg.color : "rgba(0,0,0,.1)", background: time === t ? `${cfg.color}14` : "#fff", color: time === t ? cfg.color : undefined }}
                          >
                            {t}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </XRay>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-0 bottom-0 border-t border-black/5 bg-white px-4 pb-3 pt-3">
        <motion.button
          type="button"
          disabled={!time}
          onClick={confirm}
          animate={{ background: time ? cfg.color : "#D1D6DB", scale: time ? [1, 1.03, 1] : 1 }}
          className="h-14 w-full rounded-[16px] text-[17px] font-bold text-white"
        >
          {time ? `12월 ${date}일 ${time} 예약하기` : "날짜와 시간을 골라 주세요"}
        </motion.button>
      </div>
    </div>
  );
}

/* ───────────── 근태: 밀어서 출근, 상태와 링이 그 자리에서 바뀐다 ───────────── */

export function ClockInOut() {
  const [state, setState] = useState<"before" | "working" | "done">("before");
  const [worked, setWorked] = useState(0);
  const [now, setNow] = useState({ h: 8, m: 57, s: 12 });
  useEffect(() => {
    const id = setInterval(() => {
      setNow((t) => {
        const s = (t.s + 1) % 60;
        const m = s === 0 ? (t.m + 1) % 60 : t.m;
        return { h: s === 0 && m === 0 ? t.h + 1 : t.h, m, s };
      });
      if (state === "working") setWorked((w) => w + 12);
    }, 1000);
    return () => clearInterval(id);
  }, [state]);
  const C = { before: "#868E96", working: "#12B886", done: "#4263EB" }[state];
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white px-5 pt-2">
      <div className="text-[15px] font-semibold text-black/45">12월 18일 목요일 · 본사</div>
      <XRay label="StatusMorph" className="mt-6 block">
        <div className="relative mx-auto grid size-[230px] place-items-center">
          <ProgressRing progress={Math.min(1, worked / (8 * 3600))} size={230} stroke={14} color={C} label="오늘 근무 시간">
            <span />
          </ProgressRing>
          <div className="absolute text-center">
            <div className="text-[44px] font-extrabold tabular-nums">
              {String(now.h).padStart(2, "0")}:{String(now.m).padStart(2, "0")}
              <span className="text-[20px] text-black/35">:{String(now.s).padStart(2, "0")}</span>
            </div>
            <motion.div key={state} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 20 }} className="mx-auto mt-1 w-fit rounded-full px-3 py-1 text-[14px] font-bold text-white" style={{ background: C }}>
              {{ before: "출근 전", working: `근무 중 · ${Math.floor(worked / 3600)}시간 ${Math.floor((worked % 3600) / 60)}분`, done: "퇴근했어요" }[state]}
            </motion.div>
          </div>
        </div>
      </XRay>
      <div className="mt-8 grid grid-cols-5 items-end gap-2">
        {[8.2, 9.1, 7.8, 8.5].map((h, j) => (
          <div key={j} className="text-center">
            <motion.div className="mx-auto w-6 rounded-t-[6px] bg-[#DEE2E6]" initial={{ height: 0 }} animate={{ height: h * 9 }} />
            <div className="mt-1 text-[11px] text-black/40">{["월", "화", "수", "목"][j]}</div>
          </div>
        ))}
        <div className="text-center">
          <motion.div className="mx-auto w-6 rounded-t-[6px]" style={{ background: C }} animate={{ height: Math.max(4, (worked / 3600) * 9) }} />
          <div className="mt-1 text-[11px] font-bold">오늘</div>
        </div>
      </div>
      <div className="mb-5 mt-auto">
        <XRay label="SlideToAct">
          {state === "done" ? (
            <button type="button" onClick={() => setState("before")} className="h-14 w-full rounded-full bg-[#F1F3F5] text-[15px] font-bold text-black/50">
              내일 또 만나요
            </button>
          ) : (
            <SlideToAct
              key={state}
              label={state === "before" ? "밀어서 출근하기" : "밀어서 퇴근하기"}
              doneLabel={state === "before" ? "출근 완료" : "퇴근 완료"}
              onComplete={() => {
                setState((s) => (s === "before" ? "working" : "done"));
                if (state === "before") setWorked(2 * 3600 + 13 * 60);
              }}
            />
          )}
        </XRay>
      </div>
    </div>
  );
}

/* ───────────── 할 일: 튀는 체크, 밀어서 미루기·지우기, 되돌리기 ───────────── */

type Todo = { id: number; t: string; done: boolean; tag: string };

export function TodoList() {
  const [list, setList] = useState<Todo[]>([
    { id: 1, t: "장보기 목록 정리", done: false, tag: "집" },
    { id: 2, t: "보고서 초안 보내기", done: false, tag: "일" },
    { id: 3, t: "운동 30분", done: true, tag: "나" },
    { id: 4, t: "엄마한테 전화", done: false, tag: "나" },
    { id: 5, t: "택배 반품 접수", done: false, tag: "집" },
  ]);
  const [text, setText] = useState("");
  const n = useRef(10);
  const undo = useUndo();
  const left = list.filter((x) => !x.done).length;
  const remove = (x: Todo, why: string) => {
    const at = list.findIndex((y) => y.id === x.id);
    setList((l) => l.filter((y) => y.id !== x.id));
    undo.show(`${x.t} ${why}`, () => setList((l) => [...l.slice(0, at), x, ...l.slice(at)]));
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="px-4 pt-1">
        <div className="text-[24px] font-extrabold">오늘</div>
        <div className="text-[14px] text-black/45">{left ? `${left}개 남았어요` : "다 끝냈어요 🎉"}</div>
      </div>
      <form
        className="mx-4 mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          haptic("lightImpact");
          setList((l) => [{ id: n.current++, t: text.trim(), done: false, tag: "나" }, ...l]);
          setText("");
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="할 일 추가" className="h-11 flex-1 rounded-[12px] bg-[#F1F3F5] px-3 text-[15px] outline-none" />
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto pb-20 pt-3 [scrollbar-width:none]">
        <XRay label="SwipeActionRow">
          <ul>
            <AnimatePresence initial={false}>
              {list.map((x) => (
                <motion.li key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                  <SwipeActionRow
                    label={x.t}
                    actions={[
                      { label: "내일", color: "#F59F00", icon: "→", onAction: () => remove(x, "내일로 미뤘어요") },
                      { label: "삭제", color: "#F03E3E", icon: "✕", onAction: () => remove(x, "지웠어요") },
                    ]}
                  >
                    <div className="flex items-center gap-3 bg-white px-4 py-3.5">
                      <XRay label="SpringCheck">
                        <motion.button
                          type="button"
                          aria-pressed={x.done}
                          aria-label={`${x.t} ${x.done ? "끝남" : "끝내기"}`}
                          whileTap={{ scale: 0.8 }}
                          onClick={() => {
                            haptic(x.done ? "selectionClick" : "mediumImpact");
                            setList((l) => l.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)));
                          }}
                          className="grid size-7 place-items-center rounded-full border-2 text-[13px] font-bold text-white"
                          animate={{ background: x.done ? "#4263EB" : "#fff", borderColor: x.done ? "#4263EB" : "#CED4DA", scale: x.done ? [1, 1.3, 1] : 1 }}
                          transition={{ duration: 0.3 }}
                        >
                          {x.done && "✓"}
                        </motion.button>
                      </XRay>
                      <span className="flex-1 text-[16px]">
                        <span className={`relative inline-block ${x.done ? "text-black/35" : ""}`}>
                          {x.t}
                          <motion.span className="absolute left-0 top-1/2 h-[2px] bg-black/30" initial={false} animate={{ width: x.done ? "100%" : "0%" }} transition={{ duration: 0.25 }} />
                        </span>
                      </span>
                      <span className="rounded-full bg-[#F1F3F5] px-2 py-0.5 text-[11px] font-semibold text-black/50">{x.tag}</span>
                    </div>
                  </SwipeActionRow>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </XRay>
        <p className="mt-3 text-center text-[12px] text-black/30">왼쪽으로 밀면 내일로 미루거나 지워요</p>
      </div>
      <UndoSnackbar state={undo} />
    </div>
  );
}

/* ───────────── 일기: 기분을 고르면 배경이 그 색으로, 달력에 기분 색이 남는다 ───────────── */

const MOODS = [
  { e: "😄", n: "아주 좋음", c: "#FFE066" },
  { e: "🙂", n: "좋음", c: "#B2F2BB" },
  { e: "😐", n: "보통", c: "#DEE2E6" },
  { e: "😢", n: "슬픔", c: "#A5D8FF" },
  { e: "😠", n: "화남", c: "#FFA8A8" },
];

export function DiaryMood() {
  const [mood, setMood] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const past: Record<number, number> = { 2: 1, 3: 0, 5: 2, 6: 1, 8: 3, 9: 1, 11: 0, 12: 0, 14: 4, 15: 2, 16: 1, 17: 0 };
  const bg = mood === null ? "#FFFFFF" : MOODS[mood].c;
  return (
    <motion.div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-5 pt-2 [scrollbar-width:none]" animate={{ background: `linear-gradient(180deg, ${bg} 0%, #ffffff 70%)` }} transition={{ duration: 0.6 }}>
      <div className="text-[15px] font-semibold text-black/45">12월 18일 목요일</div>
      <div className="text-[24px] font-extrabold">오늘 기분은 어땠어요?</div>
      <XRay label="MoodPicker" className="mt-4 block">
        <div className="flex justify-between">
          {MOODS.map((m, j) => (
            <motion.button
              key={m.n}
              type="button"
              aria-pressed={mood === j}
              aria-label={m.n}
              whileTap={{ scale: 0.85 }}
              onClick={() => {
                haptic("selectionClick");
                setMood(j);
              }}
              className="grid size-[56px] place-items-center rounded-full text-[30px]"
              animate={{ scale: mood === j ? 1.18 : mood === null ? 1 : 0.9, opacity: mood === null || mood === j ? 1 : 0.45, background: mood === j ? "#fff" : "rgba(255,255,255,0)" }}
            >
              {m.e}
            </motion.button>
          ))}
        </div>
      </XRay>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="오늘 있었던 일을 한 줄만 적어 봐요"
        className="mt-5 h-[110px] resize-none rounded-[16px] bg-white/80 p-4 text-[16px] leading-relaxed shadow-[0_2px_10px_rgba(0,0,0,.05)] outline-none"
      />
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        disabled={mood === null}
        onClick={() => {
          haptic("mediumImpact");
          setSaved(true);
        }}
        className="mt-3 h-12 rounded-[14px] bg-[#191F28] text-[16px] font-bold text-white disabled:opacity-30"
      >
        저장하기
      </motion.button>
      {saved && mood !== null && (
        <div className="mt-3 rounded-[14px] bg-white/80 p-3 text-[14px] text-black/65">
          <XRay label="StreamingText">
            <StreamingText text={`${MOODS[mood].n} 하루를 기록했어요. 이번 주는 좋은 날이 4일이었어요. 내일도 오늘처럼 한 줄 남겨 봐요.`} charsPerSecond={30} />
          </XRay>
        </div>
      )}
      <XRay label="MoodCalendar" className="mt-5 block">
        <div className="rounded-[18px] bg-white/80 p-3">
          <div className="mb-2 text-[13px] font-bold text-black/50">12월 기분</div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 21 }, (_, j) => j + 1).map((d) => {
              const m = d === 18 && saved ? mood : past[d];
              return (
                <motion.span
                  key={d}
                  className="grid aspect-square place-items-center rounded-[8px] text-[11px] font-semibold"
                  initial={false}
                  animate={{ background: m !== undefined && m !== null ? MOODS[m].c : "#F1F3F5", scale: d === 18 && saved ? [1, 1.3, 1] : 1 }}
                >
                  {d}
                </motion.span>
              );
            })}
          </div>
        </div>
      </XRay>
    </motion.div>
  );
}

/* ───────────── 날씨: 시간 곡선을 훑으면 하늘이 그 시간으로 바뀐다 ───────────── */

const HOURS = Array.from({ length: 13 }, (_, j) => j * 2);
const TEMPS = [2, 1, 0, 1, 4, 7, 9, 10, 8, 6, 4, 3, 2];
const SKY = (h: number) =>
  h < 5 ? ["#0B1026", "#1B2A4E"] : h < 7 ? ["#F59F00", "#5C7CFA"] : h < 17 ? ["#4A90D9", "#A5D8FF"] : h < 19 ? ["#F76707", "#7048E8"] : ["#141B3D", "#2C2F6B"];
const ICON = (h: number) => (h < 6 || h >= 19 ? "🌙" : h < 9 ? "🌤️" : h < 15 ? "☀️" : "⛅");

export function WeatherSky() {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(6);
  const [upd, setUpd] = useState("10분 전");
  const { pull, refreshing } = usePullRefresh(box, async () => {
    await new Promise((r) => setTimeout(r, 800));
    setUpd("방금");
  });
  const h = HOURS[at];
  const [a, b] = SKY(h);
  const W = 340;
  const CH = 110;
  const pts = TEMPS.map((t, j) => [(j / (TEMPS.length - 1)) * W, CH - 14 - (t / 12) * (CH - 34)] as const);
  const d = pts.map((p, j) => `${j ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const scrub = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const j = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (TEMPS.length - 1));
    if (j !== at) {
      haptic("selectionClick");
      setAt(j);
    }
  };
  return (
    <motion.div className="relative min-h-0 flex-1 overflow-hidden text-white" animate={{ background: `linear-gradient(180deg, ${a} 0%, ${b} 100%)` }} transition={{ duration: 0.5 }}>
      <div ref={box} className="h-full overflow-y-auto px-5 pt-2 [scrollbar-width:none]">
        <XRay label="RubberBandRefresh">
          <div className="flex justify-center [&_*]:!text-white">
            <PullRing pull={pull} refreshing={refreshing} />
          </div>
        </XRay>
        <motion.div style={{ y: pull }}>
          <div className="text-center">
            <div className="text-[18px] font-semibold">우리 동네</div>
            <motion.div key={at} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-1 text-[88px] font-extralight leading-none tabular-nums">
              {TEMPS[at]}°
            </motion.div>
            <div className="mt-1 text-[16px]">
              {ICON(h)} {h}시 · 최고 10° 최저 0°
            </div>
            <div className="text-[12px] opacity-70">업데이트 {upd} · 아래로 당기면 새로 받아요</div>
          </div>
          <XRay label="ScrubbingChart" className="mt-8 block">
            <div className="rounded-[20px] bg-white/15 p-4 backdrop-blur">
              <div className="text-[13px] font-semibold opacity-80">시간별 · 곡선을 훑어 보세요</div>
              <div
                className="mt-2 touch-none"
                onPointerDown={(e) => {
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  scrub(e);
                }}
                onPointerMove={(e) => e.buttons && scrub(e)}
                role="slider"
                aria-label="시간"
                aria-valuenow={h}
              >
                <svg viewBox={`0 0 ${W} ${CH + 20}`} className="w-full overflow-visible">
                  <path d={`${d} L${W},${CH} L0,${CH} Z`} fill="rgba(255,255,255,.15)" />
                  <path d={d} fill="none" stroke="#fff" strokeWidth={2.5} />
                  <motion.circle r={7} fill="#fff" animate={{ cx: pts[at][0], cy: pts[at][1] }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
                  {HOURS.map((x, j) =>
                    j % 2 === 0 ? (
                      <text key={x} x={pts[j][0]} y={CH + 16} textAnchor="middle" fontSize={11} fill="rgba(255,255,255,.75)">
                        {x}시
                      </text>
                    ) : null,
                  )}
                </svg>
              </div>
            </div>
          </XRay>
          <div className="mt-3 grid grid-cols-2 gap-3 pb-6">
            {[
              ["체감", `${TEMPS[at] - 3}°`],
              ["습도", "48%"],
              ["바람", "3m/s"],
              ["미세먼지", "좋음"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[18px] bg-white/15 p-4 backdrop-blur">
                <div className="text-[12px] opacity-75">{k}</div>
                <div className="text-[22px] font-semibold">{v}</div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

