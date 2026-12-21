"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { XRay } from "@/components/phone";
import { Confetti, type ConfettiHandle } from "@/components/motions/confetti";
import { FlipCard } from "@/components/motions/flip-card";
import { HapticSlider } from "@/components/motions/haptic-slider";
import { HoldCompare } from "@/components/motions/hold-compare";
import { LiveTracker } from "@/components/motions/live-tracker";
import { PinchZoom } from "@/components/motions/pinch-zoom";
import { RollingCounter } from "@/components/motions/rolling-counter";
import { SlideToAct } from "@/components/motions/slide-to-act";
import { SnapCarousel } from "@/components/motions/snap-carousel";
import { ValueFlash } from "@/components/motions/value-flash";
import { WheelPicker } from "@/components/motions/wheel-picker";
import { Chips, Hotspot, PopSheet, grad } from "@/components/frames/kit";

const won = (n: number) => `${n.toLocaleString()}원`;

/** 아래에 떠 있는 장바구니 막대: 개수가 바뀌면 통통 튄다 */
function CartBar({ count, total, label, onTap, note }: { count: number; total: number; label: string; onTap?: () => void; note?: string }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div className="absolute inset-x-3 bottom-3 z-20" initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
          {note && <div className="mb-1.5 w-fit rounded-full bg-[#191F28] px-3 py-1 text-[12px] font-semibold text-white">{note}</div>}
          <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onTap} className="flex h-14 w-full items-center gap-3 rounded-[16px] bg-[#191F28] px-4 text-white shadow-[0_8px_24px_rgba(0,0,0,.25)]">
            <motion.span key={count} className="grid size-7 place-items-center rounded-full bg-white text-[14px] font-extrabold text-[#191F28]" initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 12 }}>
              {count}
            </motion.span>
            <span className="flex-1 text-left text-[16px] font-bold">{label}</span>
            <span className="text-[16px] font-extrabold tabular-nums">
              <RollingCounter value={total} suffix="원" />
            </span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ───────────── 쇼핑: 사진 넘기기 → 옵션 시트 → 밀어서 결제 ───────────── */

const SHOTS = [
  ["#E7E5E4", "#A8A29E"],
  ["#D6D3D1", "#78716C"],
  ["#F5F5F4", "#D6D3D1"],
  ["#E7E5E4", "#57534E"],
];

export function ShopDetail() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto pb-28 [scrollbar-width:none]">
        <XRay label="SnapCarousel">
          <SnapCarousel
            items={SHOTS}
            keyOf={(c) => c.join()}
            height={360}
            radius={0}
            gap={0}
            peek={1}
            label="상품 사진"
            renderItem={(c, j) => (
              <div className="relative h-full w-full" style={{ background: grad(c[0], c[1], 160) }}>
                <div className="absolute left-1/2 top-1/2 h-40 w-32 rounded-[30px_30px_12px_12px] bg-[#44403C]" style={{ transform: `translate(-50%,-50%) rotate(${j * 6 - 8}deg)` }} />
              </div>
            )}
          />
        </XRay>
        <div className="px-5 pt-4">
          <div className="text-[13px] text-black/45">기본 옷장</div>
          <div className="mt-0.5 text-[20px] font-bold">가벼운 울 니트 · 차콜</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[18px] font-extrabold text-[#F04452]">30%</span>
            <span className="text-[22px] font-extrabold">48,300원</span>
          </div>
          <div className="mt-1 text-[13px] text-black/45">★ 4.8 · 후기 1,203개 · 내일 도착</div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[12px] text-black/55">
            {["무료 배송", "무료 반품", "포인트 2%"].map((x) => (
              <div key={x} className="rounded-[12px] bg-[#F7F8FA] py-3 font-semibold">
                {x}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-black/5 bg-white px-4 pb-3 pt-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            haptic("lightImpact");
            setOpen(true);
          }}
          className="h-14 w-full rounded-[16px] bg-[#191F28] text-[17px] font-bold text-white"
        >
          {paid ? "주문 완료 ✓" : "구매하기"}
        </motion.button>
      </div>
      <XRay label="OptionSheet">
        <PopSheet open={open} onClose={() => setOpen(false)} label="옵션 고르기">
          <div className="text-[17px] font-bold">사이즈</div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {["S", "M", "L", "XL"].map((s) => (
              <motion.button
                key={s}
                type="button"
                whileTap={{ scale: 0.92 }}
                aria-pressed={size === s}
                onClick={() => {
                  haptic("selectionClick");
                  setSize(s);
                }}
                className={`h-12 rounded-[12px] border-2 text-[16px] font-bold ${size === s ? "border-[#191F28] bg-[#191F28] text-white" : "border-black/10"}`}
              >
                {s}
              </motion.button>
            ))}
          </div>
          <div className="mt-5">
            <XRay label="SlideToAct">
              {size ? (
                <SlideToAct
                  key={size}
                  label={`밀어서 ${size} 사이즈 결제`}
                  doneLabel="결제 완료"
                  onComplete={() => {
                    setPaid(true);
                    setTimeout(() => setOpen(false), 700);
                  }}
                />
              ) : (
                <div className="grid h-14 place-items-center rounded-full bg-[#F2F4F6] text-[15px] font-semibold text-black/40">사이즈를 먼저 골라 주세요</div>
              )}
            </XRay>
          </div>
        </PopSheet>
      </XRay>
    </div>
  );
}

