"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/** 화면 틀들이 함께 쓰는 부품: 크기 재기, 지도 캔버스, 세 단계 시트 */

export function useBox<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setSize({ W: el.clientWidth, H: el.clientHeight });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export type MapView = {
  mx: MotionValue<number>;
  my: MotionValue<number>;
  zoom: number;
  /** 지도 좌표 (x, y) 를 화면의 (sx, sy) 에 오게 옮긴다 */
  moveTo: (x: number, y: number, sx: number, sy: number) => void;
  zoomBy: (f: number, sx: number, sy: number) => void;
  setZoomNow: (z: number) => void;
};

export function useMapView(min = 0.7, max = 2.2): MapView {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const [zoom, setZoom] = useState(1);
  const go = (v: MotionValue<number>, to: number) => (reduce ? v.set(to) : animate(v, to, spring));
  return {
    mx,
    my,
    zoom,
    moveTo: (x, y, sx, sy) => {
      go(mx, sx - x * zoom);
      go(my, sy - y * zoom);
    },
    zoomBy: (f, sx, sy) => {
      const next = Math.min(max, Math.max(min, Math.round(zoom * f * 10) / 10));
      if (next === zoom) return haptic("lightImpact");
      haptic("selectionClick");
      const cx = (sx - mx.get()) / zoom;
      const cy = (sy - my.get()) / zoom;
      setZoom(next);
      go(mx, sx - cx * next);
      go(my, sy - cy * next);
    },
    setZoomNow: setZoom,
  };
}

export const MAP = 900;

/** 끌어서 옮기는 지도. 그냥 누르면 onTap 에 지도 좌표를 준다. children 은 At 으로 지도 위에 놓는다 */
export function MapCanvas({
  view,
  onTap,
  onPan,
  onPanEnd,
  art = <MapArt />,
  under,
  children,
}: {
  view: MapView;
  onTap?: (x: number, y: number) => void;
  onPan?: () => void;
  onPanEnd?: () => void;
  art?: ReactNode;
  /** 지도 그림 위, 핀 아래(길 선 등). 지도 좌표 그대로 그린다 */
  under?: ReactNode;
  children?: ReactNode;
}) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const { mx, my, zoom } = view;
  const pan = useRef<{ x: number; y: number; mx: number; my: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    mx.stop();
    my.stop();
    pan.current = { x: e.clientX, y: e.clientY, mx: mx.get(), my: my.get(), moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) {
      p.moved = true;
      onPan?.();
    }
    if (!p.moved) return;
    mx.set(p.mx + e.clientX - p.x);
    my.set(p.my + e.clientY - p.y);
  };
  const up = (e: React.PointerEvent) => {
    const p = pan.current;
    pan.current = null;
    if (!p) return;
    if (p.moved) return onPanEnd?.();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    onTap?.((e.clientX - r.left - mx.get()) / zoom, (e.clientY - r.top - my.get()) / zoom);
  };
  return (
    <div
      className="absolute inset-0 cursor-grab touch-none overflow-hidden bg-[#EEF1EC]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="application"
      aria-label="지도"
    >
      <motion.div className="absolute left-0 top-0 origin-top-left" style={{ x: mx, y: my, width: MAP, height: MAP }} animate={{ scale: zoom }} transition={reduce ? { duration: 0 } : spring}>
        {art}
        {under && <svg className="absolute inset-0" width={MAP} height={MAP} viewBox={`0 0 ${MAP} ${MAP}`}>{under}</svg>}
      </motion.div>
      <motion.div className="pointer-events-none absolute left-0 top-0" style={{ x: mx, y: my }}>
        {children}
      </motion.div>
    </div>
  );
}

/** 지도 좌표 위에 놓는 표시. 아래 가운데가 그 자리를 가리킨다 */
export function At({ x, y, zoom, children, z = 0, center }: { x: number; y: number; zoom: number; children: ReactNode; z?: number; center?: boolean }) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`absolute ${center ? "-translate-x-1/2 -translate-y-1/2" : "-translate-x-1/2 -translate-y-full"}`}
      style={{ zIndex: z }}
      initial={false}
      animate={{ left: x * zoom, top: y * zoom }}
      transition={reduce ? { duration: 0 } : spring}
    >
      {children}
    </motion.div>
  );
}

