"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { haptic } from "@/lib/haptics";
import { useScreen } from "@/components/phone";
import { useSpring } from "@/lib/physics";

/**
 * 뒤로 물러날 페이지(children)와 카드형 모달(sheet)을 함께 그린다.
 * open 이 true 가 되면 시트가 스프링으로 올라오고 페이지는 작아지며 모서리가 둥글어진다.
 */
export function StackedCardModal({
  open,
  onClose,
  sheet,
  children,
  top = 54,
}: {
  open: boolean;
  onClose: () => void;
  sheet: ReactNode;
  children: ReactNode;
  top?: number;
}) {
  const { node: screen } = useScreen();
  const H = (screen?.offsetHeight ?? 812) - top;
  const y = useMotionValue(H); // 시트 위치 (0 = 다 열림)
  const progress = useTransform(y, (v) => Math.min(1, Math.max(0, 1 - v / H)));
  const scale = useTransform(progress, (t) => 1 - 0.07 * t);
  const pageY = useTransform(progress, (t) => (top / 2) * t);
  const radius = useTransform(progress, (t) => 12 * t);
  const dim = useTransform(progress, (t) => 0.35 * t);
  const spring = useSpring();
  const armed = useRef(false);
  // 한 번 열린 뒤에는 닫히는 동안에도 내용을 그려 둔다.
  const [everOpened, setEverOpened] = useState(open);
  if (open && !everOpened) setEverOpened(true);

  useEffect(() => {
    if (open) {
      haptic("lightImpact");
      animate(y, 0, spring);
    } else {
      animate(y, H, spring);
    }
  }, [open, y, H, spring]);

  return (
    <>
      <div className="absolute inset-0 bg-black" aria-hidden />
      <motion.div
        className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
        style={{ scale, y: pageY, borderRadius: radius, transformOrigin: "50% 0%" }}
        aria-hidden={open}
        inert={open}
      >
        {children}
      </motion.div>
      {screen &&
        createPortal(
          <div className="pointer-events-none absolute inset-0 z-50">
            <motion.div className="absolute inset-0 bg-black" style={{ opacity: dim, pointerEvents: open ? "auto" : "none" }} onClick={onClose} aria-hidden />
            <motion.div
              role="dialog"
              aria-modal
              aria-hidden={!open}
              className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[12px] bg-white"
              style={{ top, y, pointerEvents: open ? "auto" : "none" }}
              onKeyDown={(e) => e.key === "Escape" && onClose()}
            >
              <motion.button
                type="button"
                aria-label="닫기"
                onClick={onClose}
                className="grid h-7 w-full shrink-0 cursor-grab touch-none place-items-center active:cursor-grabbing"
                onPan={(_, info) => {
                  y.set(Math.max(0, y.get() + info.delta.y));
                  const over = y.get() > H * 0.3;
                  if (over && !armed.current) haptic("mediumImpact");
                  armed.current = over;
                }}
                onPanEnd={(_, info) => {
                  armed.current = false;
                  if (info.velocity.y > 700 || (y.get() > H * 0.3 && info.velocity.y > -300)) onClose();
                  else animate(y, 0, { ...spring, velocity: info.velocity.y });
                }}
              >
                <span className="h-[5px] w-9 rounded-full bg-black/20" />
              </motion.button>
              <div className="min-h-0 flex-1 overflow-y-auto">{everOpened ? sheet : null}</div>
            </motion.div>
          </div>,
          screen,
        )}
    </>
  );
}
