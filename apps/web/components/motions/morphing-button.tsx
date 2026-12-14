"use client";

import { motion, useAnimationControls } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring, useTimeScale } from "@/lib/physics";

type State = "idle" | "loading" | "success" | "failure";
const H = 56;

export function MorphingButton({
  label,
  onPress,
  successLabel = "완료",
  failureLabel = "다시 시도해 주세요",
}: {
  label: string;
  onPress: () => Promise<void>;
  successLabel?: string;
  failureLabel?: string;
}) {
  const spring = useSpring();
  const timeScale = useTimeScale();
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(320);
  const [state, setState] = useState<State>("idle");
  const shake = useAnimationControls();

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFull(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function press() {
    if (state !== "idle") return;
    haptic("lightImpact");
    setState("loading");
    try {
      await onPress();
      haptic("heavyImpact");
      setState("success");
    } catch {
      haptic("mediumImpact");
      setState("failure");
      await shake.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.42 * timeScale } });
      await new Promise((r) => setTimeout(r, 900 * timeScale));
      setState("idle");
    }
  }

  const round = state === "loading" || state === "success";
  const text = state === "failure" ? failureLabel : label;
  const live = { idle: label, loading: `${label} 진행 중`, success: successLabel, failure: failureLabel }[state];

  return (
    <div ref={box} className="flex justify-center">
      <motion.div animate={shake}>
        <motion.button
          type="button"
          onClick={press}
          aria-label={live}
          aria-live="polite"
          aria-disabled={state !== "idle"}
          animate={{ width: round ? H : full }}
          transition={spring}
          initial={false}
          whileTap={state === "idle" ? { scale: 0.97 } : undefined}
          className="grid place-items-center overflow-hidden rounded-full text-[16px] font-bold text-white"
          // 색은 스프링이 아닌 CSS 전환으로: 스프링 오버슈트가 색 보간을 망가뜨린다.
          style={{
            height: H,
            background: state === "failure" ? "#F04452" : "var(--brand)",
            transition: `background-color ${0.25 * timeScale}s ease`,
          }}
        >
          {round ? (
            state === "loading" ? (
              <motion.svg
                key="spin"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, ease: "linear", duration: 0.9 * timeScale }}
                aria-hidden
              >
                <path d="M12 2.5a9.5 9.5 0 1 1-9.03 6.56" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
              </motion.svg>
            ) : (
              <svg key="check" width="26" height="26" viewBox="0 0 24 24" aria-hidden>
                <motion.path
                  d="M4.5 12.8l4.6 4.6L19.5 7"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.32 * timeScale, ease: "easeOut" }}
                />
              </svg>
            )
          ) : (
            <motion.span key={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-nowrap px-6">
              {text}
            </motion.span>
          )}
        </motion.button>
      </motion.div>
    </div>
  );
}
