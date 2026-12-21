"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { haptic } from "@/lib/haptics";
import { useScreen } from "@/components/phone";
import { useTimeScale } from "@/lib/physics";

export type MenuAction = { label: string; icon: ReactNode; onSelect: () => void; destructive?: boolean };
const LONG_PRESS = 480;
const ROW = 48;

/** ghost: 떠오르는 복제본. 안에 공유 요소 전환(layoutId) 카드가 있으면 같은 id 가 둘이 되므로 따로 준다. */
export function ContextMenu({ children, actions, label, ghost }: { children: ReactNode; actions: MenuAction[]; label: string; ghost?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const held = useRef(false);
  const from = useRef({ x: 0, y: 0 });
  const [pressing, setPressing] = useState(false);
  const [open, setOpen] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const { node: screen } = useScreen();
  const timeScale = useTimeScale();

  const show = () => {
    const node = el.current;
    if (!node || !screen) return;
    held.current = true;
    haptic("mediumImpact");
    setPressing(false);
    const r = node.getBoundingClientRect();
    const root = screen.getBoundingClientRect();
    // 폰 목업이 축소돼 있을 수 있으니 화면 좌표를 목업 내부 좌표로 바꾼다.
    // 누르는 동안 0.95 로 줄어 있으니, 중심점은 화면 좌표에서 구하고 크기는 변형 전 크기(offset)를 쓴다.
    const k = screen.offsetWidth / root.width;
    const cx = (r.left + r.width / 2 - root.left) * k;
    const cy = (r.top + r.height / 2 - root.top) * k;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    setOpen({ top: cy - h / 2, left: cx - w / 2, width: w, height: h });
  };
  const close = (a?: MenuAction) => {
    setOpen(null);
    if (a) {
      haptic("selectionClick");
      a.onSelect();
    }
  };

  return (
    <>
      <motion.div
        ref={el}
        animate={{ scale: pressing ? 0.95 : 1 }}
        transition={{ duration: (pressing ? 0.45 : 0.16) * timeScale, ease: "easeOut" }}
        onPointerDown={(e) => {
          held.current = false;
          from.current = { x: e.clientX, y: e.clientY };
          setPressing(true);
          timer.current = setTimeout(show, LONG_PRESS * timeScale);
        }}
        onPointerUp={() => {
          clearTimeout(timer.current);
          setPressing(false);
        }}
        onPointerLeave={() => {
          clearTimeout(timer.current);
          setPressing(false);
        }}
        // 스크롤·밀기가 시작되면 길게 누름이 아니다. 천천히 밀어도 알아채게 처음 누른 자리에서 잰다
        onPointerMove={(e) => {
          if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 8) {
            clearTimeout(timer.current);
            setPressing(false);
          }
        }}
        onPointerCancel={() => {
          clearTimeout(timer.current);
          setPressing(false);
        }}
        // 메뉴를 연 손가락을 뗄 때 생기는 클릭이 안쪽 카드를 누르지 않게 한다
        onClickCapture={(e) => {
          if (held.current) e.stopPropagation();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          clearTimeout(timer.current);
          show();
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget && e.key !== "ContextMenu") return; // 안쪽 카드의 Enter 는 카드가 처리
          if (e.key === "Enter" || e.key === " " || e.key === "ContextMenu") {
            e.preventDefault();
            show();
          }
        }}
        tabIndex={0}
        role="button"
        aria-haspopup="menu"
        aria-label={`${label} (길게 눌러 메뉴)`}
        className="select-none outline-none [-webkit-touch-callout:none]"
      >
        {children}
      </motion.div>
      {screen &&
        createPortal(
          <AnimatePresence>
            {open && <Overlay key="menu" rect={open} actions={actions} onClose={close} screen={screen}>{ghost ?? children}</Overlay>}
          </AnimatePresence>,
          screen,
        )}
    </>
  );
}

function Overlay({
  rect,
  actions,
  onClose,
  screen,
  children,
}: {
  rect: { top: number; left: number; width: number; height: number };
  actions: MenuAction[];
  onClose: (a?: MenuAction) => void;
  screen: HTMLElement;
  children: ReactNode;
}) {
  const H = screen.offsetHeight;
  const W = screen.offsetWidth;
  const menuH = actions.length * ROW;
  const below = H - rect.top - rect.height - 34;
  const placeBelow = below >= menuH || rect.top - 54 < menuH;
  const shift = placeBelow && below < menuH ? below - menuH : 0;
  const left = Math.min(Math.max(12, rect.left), W - 230 - 12);
  const first = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => first.current?.focus(), []);

  return (
    <div className="absolute inset-0 z-50" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <motion.div
        className="absolute inset-0 bg-black/20 backdrop-blur-[14px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => onClose()}
        aria-hidden
      />
      <motion.div
        className="pointer-events-none absolute rounded-[16px] shadow-[0_8px_24px_rgba(0,0,0,.18)]"
        style={{ left: rect.left, width: rect.width, height: rect.height }}
        initial={{ top: rect.top, scale: 1 }}
        animate={{ top: rect.top + shift, scale: 1.04 }}
        exit={{ top: rect.top, scale: 1, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 26 }}
        aria-hidden
      >
        {children}
      </motion.div>
      <motion.div
        role="menu"
        className="absolute w-[230px] overflow-hidden rounded-[14px] bg-white/95"
        style={{
          left,
          top: placeBelow ? rect.top + shift + rect.height + 12 : undefined,
          bottom: placeBelow ? undefined : H - rect.top + 12,
          transformOrigin: placeBelow ? "top left" : "bottom left",
        }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ type: "spring", stiffness: 420, damping: 24 }}
      >
        {actions.map((a, i) => (
          <button
            key={a.label}
            ref={i === 0 ? first : undefined}
            role="menuitem"
            type="button"
            onClick={() => onClose(a)}
            className={`flex h-12 w-full items-center justify-between px-4 text-left text-[16px] outline-none focus-visible:bg-black/5 ${i > 0 ? "border-t border-black/[.08]" : ""}`}
            style={{ color: a.destructive ? "#F04452" : "#191F28" }}
          >
            {a.label}
            {a.icon}
          </button>
        ))}
      </motion.div>
    </div>
  );
}
