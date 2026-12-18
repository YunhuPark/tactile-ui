"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";

/**
 * 답이 한 글자씩 이어서 나오는 글. 쓰는 동안 끝에 커서가 깜빡이고, 다 쓰면 커서가 사라지며 selectionClick.
 * 스크린리더에는 쓰는 중 한 글자씩 읽히지 않게, 다 쓴 뒤 한 번에 읽힌다. 동작 줄이기면 바로 다 보인다.
 */
export function StreamingText({
  text,
  charsPerSecond = 40,
  play = true,
  onDone,
  className,
}: {
  text: string;
  charsPerSecond?: number;
  /** false 면 멈춘 채 지금까지 쓴 만큼만 보인다 */
  play?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const chars = Array.from(text);
  // 글이 바뀌면 처음부터 다시 쓴다: 쓴 글자 수를 그 글과 함께 기억한다.
  const [wrote, setWrote] = useState({ text, n: 0 });
  const n = reduce ? chars.length : wrote.text === text ? wrote.n : 0;
  const done = n >= chars.length;
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    if (!play || done) return;
    const id = setInterval(() => setWrote((w) => ({ text, n: Math.min(chars.length, (w.text === text ? w.n : 0) + 1) })), 1000 / charsPerSecond);
    return () => clearInterval(id);
  }, [play, done, text, chars.length, charsPerSecond]);

  const fired = useRef(false);
  useEffect(() => {
    if (done && !fired.current && chars.length > 0) {
      fired.current = true;
      if (!reduce) haptic("selectionClick");
      doneRef.current?.();
    }
    if (!done) fired.current = false;
  }, [done, chars.length, reduce]);

  return (
    <div className={className} aria-busy={!done}>
      <span aria-hidden={!done}>
        {chars.slice(0, n).join("")}
        {!done && (
          <motion.span
            aria-hidden
            className="ml-px inline-block h-[1.05em] w-[2px] translate-y-[0.15em] rounded-full align-baseline"
            style={{ background: "currentColor" }}
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
          />
        )}
      </span>
      {!done && <span className="sr-only">답을 쓰는 중</span>}
    </div>
  );
}