/** 지도 그림: 길, 공원, 강, 블록 */
export function MapArt() {
  const road = "absolute bg-white";
  return (
    <div className="absolute inset-0">
      <div className="absolute rounded-[40px] bg-[#CFE6C9]" style={{ left: 560, top: 180, width: 220, height: 170 }} />
      <div className="absolute rounded-[30px] bg-[#CFE6C9]" style={{ left: 140, top: 560, width: 160, height: 140 }} />
      <div className="absolute bg-[#BFDDF2]" style={{ left: -40, top: 700, width: 1000, height: 70, transform: "rotate(-6deg)" }} />
      {[140, 300, 430, 600].map((y) => (
        <div key={`h${y}`} className={road} style={{ left: 0, top: y, width: MAP, height: y === 430 ? 20 : 12 }} />
      ))}
      {[180, 340, 500, 660, 800].map((x) => (
        <div key={`v${x}`} className={road} style={{ left: x, top: 0, width: x === 500 ? 20 : 12, height: MAP }} />
      ))}
      <div className={road} style={{ left: 100, top: 100, width: 900, height: 14, transform: "rotate(28deg)", transformOrigin: "0 0" }} />
      {[
        [200, 160, 120, 120],
        [360, 160, 120, 120],
        [200, 320, 120, 90],
        [360, 460, 120, 120],
        [520, 460, 120, 120],
        [680, 320, 100, 90],
      ].map(([l, t, w, h]) => (
        <div key={`${l}-${t}`} className="absolute rounded-[6px] bg-[#E2E5DE]" style={{ left: l, top: t, width: w, height: h }} />
      ))}
    </div>
  );
}

/**
 * 몇 단계 높이에 착 붙는 시트. stop 이 바뀌면 그 높이로 스프링, 끌어 놓으면 속도·위치로 가까운 단계를 고른다.
 * H 는 시트가 놓인 칸의 높이. stops 는 아래부터 잰 시트 높이.
 */
export function SnapSheet({
  H,
  stops,
  stop,
  onStop,
  head,
  children,
  label = "시트",
  dark,
}: {
  H: number;
  stops: number[];
  stop: number;
  onStop: (k: number) => void;
  head?: ReactNode;
  children?: ReactNode;
  label?: string;
  dark?: boolean;
}) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const y = useMotionValue(H - stops[stop]);
  const first = useRef(true);
  useEffect(() => {
    const to = H - stops[stop];
    if (first.current || reduce) {
      first.current = false;
      y.set(to);
    } else animate(y, to, spring);
    // stops 는 매번 새 배열이라 값으로 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H, stop, stops.join(",")]);
  const d = useRef<{ y: number; s: number; t: number; last: number } | null>(null);
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    y.stop();
    d.current = { y: e.clientY, s: y.get(), t: e.timeStamp, last: e.clientY };
  };
  const move = (e: React.PointerEvent) => {
    const p = d.current;
    if (!p) return;
    let v = p.s + e.clientY - p.y;
    const lo = H - stops[stops.length - 1];
    const hi = H - stops[0];
    if (v < lo) v = lo - (lo - v) * 0.3;
    if (v > hi) v = hi + (v - hi) * 0.3;
    y.set(v);
    p.t = e.timeStamp;
    p.last = e.clientY;
  };
  const up = (e: React.PointerEvent) => {
    const p = d.current;
    d.current = null;
    if (!p) return;
    if (Math.abs(e.clientY - p.y) < 6) return onStop(stop === 0 ? Math.min(1, stops.length - 1) : stop);
    const vel = ((e.clientY - p.last) / Math.max(1, e.timeStamp - p.t)) * 1000;
    const h = H - y.get();
    let k = stops.map((s, j) => ({ j, d: Math.abs(s - h) })).sort((a, b) => a.d - b.d)[0].j;
    if (vel < -600) k = Math.min(stops.length - 1, stops.filter((s) => s <= h + 1).length);
    if (vel > 600) k = Math.max(0, stops.filter((s) => s < h - 1).length - 1);
    if (k !== stop) haptic("selectionClick");
    onStop(k);
    if (k === stop) animate(y, H - stops[k], { ...spring, velocity: vel });
  };
  return (
    <motion.div
      className={`absolute inset-x-0 z-20 flex flex-col rounded-t-[22px] shadow-[0_-6px_24px_rgba(0,0,0,.12)] ${dark ? "bg-[#1C1C1E] text-white" : "bg-white"}`}
      style={{ top: y, height: H }}
      role="region"
      aria-label={`${label}, ${stop + 1}/${stops.length}단계`}
    >
      <div className="shrink-0 cursor-grab touch-none select-none px-5 pb-2 pt-2.5" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className={`mx-auto mb-3 h-1.5 w-10 rounded-full ${dark ? "bg-white/25" : "bg-black/15"}`} />
        {head}
      </div>
      <div className="min-h-0 flex-1 px-5 pb-6 [scrollbar-width:none]" style={{ overflowY: stop === stops.length - 1 ? "auto" : "hidden" }}>
        {children}
      </div>
    </motion.div>
  );
}

