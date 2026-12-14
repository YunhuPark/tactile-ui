"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Physics = {
  stiffness: number;
  damping: number;
  /** 0.2x 슬로우 모션 */
  slow: boolean;
  xray: boolean;
  brand: string;
};

export const DEFAULT_PHYSICS: Physics = {
  stiffness: 320,
  damping: 30,
  slow: false,
  xray: false,
  brand: "#3182F6",
};

type Ctx = { p: Physics; set: (patch: Partial<Physics>) => void };
const PhysicsCtx = createContext<Ctx>({ p: DEFAULT_PHYSICS, set: () => {} });

export function PhysicsProvider({ children, initial }: { children: ReactNode; initial?: Partial<Physics> }) {
  const [p, setP] = useState<Physics>({ ...DEFAULT_PHYSICS, ...initial });
  const value = useMemo(() => ({ p, set: (patch: Partial<Physics>) => setP((s) => ({ ...s, ...patch })) }), [p]);
  return <PhysicsCtx.Provider value={value}>{children}</PhysicsCtx.Provider>;
}

export const usePhysics = () => useContext(PhysicsCtx);

/** 시간 배율. 슬로우면 5배 느리게. */
export function useTimeScale() {
  return usePhysics().p.slow ? 5 : 1;
}

/**
 * 현재 페르소나 스프링. 슬로우 모드는 감쇠비를 유지한 채 시간만 5배 늘린다
 * (ω ∝ √k 이므로 k × 1/25, c × 1/5).
 */
export function useSpring() {
  const { p } = usePhysics();
  const s = p.slow ? 0.2 : 1;
  return useMemo(
    () => ({ type: "spring" as const, stiffness: p.stiffness * s * s, damping: p.damping * s, mass: 1 }),
    [p.stiffness, p.damping, s],
  );
}
