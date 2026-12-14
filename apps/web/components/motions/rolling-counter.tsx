"use client";

import { motion } from "motion/react";
import { useSpring, useTimeScale } from "@/lib/physics";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const LINE = 1.2; // em

export const formatKRW = (n: number) => n.toLocaleString("ko-KR");

export function RollingCounter({
  value,
  suffix = "",
  className = "",
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const spring = useSpring();
  const scale = useTimeScale();
  const chars = formatKRW(value).split("");
  const total = chars.filter((c) => /\d/.test(c)).length;
  let seen = 0;

  return (
    <span className={`inline-flex tabular-nums ${className}`} style={{ lineHeight: `${LINE}em` }}>
      <span className="sr-only">
        {formatKRW(value)}
        {suffix}
      </span>
      {chars.map((c, i) => {
        const fromRight = chars.length - i;
        if (!/\d/.test(c)) {
          return (
            <span key={`s${fromRight}`} aria-hidden>
              {c}
            </span>
          );
        }
        const delay = seen * 0.035 * scale;
        seen++;
        return <Digit key={`d${total - seen}`} d={Number(c)} delay={delay} spring={spring} />;
      })}
      {suffix && <span aria-hidden>{suffix}</span>}
    </span>
  );
}

function Digit({ d, delay, spring }: { d: number; delay: number; spring: ReturnType<typeof useSpring> }) {
  return (
    <span aria-hidden className="inline-block overflow-hidden" style={{ height: `${LINE}em` }}>
      <motion.span
        className="flex flex-col"
        initial={false}
        animate={{ y: `${-d * LINE}em` }}
        transition={{ ...spring, delay }}
      >
        {DIGITS.map((n) => (
          <span key={n} style={{ height: `${LINE}em` }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