/* ───────────── 장보기: 담을 때마다 떠 있는 막대가 바뀌고, 마감 시간이 줄어든다 ───────────── */

const GOODS = [
  { name: "유기농 바나나", unit: "1송이", price: 4980, c: ["#FEF08A", "#FACC15"] },
  { name: "제주 당근", unit: "1kg", price: 3480, c: ["#FDBA74", "#EA580C"] },
  { name: "무항생제 달걀", unit: "10구", price: 5980, c: ["#FEF3C7", "#D6D3D1"] },
  { name: "두부 한 모", unit: "300g", price: 1980, c: ["#F5F5F4", "#E7E5E4"] },
  { name: "시금치", unit: "1단", price: 2480, c: ["#86EFAC", "#15803D"] },
  { name: "우유", unit: "900ml", price: 2780, c: ["#E0F2FE", "#7DD3FC"] },
];

export function GroceryList() {
  const [qty, setQty] = useState<number[]>(GOODS.map(() => 0));
  const [grams, setGrams] = useState(600);
  const [beef, setBeef] = useState(false);
  const [left, setLeft] = useState(2 * 3600 + 14 * 60 + 33);
  const [ordered, setOrdered] = useState(0);
  useEffect(() => {
    if (!ordered) return;
    const t = setTimeout(() => setOrdered(0), 2200);
    return () => clearTimeout(t);
  }, [ordered]);
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const add = (j: number, d: number) => {
    haptic(d > 0 ? "lightImpact" : "selectionClick");
    setQty((q) => q.map((v, k) => (k === j ? Math.max(0, v + d) : v)));
  };
  const count = qty.reduce((a, b) => a + b, 0) + (beef ? 1 : 0);
  const total = qty.reduce((s, v, j) => s + v * GOODS[j].price, 0) + (beef ? Math.round((grams / 100) * 6900) : 0);
  const hh = Math.floor(left / 3600);
  const mm = Math.floor((left % 3600) / 60);
  const ss = left % 60;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-28 pt-2 [scrollbar-width:none]">
        <div className="text-[22px] font-extrabold">내일 아침 도착</div>
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5">
          {GOODS.map((g, j) => (
            <div key={g.name}>
              <div className="relative aspect-square rounded-[16px]" style={{ background: grad(g.c[0], g.c[1], 150) }}>
                <div className="absolute bottom-2 right-2">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {qty[j] === 0 ? (
                      <motion.button key="add" type="button" aria-label={`${g.name} 담기`} onClick={() => add(j, 1)} className="grid size-10 place-items-center rounded-full bg-white text-[22px] shadow-md" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6, opacity: 0 }} whileTap={{ scale: 0.85 }}>
                        +
                      </motion.button>
                    ) : (
                      <motion.div key="step" className="flex h-10 items-center gap-1 rounded-full bg-[#191F28] px-1 text-white shadow-md" initial={{ width: 40, opacity: 0 }} animate={{ width: 112, opacity: 1 }} exit={{ width: 40, opacity: 0 }}>
                        <button type="button" aria-label="빼기" onClick={() => add(j, -1)} className="grid size-8 place-items-center text-[18px]">
                          −
                        </button>
                        <motion.span key={qty[j]} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex-1 text-center font-bold tabular-nums">
                          {qty[j]}
                        </motion.span>
                        <button type="button" aria-label="더하기" onClick={() => add(j, 1)} className="grid size-8 place-items-center text-[18px]">
                          +
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <div className="mt-2 text-[14px] font-semibold">{g.name}</div>
              <div className="text-[13px] text-black/45">{g.unit}</div>
              <div className="text-[15px] font-extrabold">{won(g.price)}</div>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-[18px] bg-[#FFF5F5] p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[15px] font-bold">한우 국거리</div>
              <div className="text-[13px] text-black/50">100g 6,900원 · 원하는 만큼</div>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-pressed={beef}
              onClick={() => {
                haptic("lightImpact");
                setBeef((b) => !b);
              }}
              className={`rounded-full px-4 py-2 text-[14px] font-bold ${beef ? "bg-[#191F28] text-white" : "bg-white"}`}
            >
              {beef ? "담음" : "담기"}
            </motion.button>
          </div>
          <div className="mt-3">
            <XRay label="HapticSlider">
              <HapticSlider value={grams} onChange={setGrams} min={300} max={1200} step={100} format={(v) => `${v}g`} label="무게" />
            </XRay>
          </div>
        </div>
      </div>
      <XRay label="FloatingCart">
        <CartBar
          count={count}
          total={total}
          label="주문하기"
          note={`${hh}시간 ${mm}분 ${String(ss).padStart(2, "0")}초 안에 주문하면 내일 아침 도착`}
          onTap={() => {
            haptic("mediumImpact");
            setOrdered(count);
            setQty(GOODS.map(() => 0));
            setBeef(false);
          }}
        />
        <AnimatePresence>
          {ordered > 0 && (
            <motion.div
              className="absolute inset-x-3 bottom-3 z-20 flex h-14 items-center justify-center rounded-[16px] bg-[#2F9E44] text-[16px] font-bold text-white"
              initial={{ y: 90 }}
              animate={{ y: 0 }}
              exit={{ y: 90 }}
            >
              {ordered}개 주문했어요 ✓ 내일 아침에 만나요
            </motion.div>
          )}
        </AnimatePresence>
      </XRay>
    </div>
  );
}

/* ───────────── 주문: 따라오는 분류 탭 → 옵션 시트 → 배달 진행 ───────────── */

const MENU: { cat: string; items: { name: string; price: number; d: string }[] }[] = [
  { cat: "인기", items: [{ name: "바삭 치킨 반반", price: 21000, d: "양념 반 · 후라이드 반" }, { name: "파닭", price: 23000, d: "대파 듬뿍" }] },
  { cat: "치킨", items: [{ name: "후라이드", price: 18000, d: "겉바속촉" }, { name: "간장 치킨", price: 20000, d: "단짠 간장" }, { name: "매운 양념", price: 20000, d: "땀나는 매운맛" }] },
  { cat: "사이드", items: [{ name: "치즈볼 5알", price: 5000, d: "쭉 늘어나는" }, { name: "감자튀김", price: 4000, d: "두껍게" }] },
  { cat: "음료", items: [{ name: "콜라 1.25L", price: 2500, d: "" }, { name: "사이다 1.25L", price: 2500, d: "" }] },
];

export function OrderMenu() {
  const box = useRef<HTMLDivElement>(null);
  const secs = useRef<(HTMLDivElement | null)[]>([]);
  const [cat, setCat] = useState(0);
  // 탭을 눌러 옮기는 동안에는 스크롤이 탭을 바꾸지 않는다 (지나가는 분류에 탭이 흔들리지 않게)
  const jump = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sheet, setSheet] = useState<{ name: string; price: number } | null>(null);
  const [opt, setOpt] = useState(0);
  const [n, setN] = useState(1);
  const [cart, setCart] = useState<{ count: number; total: number }>({ count: 0, total: 0 });
  const [step, setStep] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      if (jump.current) clearTimeout(jump.current);
    };
  }, []);
  const onScroll = () => {
    if (jump.current) {
      clearTimeout(jump.current);
      jump.current = setTimeout(() => (jump.current = null), 150);
      return;
    }
    const el = box.current;
    const top = el?.scrollTop ?? 0;
    let k = 0;
    secs.current.forEach((s, j) => {
      if (s && s.offsetTop - 120 <= top) k = j;
    });
    // 끝까지 내리면 마지막 분류 (마지막 칸이 짧아 위까지 못 올라와도)
    if (el && top >= el.scrollHeight - el.clientHeight - 2) k = secs.current.length - 1;
    if (k !== cat) {
      haptic("selectionClick");
      setCat(k);
    }
  };
  const OPTS = [
    { name: "보통", add: 0 },
    { name: "순살로 변경", add: 2000 },
    { name: "뼈 많이", add: 0 },
  ];
  const order = () => {
    haptic("mediumImpact");
    setStep(0);
    [1, 2, 3].forEach((s, j) => timers.current.push(setTimeout(() => (haptic("lightImpact"), setStep(s)), 1800 * (j + 1))));
  };
  if (step >= 0)
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-white px-5 pt-4">
        <div className="text-[24px] font-extrabold">{["주문을 받았어요", "맛있게 만들고 있어요", "가게에서 출발했어요", "도착했어요!"][step]}</div>
        <div className="mt-1 text-[14px] text-black/50">바삭 치킨집 · {cart.count}개</div>
        <div className="relative mt-6 h-[180px] overflow-hidden rounded-[20px] bg-[#EEF1EC]">
          <div className="absolute inset-x-6 top-1/2 h-2 -translate-y-1/2 rounded-full bg-white" />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[26px]">🏪</span>
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[26px]">🏠</span>
          <motion.span className="absolute top-1/2 -translate-y-[90%] text-[28px]" initial={false} animate={{ left: `${[8, 8, 50, 82][step]}%` }} transition={{ duration: 1.6, ease: "easeInOut" }}>
            🛵
          </motion.span>
        </div>
        <div className="mt-6">
          <XRay label="LiveTracker">
            <LiveTracker steps={["주문 접수", "조리 중", "배달 중", "도착"]} current={step} eta={step < 3 ? `${(3 - step) * 9}분` : undefined} color="#2AC1BC" />
          </XRay>
        </div>
        <button
          type="button"
          onClick={() => {
            setStep(-1);
            setCart({ count: 0, total: 0 });
          }}
          className="mt-auto mb-4 h-12 rounded-[14px] bg-[#F2F4F6] font-bold text-black/60"
        >
          메뉴로 돌아가기
        </button>
      </div>
    );
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="shrink-0 px-4 pb-1 pt-1">
        <div className="text-[20px] font-extrabold">바삭 치킨집</div>
        <div className="text-[13px] text-black/45">★ 4.9 · 배달 25~35분 · 배달비 2,000원</div>
      </div>
      <XRay label="StickyTabSync">
        <div className="relative flex shrink-0 gap-5 border-b border-black/5 px-4">
          {MENU.map((m, j) => (
            <button
              key={m.cat}
              type="button"
              aria-pressed={j === cat}
              onClick={() => {
                haptic("selectionClick");
                setCat(j);
                const el = box.current;
                if (!el) return;
                const to = Math.min((secs.current[j]?.offsetTop ?? 0) - 8, el.scrollHeight - el.clientHeight);
                if (Math.abs(el.scrollTop - to) < 2) return;
                if (jump.current) clearTimeout(jump.current);
                jump.current = setTimeout(() => (jump.current = null), 600); // 스크롤이 늦게 시작해도 풀리지 않게
                el.scrollTo({ top: to, behavior: "smooth" });
              }}
              className={`relative py-3 text-[15px] font-bold ${j === cat ? "text-[#191F28]" : "text-black/35"}`}
            >
              {m.cat}
              {j === cat && <motion.span layoutId="menu-tab" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#191F28]" />}
            </button>
          ))}
        </div>
      </XRay>
      <div ref={box} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-28 [scrollbar-width:none]">
        {MENU.map((m, j) => (
          <div
            key={m.cat}
            ref={(el) => {
              secs.current[j] = el;
            }}
            className="pt-4"
          >
            <div className="mb-1 text-[17px] font-extrabold">{m.cat}</div>
            {m.items.map((it) => (
              <button
                key={it.name}
                type="button"
                onClick={() => {
                  haptic("lightImpact");
                  setSheet(it);
                  setOpt(0);
                  setN(1);
                }}
                className="flex w-full items-center gap-3 border-b border-black/5 py-3.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold">{it.name}</span>
                  {it.d && <span className="block text-[13px] text-black/45">{it.d}</span>}
                  <span className="mt-1 block text-[15px] font-bold">{won(it.price)}</span>
                </span>
                <span className="size-[72px] shrink-0 rounded-[12px]" style={{ background: grad("#FDBA74", "#C2410C", 150) }} />
              </button>
            ))}
          </div>
        ))}
      </div>
      <CartBar count={cart.count} total={cart.total} label="주문하기" onTap={order} />
      <XRay label="OptionSheet">
        <PopSheet open={!!sheet} onClose={() => setSheet(null)} label="옵션">
          {sheet && (
            <>
              <div className="text-[20px] font-extrabold">{sheet.name}</div>
              <div className="mt-4 space-y-2">
                {OPTS.map((o, j) => (
                  <button
                    key={o.name}
                    type="button"
                    aria-pressed={j === opt}
                    onClick={() => {
                      haptic("selectionClick");
                      setOpt(j);
                    }}
                    className="flex w-full items-center gap-3 py-1.5 text-left text-[15px]"
                  >
                    <span className={`grid size-5 place-items-center rounded-full border-2 ${j === opt ? "border-[#2AC1BC]" : "border-black/20"}`}>{j === opt && <motion.span layoutId="opt-dot" className="size-2.5 rounded-full bg-[#2AC1BC]" />}</span>
                    <span className="flex-1">{o.name}</span>
                    {o.add > 0 && <span className="text-black/50">+{won(o.add)}</span>}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-12 items-center rounded-[12px] border border-black/10">
                  <button type="button" aria-label="빼기" onClick={() => (haptic("selectionClick"), setN((x) => Math.max(1, x - 1)))} className="w-11 text-[20px]">
                    −
                  </button>
                  <span className="w-6 text-center font-bold tabular-nums">{n}</span>
                  <button type="button" aria-label="더하기" onClick={() => (haptic("selectionClick"), setN((x) => x + 1))} className="w-11 text-[20px]">
                    +
                  </button>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    haptic("mediumImpact");
                    setCart((c) => ({ count: c.count + n, total: c.total + (sheet.price + OPTS[opt].add) * n }));
                    setSheet(null);
                  }}
                  className="h-12 flex-1 rounded-[12px] bg-[#2AC1BC] text-[16px] font-bold text-white"
                >
                  {won((sheet.price + OPTS[opt].add) * n)} 담기
                </motion.button>
              </div>
            </>
          )}
        </PopSheet>
      </XRay>
    </div>
  );
}

