"use client";

import { animate, motion } from "motion/react";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type PinInputHandle = { shake: () => Promise<void>; clear: () => void };

/** PIN 점은 Bouncy(400/18)로 튄다. 슬로우 모드만 따른다. */
function useDotSpring() {
  const slow = useTimeScale() > 1;
  const s = slow ? 0.2 : 1;
  return { type: "spring" as const, stiffness: 400 * s * s, damping: 18 * s };
}

export const PinInput = forwardRef<PinInputHandle, { length?: number; title?: string; onCompleted: (code: string) => void }>(
  function PinInput({ length = 6, title = "비밀번호를 입력해 주세요", onCompleted }, ref) {
    const [code, setCodeState] = useState("");
    // 빠른 연속 입력에서도 최신 값을 읽도록 ref 에 함께 둔다.
    const codeRef = useRef("");
    const setCode = (v: string) => {
      codeRef.current = v;
      setCodeState(v);
    };
    const row = useRef<HTMLDivElement>(null);
    const timeScale = useTimeScale();
    const dot = useDotSpring();

    useImperativeHandle(ref, () => ({
      shake: () =>
        new Promise<void>((done) => {
          haptic("mediumImpact");
          const ms = 420 * timeScale;
          if (row.current) animate(row.current, { x: [0, -12, 12, -8, 8, -3, 0] }, { duration: ms / 1000 });
          // 흔들림이 끝나면 비운다 (애니메이션 완료 약속에 기대지 않고 시간으로).
          setTimeout(() => {
            setCode("");
            done();
          }, ms);
        }),
      clear: () => setCode(""),
    }));

    const input = (d: number) => {
      const cur = codeRef.current;
      if (cur.length >= length) return;
      const next = cur + d;
      setCode(next);
      if (next.length === length) {
        haptic("heavyImpact");
        onCompleted(next);
      }
    };

    return (
      <div className="flex flex-col items-center">
        <div className="text-[20px] font-bold">{title}</div>
        <motion.div
          ref={row}
          className="mt-6 flex gap-4"
          role="status"
          aria-live="polite"
          aria-label={`${length}자리 중 ${code.length}자리 입력됨`}
        >
          {Array.from({ length }, (_, i) => (
            <motion.span
              key={i}
              animate={{ scale: i < code.length ? [0.4, 1] : 1 }}
              transition={{ scale: dot }}
              style={{ background: i < code.length ? "var(--brand)" : "rgba(0,0,0,.12)" }}
              className="block h-3.5 w-3.5 rounded-full transition-colors duration-100"
            />
          ))}
        </motion.div>
        <div className="mt-10 grid w-full grid-cols-3">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <Key key={d} label={String(d)} onPress={() => input(d)} />
          ))}
          <span />
          <Key label="0" onPress={() => input(0)} />
          <Key label="지우기" icon onPress={() => setCode(codeRef.current.slice(0, -1))} />
        </div>
      </div>
    );
  },
);

function Key({ label, icon, onPress }: { label: string; icon?: boolean; onPress: () => void }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onPointerDown={() => haptic("lightImpact")}
      onClick={onPress}
      whileTap={{ scale: 0.9, backgroundColor: "rgba(0,0,0,.08)" }}
      transition={{ duration: 0.09 }}
      className="mx-auto grid h-16 w-16 select-none place-items-center rounded-full text-[28px] font-semibold"
    >
      {icon ? (
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
          <path d="M9 5h11v14H9l-6-7zM12 9l6 6M18 9l-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      ) : (
        label
      )}
    </motion.button>
  );
}
