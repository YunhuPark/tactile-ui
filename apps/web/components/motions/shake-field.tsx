"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { forwardRef, useId, useImperativeHandle, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useTimeScale } from "@/lib/physics";

export type ShakeFieldHandle = {
  /** 맞으면 true. 틀리면 칸을 흔들고 이유를 적은 뒤 false. */
  validate: () => boolean;
};

/** 잘못 적으면 스스로 흔들리고 이유를 알려 주는 입력 칸 */
export const ShakeField = forwardRef<
  ShakeFieldHandle,
  { label: string; placeholder?: string; validator: (v: string) => string | null; onChange?: (v: string) => void; inputMode?: "text" | "email" | "numeric" }
>(function ShakeField({ label, placeholder, validator, onChange, inputMode }, ref) {
  const id = useId();
  const s = useTimeScale() > 1 ? 0.2 : 1;
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const x = useMotionValue(0);

  useImperativeHandle(ref, () => ({
    validate: () => {
      const wrong = validator(value);
      setError(wrong);
      if (!wrong) return true;
      haptic("mediumImpact");
      input.current?.focus({ preventScroll: true });
      // 제자리에서 옆으로 툭 친 것처럼: 시작·목표는 0, 처음 속도만 준다.
      animate(x, 0, { type: "spring", stiffness: 1400 * s * s, damping: 18 * s, velocity: 420 * s, restDelta: 0.1 });
      return false;
    },
  }));

  return (
    <motion.div style={{ x }}>
      <label htmlFor={id} className="mb-1.5 block px-1 text-[13px] font-semibold" style={{ color: error ? "#D92D3F" : "rgba(0,0,0,.55)" }}>
        {label}
      </label>
      <input
        ref={input}
        id={id}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        aria-invalid={!!error}
        aria-describedby={`${id}-e`}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
          onChange?.(e.target.value);
        }}
        className={`h-[52px] w-full rounded-[14px] border-2 px-3.5 text-[16px] outline-none placeholder:text-black/30 ${error ? "border-[#F04452] bg-[#FFF0F1]" : "border-transparent bg-[#F2F4F6] focus:border-[var(--brand)]"}`}
      />
      {/* 글자가 생겨도 아래 내용이 밀리지 않도록 자리를 미리 둔다 */}
      <p id={`${id}-e`} role="alert" className="min-h-[22px] px-1 pt-1 text-[13px] text-[#D92D3F]">
        {error}
      </p>
    </motion.div>
  );
});