/* ───────────── 선물: 메시지 카드를 넘겨 고르고, 뒤집어 쓰고, 보내면 축하 ───────────── */

const CARDS = [
  { t: "생일 축하해", c: ["#FDA4AF", "#E11D48"], e: "🎂" },
  { t: "고마워요", c: ["#FDE68A", "#F59E0B"], e: "🌻" },
  { t: "힘내요", c: ["#93C5FD", "#2563EB"], e: "💪" },
  { t: "축하해요", c: ["#C4B5FD", "#7C3AED"], e: "🎉" },
];

export function GiftCard() {
  const confetti = useRef<ConfettiHandle>(null);
  const [card, setCard] = useState(0);
  const [flip, setFlip] = useState(false);
  const [msg, setMsg] = useState("늘 고마워! 맛있는 거 먹어 🙂");
  const [sent, setSent] = useState(false);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#FFF8F3] px-4 pb-4 pt-2 [scrollbar-width:none]">
      <div className="flex items-center gap-3 rounded-[16px] bg-white p-3">
        <span className="size-14 rounded-[12px]" style={{ background: grad("#FED7AA", "#FB923C") }} />
        <div className="flex-1">
          <div className="text-[13px] text-black/45">주소는 받는 사람이 적어요</div>
          <div className="text-[16px] font-bold">지우에게 · 케이크 교환권</div>
        </div>
        <div className="text-[15px] font-extrabold">25,000원</div>
      </div>
      <div className="mt-5 text-[16px] font-bold">메시지 카드 고르기</div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {CARDS.map((c, j) => (
          <motion.button
            key={c.t}
            type="button"
            aria-pressed={j === card}
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              haptic("selectionClick");
              setCard(j);
              setFlip(false);
            }}
            className={`grid size-[64px] shrink-0 place-items-center rounded-[14px] text-[24px] ${j === card ? "ring-[3px] ring-[#191F28]" : ""}`}
            style={{ background: grad(c.c[0], c.c[1]) }}
          >
            {c.e}
          </motion.button>
        ))}
      </div>
      <div className="mt-4">
        <XRay label="FlipCard">
          <FlipCard
            label="메시지 카드"
            height={250}
            flipped={flip}
            onFlip={setFlip}
            front={
              <div className="grid h-full place-items-center rounded-[22px] text-white" style={{ background: grad(CARDS[card].c[0], CARDS[card].c[1], 150) }}>
                <div className="text-center">
                  <div className="text-[56px]">{CARDS[card].e}</div>
                  <div className="text-[24px] font-extrabold">{CARDS[card].t}</div>
                  <div className="mt-2 text-[12px] opacity-80">눌러서 뒤집고 메시지 쓰기</div>
                </div>
              </div>
            }
            back={
              <div className="flex h-full flex-col rounded-[22px] bg-white p-5 shadow-[0_6px_20px_rgba(0,0,0,.08)]">
                <div className="text-[13px] font-bold text-black/40">TO. 지우</div>
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} className="mt-2 flex-1 resize-none text-[18px] leading-relaxed outline-none" aria-label="메시지" />
              </div>
            }
          />
        </XRay>
      </div>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        disabled={sent}
        onClick={() => {
          haptic("heavyImpact");
          setSent(true);
          confetti.current?.burst();
        }}
        className="mt-5 h-14 shrink-0 rounded-[16px] text-[17px] font-bold text-white disabled:opacity-70"
        style={{ background: sent ? "#20C997" : "#191F28" }}
      >
        {sent ? "선물을 보냈어요 🎁" : "25,000원 선물하기"}
      </motion.button>
      <div className="pointer-events-none absolute inset-0">
        <Confetti ref={confetti} />
      </div>
    </div>
  );
}