/** 위에 떠 있는 둥근 버튼 줄 */
export function Chips<T extends string>({ items, on, onTap, icon, dark }: { items: T[]; on: (x: T) => boolean; onTap: (x: T) => void; icon?: (x: T) => ReactNode; dark?: boolean }) {
  return (
    <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
      {items.map((k) => {
        const sel = on(k);
        return (
          <motion.button
            key={k}
            type="button"
            aria-pressed={sel}
            whileTap={{ scale: 0.94 }}
            onClick={() => {
              haptic("selectionClick");
              onTap(k);
            }}
            className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold shadow-[0_1px_6px_rgba(0,0,0,.12)] ${
              sel ? (dark ? "bg-white text-black" : "bg-[#191F28] text-white") : dark ? "bg-white/10 text-white" : "bg-white text-[#333D4B]"
            }`}
          >
            {icon?.(k)} {k}
          </motion.button>
        );
      })}
    </div>
  );
}

export const grad = (a: string, b: string, deg = 135) => `linear-gradient(${deg}deg, ${a}, ${b})`;

/** 아래에서 올라오는 창. 바깥을 누르거나 아래로 끌면 닫힌다 */
export function PopSheet({ open, onClose, children, label = "창" }: { open: boolean; onClose: () => void; children: ReactNode; label?: string }) {
  const spring = useSpring();
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="dim" className="absolute inset-0 z-30 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            key="sheet"
            className="absolute inset-x-0 bottom-0 z-40 rounded-t-[24px] bg-white px-5 pb-5 pt-2.5 text-[#191F28]"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={spring}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.6 }}
            onDragEnd={(_, i) => {
              if (i.offset.y > 90 || i.velocity.y > 600) onClose();
            }}
            role="dialog"
            aria-label={label}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-black/15" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** 눌러 보라는 듯 숨 쉬는 + 점 */
export function Hotspot({ x, y, on, onTap, label }: { x: string; y: string; on?: boolean; onTap: () => void; label: string }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={() => {
        haptic("lightImpact");
        onTap();
      }}
      className="absolute z-10 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center"
      style={{ left: x, top: y }}
      whileTap={{ scale: 0.8 }}
    >
      <motion.span className="absolute inset-0 rounded-full bg-white/50" animate={{ scale: [1, 1.7], opacity: [0.7, 0] }} transition={{ repeat: Infinity, duration: 1.6 }} />
      <motion.span className="relative grid size-7 place-items-center rounded-full bg-white text-[16px] font-bold text-black shadow-lg" animate={{ rotate: on ? 45 : 0 }}>
        +
      </motion.span>
    </motion.button>
  );
}
