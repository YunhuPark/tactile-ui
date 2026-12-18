"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

/**
 * 카메라 위에 얹는 찾기 틀. 찾는 동안 네 모서리가 숨 쉬듯 오므렸다 펴지고 빛줄이 오르내린다.
 * 찾으면 모서리가 대상에 맞춰 스프링으로 조여지며 색이 바뀌고 mediumImpact. 스크린리더에는 상태 문장을 읽어 준다.
 * 동작 줄이기면 빛줄·숨쉬기 없이 모서리만 바뀐다.
 */
export function ScanFrame({
  found,
  hint = "틀 안에 맞춰 주세요",
  foundLabel = "찾았어요",
  height = 260,
  color = "var(--brand)",
  children,
}: {
  found: boolean;
  hint?: string;
  foundLabel?: string;
  height?: number;
  color?: string;
  /** 카메라 화면 자리 */
  children?: ReactNode;
}) {
  const spring = useSpring();
  const reduce = useReducedMotion();
  const was = useRef(found);
  useEffect(() => {
    if (found && !was.current) haptic("mediumImpact");
    was.current = found;
  }, [found]);

  const inset = found ? 22 : 34;
  const corners = [
    { top: inset, left: inset, b: "border-t-[4px] border-l-[4px] rounded-tl-[14px]" },
    { top: inset, right: inset, b: "border-t-[4px] border-r-[4px] rounded-tr-[14px]" },
    { bottom: inset, left: inset, b: "border-b-[4px] border-l-[4px] rounded-bl-[14px]" },
    { bottom: inset, right: inset, b: "border-b-[4px] border-r-[4px] rounded-br-[14px]" },
  ];
  return (
    <div className="relative overflow-hidden rounded-[24px] bg-[#0F1620]" style={{ height }}>
      {children}
      {corners.map(({ b, ...pos }, i) => (
        <motion.div
          key={i}
          aria-hidden
          className={`absolute h-9 w-9 ${b}`}
          initial={false}
          animate={{ ...pos, borderColor: found ? color : "rgba(255,255,255,.9)", scale: !found && !reduce ? [1, 0.9, 1] : 1 }}
          transition={{
            top: spring,
            left: spring,
            right: spring,
            bottom: spring,
            scale: !found && !reduce ? { duration: 1.6, repeat: Infinity } : spring,
          }}
          style={{ borderColor: "rgba(255,255,255,.9)" }}
        />
      ))}
      {!found && !reduce && (
        <motion.div
          aria-hidden
          className="absolute inset-x-[40px] h-[2px] rounded-full"
          style={{ background: color, boxShadow: `0 0 14px 2px ${color}` }}
          initial={{ top: "18%" }}
          animate={{ top: ["18%", "82%", "18%"] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div role="status" aria-live="polite" className="absolute inset-x-0 bottom-3 text-center">
        <span className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-white" style={{ background: found ? color : "rgba(0,0,0,.45)" }}>
          {found ? foundLabel : hint}
        </span>
      </div>
    </div>
  );
}