/* ───────────── 맛집: 인원 고르고 줄 서기 → 앞 팀 수가 실시간으로 줄어든다 ───────────── */

export function Waitlist() {
  const [people, setPeople] = useState(2);
  const [no, setNo] = useState<number | null>(null);
  const [ahead, setAhead] = useState(7);
  useEffect(() => {
    if (no === null || ahead <= 0) return;
    const id = setTimeout(() => {
      const nx = ahead - 1;
      haptic(nx === 0 ? "heavyImpact" : "selectionClick");
      setAhead(nx);
    }, 2200);
    return () => clearTimeout(id);
  }, [no, ahead]);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-white [scrollbar-width:none]">
      <div className="relative h-[180px] shrink-0" style={{ background: grad("#F97316", "#7C2D12", 160) }}>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 p-4 text-white">
          <div className="text-[22px] font-extrabold">골목 끝 파스타</div>
          <div className="text-[13px] opacity-85">★ 4.8 · 지금 대기 7팀 · 평균 25분</div>
        </div>
      </div>
      <div className="flex-1 px-5 pt-5">
        <AnimatePresence mode="wait" initial={false}>
          {no === null ? (
            <motion.div key="pick" exit={{ opacity: 0, y: -10 }}>
              <div className="text-[18px] font-bold">몇 명이 오시나요?</div>
              <div className="mt-2">
                <XRay label="WheelPicker">
                  <WheelPicker columns={[["1명", "2명", "3명", "4명", "5명", "6명"]]} labels={["인원"]} initial={[1]} onChange={([v]) => setPeople(v + 1)} visible={3} />
                </XRay>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  haptic("mediumImpact");
                  setNo(43);
                  setAhead(7);
                }}
                className="mt-4 h-14 w-full rounded-[16px] bg-[#F97316] text-[17px] font-bold text-white"
              >
                {people}명 줄 서기
              </motion.button>
            </motion.div>
          ) : (
            <motion.div key="wait" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <div className="text-[14px] font-semibold text-black/45">내 번호 · {people}명</div>
              <div className="text-[64px] font-extrabold leading-none text-[#F97316]">{no}</div>
              <div className="mt-6 rounded-[20px] bg-[#FFF7ED] p-5">
                {ahead > 0 ? (
                  <>
                    <div className="text-[14px] text-black/55">내 앞 대기</div>
                    <XRay label="ValueFlash">
                      <ValueFlash value={ahead} format={(v) => `${v}팀`} up="#F04452" down="#20C997" label="내 앞 대기 팀" className="text-[40px] font-extrabold" />
                    </XRay>
                    <div className="mt-3 flex justify-center gap-1.5">
                      {Array.from({ length: 7 }, (_, j) => (
                        <motion.span key={j} className="size-3 rounded-full" animate={{ background: j < 7 - ahead ? "#20C997" : "#FED7AA", scale: j === 7 - ahead ? 1.3 : 1 }} />
                      ))}
                    </div>
                    <div className="mt-3 text-[13px] text-black/45">약 {ahead * 4}분 남았어요 · 차례가 오면 진동으로 알려요</div>
                  </>
                ) : (
                  <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 12 }}>
                    <div className="text-[28px] font-extrabold">입장해 주세요! 🍝</div>
                    <div className="mt-1 text-[14px] text-black/55">5분 안에 가게 앞으로 와 주세요</div>
                  </motion.div>
                )}
              </div>
              <button type="button" onClick={() => setNo(null)} className="mt-4 text-[14px] font-semibold text-black/45">
                줄 서기 취소
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ───────────── 패션: 코디 사진의 점 → 상품, 내 옷과 크기 비교 ───────────── */

