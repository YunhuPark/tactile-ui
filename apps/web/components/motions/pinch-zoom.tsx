"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

type P = { x: number; y: number };
const rubber = (v: number, min: number, max: number, k: number) => (v < min ? min - (min - v) * k : v > max ? max + (v - max) * k : v);

/** 두 손가락(또는 트랙패드 핀치·Ctrl+휠)으로 확대, 한계를 넘으면 고무줄처럼 버티다 스프링으로 복귀. */
export function PinchZoom({
  children,
  label,
  max = 4,
  doubleTap = 2.5,
  onScale,
}: {
  children: ReactNode;
  label: string;
  max?: number;
  doubleTap?: number;
  onScale?: (s: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const s = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = useSpring();
  const pointers = useRef(new Map<number, P>());
  const start = useRef({ s: 1, x: 0, y: 0, focal: { x: 0, y: 0 } as P, dist: 1 });
  const atLimit = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pct, setPct] = useState(100);

  useEffect(() => s.on("change", (v) => {
    setPct(Math.round(v * 100));
    onScale?.(v);
  }), [s, onScale]);

  const size = () => ({ w: box.current?.offsetWidth ?? 1, h: box.current?.offsetHeight ?? 1 });
  const bounds = (sc: number) => {
    const { w, h } = size();
    const dx = w - w * sc;
    const dy = h - h * sc;
    return { minX: dx < 0 ? dx : dx / 2, maxX: dx < 0 ? 0 : dx / 2, minY: dy < 0 ? dy : dy / 2, maxY: dy < 0 ? 0 : dy / 2 };
  };
  const clamp = (o: P, sc: number) => {
    const b = bounds(sc);
    return { x: Math.min(b.maxX, Math.max(b.minX, o.x)), y: Math.min(b.maxY, Math.max(b.minY, o.y)) };
  };
  const local = (e: { clientX: number; clientY: number }): P => {
    const r = box.current!.getBoundingClientRect();
    const k = box.current!.offsetWidth / r.width; // 목업 축소 보정
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  };

  const settleTo = (sc: number, o: P) => {
    animate(s, sc, spring);
    animate(x, o.x, spring);
    animate(y, o.y, spring);
  };
  /** focal 을 고정한 채 sc 배로. */
  const zoomTo = (sc: number, focal?: P) => {
    const { w, h } = size();
    const f = focal ?? { x: w / 2, y: h / 2 };
    const t = Math.min(max, Math.max(1, sc));
    const k = t / s.get();
    settleTo(t, clamp({ x: f.x - (f.x - x.get()) * k, y: f.y - (f.y - y.get()) * k }, t));
  };
  const settle = (focal: P) => {
    const cur = s.get();
    const t = Math.min(max, Math.max(1, cur));
    const k = t / cur;
    settleTo(t, clamp({ x: focal.x - (focal.x - x.get()) * k, y: focal.y - (focal.y - y.get()) * k }, t));
  };

  const begin = () => {
    const ps = [...pointers.current.values()];
    s.stop();
    x.stop();
    y.stop();
    const focal = ps.length > 1 ? { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 } : ps[0];
    const dist = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 1;
    start.current = { s: s.get(), x: x.get(), y: y.get(), focal, dist };
    atLimit.current = false;
  };

  const applyScale = (raw: number, focal: P) => {
    const st = start.current;
    const over = raw < 0.98 || raw > max + 0.02;
    if (over && !atLimit.current) haptic("selectionClick");
    atLimit.current = over;
    const sc = rubber(raw, 1, max, 0.35);
    const cx = (st.focal.x - st.x) / st.s;
    const cy = (st.focal.y - st.y) / st.s;
    const b = bounds(sc);
    s.set(sc);
    x.set(rubber(focal.x - cx * sc, b.minX, b.maxX, 0.4));
    y.set(rubber(focal.y - cy * sc, b.minY, b.maxY, 0.4));
  };

  /** 손짓을 끝까지 받는다. 누르자마자 잡으면 안에 있는 버튼(좌석 등)이 눌리지 않으니, 끌기 시작한 뒤에만 부른다. */
  const hold = (pointerId: number) => {
    try {
      if (!box.current!.hasPointerCapture(pointerId)) box.current!.setPointerCapture(pointerId);
    } catch {
      // 캡처할 수 없는 포인터(일부 합성 이벤트)도 제스처는 계속 받는다.
    }
  };

  // 트랙패드 핀치는 ctrl+wheel 로 들어온다 (기본 동작 막으려면 passive:false).
  useEffect(() => {
    const el = box.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const f = local(e);
      if (!settleTimer.current) {
        pointers.current.clear();
        pointers.current.set(-1, f);
        begin();
      }
      clearTimeout(settleTimer.current);
      // 휠 한 번마다 지금 상태를 기준점으로 삼아 조금씩 곱한다.
      start.current = { ...start.current, s: s.get(), x: x.get(), y: y.get(), focal: f };
      applyScale(Math.min(max * 1.6, Math.max(0.6, s.get() * Math.exp(-e.deltaY * 0.01))), f);
      settleTimer.current = setTimeout(() => {
        settleTimer.current = undefined;
        pointers.current.delete(-1);
        settle(f);
      }, 160);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={box}
      role="img"
      aria-label={`${label}, ${pct}% 확대. 더하기·빼기 키로 확대·축소`}
      tabIndex={0}
      className="relative h-full w-full touch-none select-none overflow-hidden outline-none"
      onPointerDown={(e) => {
        pointers.current.set(e.pointerId, local(e));
        if (pointers.current.size > 1) hold(e.pointerId);
        begin();
      }}
      onPointerMove={(e) => {
        if (!pointers.current.has(e.pointerId)) return;
        pointers.current.set(e.pointerId, local(e));
        const ps = [...pointers.current.values()];
        const st = start.current;
        if (ps.length === 1 && Math.hypot(ps[0].x - st.focal.x, ps[0].y - st.focal.y) > 6) hold(e.pointerId);
        if (ps.length > 1) {
          const focal = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
          applyScale(st.s * (Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / st.dist), focal);
        } else {
          const b = bounds(s.get());
          x.set(rubber(st.x + ps[0].x - st.focal.x, b.minX, b.maxX, 0.4));
          y.set(rubber(st.y + ps[0].y - st.focal.y, b.minY, b.maxY, 0.4));
        }
      }}
      onPointerUp={(e) => {
        const last = pointers.current.get(e.pointerId) ?? local(e);
        pointers.current.delete(e.pointerId);
        if (pointers.current.size > 0) begin(); // 두 손가락 → 한 손가락: 남은 손가락 기준으로 다시
        else settle(start.current.focal ?? last);
      }}
      onPointerCancel={(e) => {
        pointers.current.delete(e.pointerId);
        if (pointers.current.size === 0) settle(start.current.focal);
      }}
      onDoubleClick={(e) => {
        if (s.get() > 1.01) settleTo(1, clamp({ x: 0, y: 0 }, 1));
        else {
          haptic("lightImpact");
          zoomTo(doubleTap, local(e));
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "+" || e.key === "=") zoomTo(s.get() * 1.5);
        if (e.key === "-") zoomTo(s.get() / 1.5);
        if (e.key === "0") zoomTo(1);
      }}
    >
      <motion.div style={{ x, y, scale: s, transformOrigin: "0 0" }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}
