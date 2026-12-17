"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { haptic } from "@/lib/haptics";
import { useScreen } from "@/components/phone";
import { useTimeScale } from "@/lib/physics";

type Rect = { top: number; left: number; width: number; height: number };
const EASE = [0.4, 0, 0.2, 1] as const;

/** 누른 요소가 그 자리에서 커져 전체 화면이 된다. 닫으면 원래 자리로. */
export function ContainerTransform({
  closed,
  open,
  radius = 16,
  closedColor = "#ffffff",
  openColor = "#ffffff",
  label,
}: {
  closed: ReactNode;
  open: (close: () => void) => ReactNode;
  radius?: number;
  closedColor?: string;
  openColor?: string;
  label: string;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const { node: screen } = useScreen();

  const show = () => {
    const node = el.current;
    if (!node || !screen) return;
    haptic("lightImpact");
    const r = node.getBoundingClientRect();
    const root = screen.getBoundingClientRect();
    const k = screen.offsetWidth / root.width;
    setRect({ top: (r.top - root.top) * k, left: (r.left - root.left) * k, width: node.offsetWidth, height: node.offsetHeight });
  };
  const close = () => setRect(null);
  // 닫힌 뒤 포커스를 원래 요소로 돌려준다.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!rect && wasOpen.current) el.current?.focus();
    wasOpen.current = !!rect;
  }, [rect]);

  return (
    <>
      <button
        ref={el}
        type="button"
        onClick={show}
        aria-label={label}
        aria-haspopup="dialog"
        className="block w-full overflow-hidden text-left active:scale-[.98]"
        style={{ borderRadius: radius, background: closedColor, visibility: rect ? "hidden" : "visible", transition: "transform .15s" }}
      >
        {closed}
      </button>
      {screen &&
        createPortal(
          <AnimatePresence onExitComplete={() => undefined}>
            {rect && (
              <Morph key="open" rect={rect} radius={radius} closedColor={closedColor} openColor={openColor} screen={screen} closed={closed} onClose={close}>
                {open(close)}
              </Morph>
            )}
          </AnimatePresence>,
          screen,
        )}
    </>
  );
}

function Morph({
  rect,
  radius,
  closedColor,
  openColor,
  screen,
  closed,
  onClose,
  children,
}: {
  rect: Rect;
  radius: number;
  closedColor: string;
  openColor: string;
  screen: HTMLElement;
  closed: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ts = useTimeScale();
  const d = 0.42 * ts;
  const W = screen.offsetWidth;
  const H = screen.offsetHeight;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => (box.current?.querySelector<HTMLElement>("input, textarea") ?? box.current?.querySelector<HTMLElement>("button"))?.focus(), d * 600);
    return () => clearTimeout(t);
  }, [d]);

  return (
    <div className="absolute inset-0 z-50" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 0.12 }} exit={{ opacity: 0 }} transition={{ duration: d }} aria-hidden />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal
        className="absolute overflow-hidden"
        initial={{ ...rect, borderRadius: radius, backgroundColor: closedColor }}
        animate={{ top: 0, left: 0, width: W, height: H, borderRadius: 0, backgroundColor: openColor }}
        exit={{ ...rect, borderRadius: radius, backgroundColor: closedColor }}
        transition={{ duration: d, ease: EASE }}
      >
        <motion.div
          className="absolute left-0 top-0"
          style={{ width: rect.width, height: rect.height }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          exit={{ opacity: 1 }}
          transition={{ duration: d * 0.3, delay: 0 }}
          aria-hidden
        >
          {closed}
        </motion.div>
        <motion.div
          className="absolute left-0 top-0"
          style={{ width: W, height: H }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: d * 0.4, delay: d * 0.2 } }}
          exit={{ opacity: 0, transition: { duration: d * 0.3 } }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}