const PIECES = [
  { at: ["52%", "34%"], name: "오버핏 셔츠", price: 39000, size: { me: 104, it: 112 }, part: "가슴 단면 (cm)" },
  { at: ["46%", "64%"], name: "와이드 슬랙스", price: 45000, size: { me: 98, it: 102 }, part: "총장 (cm)" },
  { at: ["40%", "90%"], name: "가죽 로퍼", price: 69000, size: { me: 260, it: 265 }, part: "발 길이 (mm)" },
];

export function FashionLook() {
  const [sel, setSel] = useState<number | null>(null);
  const [bag, setBag] = useState<number[]>([]);
  const [compare, setCompare] = useState(false);
  const p = sel === null ? null : PIECES[sel];
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:none]">
        <XRay label="ShopTheLook">
          <div className="relative h-[470px]" style={{ background: grad("#E7E5E4", "#D6D3D1", 180) }}>
            <div className="absolute left-1/2 top-[8%] size-16 -translate-x-1/2 rounded-full bg-[#C8A28A]" />
            <div className="absolute left-1/2 top-[22%] h-[30%] w-[44%] -translate-x-1/2 rounded-[40px_40px_16px_16px] bg-[#F8FAFC] shadow" />
            <div className="absolute left-1/2 top-[50%] h-[36%] w-[36%] -translate-x-1/2 rounded-[10px] bg-[#57534E]" />
            <div className="absolute left-[38%] top-[86%] h-[5%] w-[11%] rounded-full bg-[#292524]" />
            <div className="absolute left-[51%] top-[86%] h-[5%] w-[11%] rounded-full bg-[#292524]" />
            {PIECES.map((x, j) => (
              <Hotspot key={x.name} x={x.at[0]} y={x.at[1]} on={sel === j} label={`${x.name} 보기`} onTap={() => setSel(j)} />
            ))}
            <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-[12px] font-semibold text-white">+ 를 누르면 그 옷이 보여요</div>
          </div>
        </XRay>
        <div className="px-4 pt-4">
          <div className="text-[16px] font-bold">이 코디의 다른 사진</div>
          <div className="-mx-4 mt-2">
            <XRay label="SnapCarousel">
              <SnapCarousel items={[0, 1, 2, 3]} keyOf={String} height={150} label="코디 사진" renderItem={(j) => <div className="h-full w-full" style={{ background: grad(["#D6D3D1", "#A8A29E", "#E7E5E4", "#78716C"][j], "#F5F5F4", 160) }} />} />
            </XRay>
          </div>
        </div>
      </div>
      <PopSheet
        open={!!p}
        onClose={() => {
          setSel(null);
          setCompare(false);
        }}
        label="상품"
      >
        {p && (
          <>
            <div className="flex items-center gap-3">
              <span className="size-16 rounded-[12px]" style={{ background: grad("#E7E5E4", "#78716C") }} />
              <div className="flex-1">
                <div className="text-[17px] font-bold">{p.name}</div>
                <div className="text-[16px] font-extrabold">{won(p.price)}</div>
              </div>
            </div>
            <XRay label="SizeCompare">
              <button
                type="button"
                aria-pressed={compare}
                onClick={() => {
                  haptic("selectionClick");
                  setCompare((c) => !c);
                }}
                className="mt-4 w-full rounded-[14px] bg-[#F7F8FA] p-4 text-left"
              >
                <div className="flex justify-between text-[14px] font-bold">
                  <span>내 옷과 크기 비교</span>
                  <span className="text-black/40">{compare ? "접기" : "보기"}</span>
                </div>
                <AnimatePresence>
                  {compare && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="relative mx-auto mt-4 h-[120px] w-[200px]">
                        <motion.div className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[18px] border-2 border-dashed border-black/40" initial={{ width: 120, height: 100 }} animate={{ width: 120, height: 100 }} />
                        <motion.div className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[18px] border-2 border-[#7C3AED] bg-[#7C3AED]/10" initial={{ width: 120, height: 100 }} animate={{ width: 120 * (p.size.it / p.size.me), height: 100 * (p.size.it / p.size.me) }} transition={{ type: "spring", stiffness: 200, damping: 16 }} />
                      </div>
                      <div className="mt-3 flex justify-center gap-4 text-[13px]">
                        <span className="text-black/55">┄ 내 옷 {p.size.me}</span>
                        <span className="font-bold text-[#7C3AED]">이 옷 {p.size.it}</span>
                      </div>
                      <div className="mt-1 text-center text-[12px] text-black/40">
                        {p.part} · {p.size.it - p.size.me > 0 ? `${p.size.it - p.size.me} 더 커요` : "같아요"}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </XRay>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              aria-pressed={sel !== null && bag.includes(sel)}
              onClick={() => {
                if (sel === null || bag.includes(sel)) return;
                haptic("mediumImpact");
                setBag((l) => [...l, sel]);
              }}
              className={`mt-3 h-13 w-full rounded-[14px] py-3.5 text-[16px] font-bold text-white transition-colors ${sel !== null && bag.includes(sel) ? "bg-[#2F9E44]" : "bg-[#191F28]"}`}
            >
              {sel !== null && bag.includes(sel) ? `담았어요 ✓ · 장바구니 ${bag.length}개` : "장바구니에 담기"}
            </motion.button>
          </>
        )}
      </PopSheet>
    </div>
  );
}

