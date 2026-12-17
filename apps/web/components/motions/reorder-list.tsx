"use client";

import { animate, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/** from 자리의 것을 빼서 to 자리에 넣은 새 배열 */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

type Grab = { from: number; to: number; tops: number[]; heights: number[]; gap: number; keys: string[]; y: number; settling: boolean };

/** 손잡이를 잡아 순서를 바꾸는 목록. 손잡이만 잡으므로 스크롤·밀기·길게 누르기와 부딪히지 않는다. */
export function ReorderList<T>({
  items,
  keyOf,
  labelOf,
  renderItem,
  onReorder,
  spacing = 8,
  radius = 20,
}: {
  items: T[];
  keyOf: (item: T) => string;
  labelOf: (item: T) => string;
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  /** to 는 옮긴 뒤의 자리 */
  onReorder: (from: number, to: number) => void;
  spacing?: number;
  radius?: number;
}) {
  const spring = useSpring();
  const [lifted, setLifted] = useState<string | null>(null);
  const els = useRef(new Map<string, HTMLDivElement>());
  const shifts = useRef(new Map<string, { y: number; run?: AnimationPlaybackControls }>());
  const grab = useRef<Grab | null>(null);

  // 움직인 거리는 CSS 변수로만 바꾼다. 놓을 때 순서와 거리(transform)가 한 번에 바뀌어 깜빡이지 않는다.
  const put = (key: string, y: number) => els.current.get(key)?.style.setProperty("--y", `${y}px`);

  function start(key: string) {
    if (grab.current) return; // 앞의 줄이 안착하는 중
    const keys = items.map(keyOf);
    const boxes = keys.map((k) => els.current.get(k)!);
    for (const s of shifts.current.values()) s.run?.stop();
    shifts.current.clear();
    keys.forEach((k) => put(k, 0));
    const from = keys.indexOf(key);
    grab.current = { from, to: from, tops: boxes.map((b) => b.offsetTop), heights: boxes.map((b) => b.offsetHeight), gap: spacing, keys, y: 0, settling: false };
    haptic("mediumImpact");
    setLifted(key);
  }

  function move(dy: number) {
    const g = grab.current;
    if (!g || g.settling) return;
    const last = g.keys.length - 1;
    const { from, tops, heights } = g;
    g.y = Math.max(tops[0] - tops[from], Math.min(tops[last] + heights[last] - tops[from] - heights[from], dy));
    put(g.keys[from], g.y);

    // 끌고 있는 줄의 앞쪽 가장자리가 이웃의 가운데를 넘으면 자리를 바꾼다.
    const top = tops[from] + g.y;
    let to = from;
    for (let j = from + 1; j <= last; j++) if (top + heights[from] > tops[j] + heights[j] / 2) to = j;
    for (let j = from - 1; j >= 0; j--) if (top < tops[j] + heights[j] / 2) to = j;
    if (to === g.to) return;
    g.to = to;
    haptic("selectionClick");
    const step = heights[from] + g.gap;
    g.keys.forEach((k, i) => {
      if (i === from) return;
      const target = i > from && i <= to ? -step : i < from && i >= to ? step : 0;
      const s = shifts.current.get(k) ?? { y: 0 };
      s.run?.stop();
      s.run = animate(s.y, target, { ...spring, onUpdate: (v) => { s.y = v; put(k, v); } });
      shifts.current.set(k, s);
    });
  }

  function end(velocity: number) {
    const g = grab.current;
    if (!g || g.settling) return;
    g.settling = true;
    haptic("lightImpact");
    let target = 0;
    for (let j = g.from + 1; j <= g.to; j++) target += g.heights[j] + g.gap;
    for (let j = g.to; j < g.from; j++) target -= g.heights[j] + g.gap;
    animate(g.y, target, {
      ...spring,
      velocity: Math.max(-1500, Math.min(1500, velocity)),
      onUpdate: (v) => put(g.keys[g.from], v),
      onComplete: () => {
        if (grab.current !== g) return;
        grab.current = null;
        for (const s of shifts.current.values()) s.run?.stop();
        flushSync(() => {
          setLifted(null);
          if (g.from !== g.to) onReorder(g.from, g.to);
        });
      },
    });
  }

  // 끄는 동안 줄이 지워지거나 새로고침되면 끌기를 멈춘다.
  const count = items.length;
  useEffect(() => {
    if (!grab.current || grab.current.keys.length === count) return;
    grab.current = null;
    setLifted(null);
  }, [count]);

  return (
    <div className="relative">
      {items.map((item, i) => {
        const key = keyOf(item);
        const up = lifted === key;
        return (
          <div
            key={key}
            ref={(el) => {
              if (el) els.current.set(key, el);
              else els.current.delete(key);
            }}
            className={up ? "relative z-10" : "relative"}
            style={{ marginBottom: i < count - 1 ? spacing : 0, transform: lifted === null ? "none" : "translateY(var(--y, 0px))" }}
          >
            <div
              style={{
                borderRadius: radius,
                transform: up ? "scale(1.03)" : "none",
                boxShadow: up ? "0 8px 24px rgba(0,0,0,.16)" : "0 8px 24px rgba(0,0,0,0)",
                transition: "transform .16s ease-out, box-shadow .16s ease-out",
              }}
            >
              {renderItem(
                item,
                i,
                <Handle
                  label={`${labelOf(item)} 순서 바꾸기`}
                  onStart={() => start(key)}
                  onMove={move}
                  onEnd={end}
                  onNudge={(by) => {
                    const to = i + by;
                    if (grab.current || to < 0 || to >= count) return;
                    haptic("selectionClick");
                    onReorder(i, to);
                  }}
                />,
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

type HandleProps = { label: string; onStart: () => void; onMove: (dy: number) => void; onEnd: (velocity: number) => void; onNudge: (by: number) => void };

function Handle(props: HandleProps) {
  const el = useRef<HTMLButtonElement>(null);
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });

  // 밀기·당겨서 새로고침은 바깥에서 네이티브 이벤트를 듣는다. 손잡이를 잡은 손가락은 거기까지 올라가지 않게 막는다.
  useEffect(() => {
    const b = el.current;
    if (!b) return;
    let from: { y: number; scale: number; id: number } | null = null;
    let last = { y: 0, t: 0 };
    let v = 0;
    const down = (e: PointerEvent) => {
      e.stopPropagation();
      if (from || e.button !== 0) return;
      b.setPointerCapture(e.pointerId);
      // 폰 목업이 CSS 로 축소돼 있으면 손가락 이동량을 원래 크기로 환산한다.
      from = { y: e.clientY, scale: b.getBoundingClientRect().height / b.offsetHeight || 1, id: e.pointerId };
      last = { y: e.clientY, t: e.timeStamp };
      v = 0;
      live.current.onStart();
    };
    const move = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      const dt = e.timeStamp - last.t;
      if (dt > 0) v = ((e.clientY - last.y) / from.scale / dt) * 1000;
      last = { y: e.clientY, t: e.timeStamp };
      live.current.onMove((e.clientY - from.y) / from.scale);
    };
    const up = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      from = null;
      live.current.onEnd(e.timeStamp - last.t > 80 ? 0 : v);
    };
    const stop = (e: Event) => e.stopPropagation();
    b.addEventListener("pointerdown", down);
    b.addEventListener("pointermove", move);
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("touchstart", stop, { passive: true });
    return () => {
      b.removeEventListener("pointerdown", down);
      b.removeEventListener("pointermove", move);
      b.removeEventListener("pointerup", up);
      b.removeEventListener("pointercancel", up);
      b.removeEventListener("touchstart", stop);
    };
  }, []);

  return (
    <button
      ref={el}
      type="button"
      aria-label={`${props.label} (위아래 화살표 키로도 옮겨요)`}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        props.onNudge(e.key === "ArrowUp" ? -1 : 1);
      }}
      className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-black/30 active:cursor-grabbing"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d="M5 9h14M5 15h14" />
      </svg>
    </button>
  );
}
