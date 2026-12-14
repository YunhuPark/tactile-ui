// Flutter HapticFeedback 과 같은 이름. 모바일 브라우저(안드로이드)는 실제로 진동하고,
// 데스크톱 쇼케이스는 'tactile-haptic' 이벤트로 화면에 표시한다.
export type HapticType = "lightImpact" | "mediumImpact" | "heavyImpact" | "selectionClick";

export const HAPTIC_COLOR: Record<HapticType, string> = {
  selectionClick: "#8B95A1",
  lightImpact: "#3182F6",
  mediumImpact: "#F59F00",
  heavyImpact: "#F04452",
};

const PATTERN: Record<HapticType, number> = {
  selectionClick: 6,
  lightImpact: 10,
  mediumImpact: 20,
  heavyImpact: 35,
};

export function haptic(type: HapticType) {
  if (typeof window === "undefined") return;
  try {
    navigator.vibrate?.(PATTERN[type]);
  } catch {
    /* 일부 브라우저는 사용자 제스처 밖 vibrate 를 막는다 */
  }
  window.dispatchEvent(new CustomEvent<HapticType>("tactile-haptic", { detail: type }));
}