/* ───────────── 뷰티: 색 동그라미로 바로 발라 보기, 누르고 있으면 맨얼굴 ───────────── */

const SHADES: Record<string, { name: string; c: string }[]> = {
  립: [
    { name: "말린 장미", c: "#B4546A" },
    { name: "코랄", c: "#F0766A" },
    { name: "체리", c: "#B0122E" },
    { name: "누드 베이지", c: "#C98B7B" },
    { name: "플럼", c: "#7E2A55" },
  ],
  블러셔: [
    { name: "피치", c: "#F9A38A" },
    { name: "로즈", c: "#F27A9A" },
    { name: "라벤더", c: "#C9A2E8" },
  ],
  섀도: [
    { name: "브라운", c: "#8B5E3C" },
    { name: "골드", c: "#C9A227" },
    { name: "핑크", c: "#E79AAE" },
  ],
};

function Face({ lip, blush, eye }: { lip?: string; blush?: string; eye?: string }) {
  return (
    <div className="absolute inset-0" style={{ background: grad("#F3E3D3", "#E8CDB5", 180) }}>
      <div className="absolute left-1/2 top-[14%] h-[72%] w-[64%] -translate-x-1/2 rounded-[46%] bg-[#F1CDB0]" />
      {eye && (
        <>
          <motion.div className="absolute left-[33%] top-[40%] h-[5%] w-[12%] rounded-full blur-[3px]" animate={{ background: eye }} style={{ opacity: 0.8 }} />
          <motion.div className="absolute left-[55%] top-[40%] h-[5%] w-[12%] rounded-full blur-[3px]" animate={{ background: eye }} style={{ opacity: 0.8 }} />
        </>
      )}
      <div className="absolute left-[35%] top-[43%] h-[2.4%] w-[8%] rounded-full bg-[#3B2A20]" />
      <div className="absolute left-[57%] top-[43%] h-[2.4%] w-[8%] rounded-full bg-[#3B2A20]" />
      {blush && (
        <>
          <motion.div className="absolute left-[27%] top-[54%] size-[14%] rounded-full blur-[10px]" animate={{ background: blush }} style={{ opacity: 0.7 }} />
          <motion.div className="absolute left-[59%] top-[54%] size-[14%] rounded-full blur-[10px]" animate={{ background: blush }} style={{ opacity: 0.7 }} />
        </>
      )}
      <motion.div className="absolute left-1/2 top-[67%] h-[5.5%] w-[18%] -translate-x-1/2 rounded-[50%_50%_45%_45%]" animate={{ background: lip ?? "#D99A8C" }} transition={{ duration: 0.35 }} />
    </div>
  );
}

const PARTS: ("립" | "블러셔" | "섀도")[] = ["립", "블러셔", "섀도"];

export function BeautyTry() {
  const [part, setPart] = useState<"립" | "블러셔" | "섀도">("립");
  const [pick, setPick] = useState<Record<string, number>>({ 립: 0 });
  const look = { lip: pick.립 !== undefined ? SHADES.립[pick.립].c : undefined, blush: pick.블러셔 !== undefined ? SHADES.블러셔[pick.블러셔].c : undefined, eye: pick.섀도 !== undefined ? SHADES.섀도[pick.섀도].c : undefined };
  const cur = pick[part];
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="px-4 pt-1">
        <XRay label="HoldCompare">
          <HoldCompare label="메이크업" before={<Face />} after={<Face {...look} />} beforeLabel="맨얼굴" afterLabel="바른 모습" height={400} />
        </XRay>
        <p className="mt-1.5 text-center text-[12px] text-black/40">꾹 누르고 있으면 바르기 전</p>
      </div>
      <div className="px-4 pt-2">
        <XRay label="FilterChips">
          <Chips items={PARTS} on={(k) => k === part} onTap={setPart} />
        </XRay>
        <XRay label="ShadeSwatch">
          <div className="-mx-4 mt-1 flex gap-3 overflow-x-auto px-5 pb-2 pt-2 [scrollbar-width:none]">
            {SHADES[part].map((s, j) => (
              <button
                key={s.name}
                type="button"
                aria-pressed={cur === j}
                onClick={() => {
                  haptic("selectionClick");
                  setPick((p) => ({ ...p, [part]: cur === j && part !== "립" ? undefined : j }) as Record<string, number>);
                }}
                className="shrink-0 text-center"
              >
                <motion.span className="block size-12 rounded-full" style={{ background: s.c }} animate={{ scale: cur === j ? 1.12 : 1, boxShadow: cur === j ? `0 0 0 3px #fff, 0 0 0 5px ${s.c}` : "0 0 0 0 transparent" }} />
                <span className={`mt-1.5 block text-[11px] ${cur === j ? "font-bold" : "text-black/50"}`}>{s.name}</span>
              </button>
            ))}
          </div>
        </XRay>
      </div>
    </div>
  );
}

/* ───────────── 인테리어: 사진 속 + 를 누르면 물건 정보, 누르고 있으면 꾸미기 전 ───────────── */

const ITEMS = [
  { at: ["30%", "62%"], name: "모듈 소파 3인", price: 890000, shop: "포근 가구" },
  { at: ["78%", "38%"], name: "곡선 스탠드 조명", price: 129000, shop: "빛 공방" },
  { at: ["62%", "80%"], name: "원형 러그", price: 159000, shop: "바닥 가게" },
  { at: ["14%", "40%"], name: "올리브 나무 화분", price: 49000, shop: "초록 마당" },
];

function Room({ styled }: { styled: boolean }) {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0" style={{ background: styled ? "linear-gradient(180deg,#EFE6DA 0 62%,#C8A985 62%)" : "linear-gradient(180deg,#E5E7EB 0 62%,#BFC5CC 62%)" }} />
      <div className="absolute left-[42%] top-[14%] h-[26%] w-[30%] rounded-[6px] border-4 border-white/80" style={{ background: styled ? grad("#BAE6FD", "#FDE68A", 180) : "#D1D5DB" }} />
      {styled && (
        <>
          <div className="absolute bottom-[8%] left-[40%] h-[10%] w-[44%] rounded-[50%] bg-[#E9D5B7]" />
          <div className="absolute bottom-[18%] left-[10%] h-[22%] w-[48%] rounded-[18px] bg-[#8B9A7A]" />
          <div className="absolute bottom-[30%] left-[12%] h-[14%] w-[44%] rounded-[16px] bg-[#9DAD8B]" />
          <div className="absolute bottom-[38%] left-[76%] h-[40%] w-[1.2%] bg-[#3F3F46]" />
          <div className="absolute left-[71%] top-[22%] h-[10%] w-[12%] rounded-t-full bg-[#FDE68A]" />
          <div className="absolute bottom-[38%] left-[8%] h-[8%] w-[10%] rounded-b-[8px] bg-[#A16207]" />
          <div className="absolute bottom-[45%] left-[5%] size-[16%] rounded-full bg-[#4D7C0F]" />
        </>
      )}
    </div>
  );
}

export function RoomTags() {
  const [sel, setSel] = useState<number | null>(null);
  const [saved, setSaved] = useState<number[]>([]);
  const [bag, setBag] = useState<number[]>([]);
  const reduce = useReducedMotion();
  const it = sel === null ? null : ITEMS[sel];
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
      <div className="flex items-center gap-2.5 px-4 py-2">
        <span className="size-8 rounded-full" style={{ background: grad("#FDE68A", "#A16207") }} />
        <span className="text-[14px] font-bold">햇살 드는 거실 · 20평</span>
      </div>
      <XRay label="PinchZoom">
        <PinchZoom label="집 사진">
          <div className="relative h-[430px] overflow-hidden">
            <XRay label="HoldCompare">
              <HoldCompare label="꾸미기 전과 비교" before={<Room styled={false} />} after={<Room styled />} beforeLabel="꾸미기 전" afterLabel="지금" height={430} />
            </XRay>
            <XRay label="PhotoHotspot">
              <div className="pointer-events-none absolute inset-0 [&>*]:pointer-events-auto">
                {ITEMS.map((x, j) => (
                  <Hotspot key={x.name} x={x.at[0]} y={x.at[1]} on={sel === j} label={`${x.name} 정보`} onTap={() => setSel(j)} />
                ))}
              </div>
            </XRay>
          </div>
        </PinchZoom>
      </XRay>
      <p className="mt-2 text-center text-[12px] text-black/40">+ 를 누르면 물건 정보 · 꾹 누르면 꾸미기 전</p>
      <PopSheet open={!!it} onClose={() => setSel(null)} label="물건 정보">
        {it && sel !== null && (
          <div>
            <div className="flex items-center gap-3">
              <motion.span className="size-[72px] rounded-[14px]" style={{ background: grad("#E7E5E4", "#A8A29E") }} initial={reduce ? false : { scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} />
              <div className="flex-1">
                <div className="text-[12px] text-black/45">{it.shop}</div>
                <div className="text-[17px] font-bold">{it.name}</div>
                <div className="text-[17px] font-extrabold">{won(it.price)}</div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.8 }}
                aria-pressed={saved.includes(sel)}
                aria-label="저장"
                onClick={() => {
                  haptic("lightImpact");
                  setSaved((l) => (l.includes(sel) ? l.filter((x) => x !== sel) : [...l, sel]));
                }}
                className="text-[24px]"
              >
                {saved.includes(sel) ? "🔖" : "📑"}
              </motion.button>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              aria-pressed={bag.includes(sel)}
              onClick={() => {
                if (bag.includes(sel)) return;
                haptic("mediumImpact");
                setBag((l) => [...l, sel]);
              }}
              className={`mt-4 h-13 w-full rounded-[14px] py-3.5 text-[16px] font-bold text-white transition-colors ${bag.includes(sel) ? "bg-[#2F9E44]" : "bg-[#35C5F0]"}`}
            >
              {bag.includes(sel) ? `담았어요 ✓ · 장바구니 ${bag.length}개` : "장바구니에 담기"}
            </motion.button>
          </div>
        )}
      </PopSheet>
    </div>
  );
}
