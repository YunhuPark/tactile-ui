import type { ShellMotion } from "@/lib/generated/scaffold";
import type { ItemId } from "./catalog";

/** 기법을 이름 대신 '하고 싶은 일'로 찾게 하는 묶음. 내 앱에 바로 넣을 수 있는 것만 담는다. */
export const GOALS: { want: string; motions: ShellMotion[] }[] = [
  { want: "목록을 손으로 편하게 다루고 싶어요", motions: ["swipe-action-row", "context-menu", "magnetic-fab"] },
  { want: "기다리는 시간이 지루하지 않았으면 해요", motions: ["rubber-band-refresh", "morphing-action-button"] },
  { want: "잘 끝났다고 알려 주고 싶어요", motions: ["confetti-burst", "floating-pill"] },
  { want: "숫자를 쉽게 보고 고르게 하고 싶어요", motions: ["scrubbing-chart", "haptic-slider"] },
  { want: "설정을 켜고 끄는 맛이 있었으면 해요", motions: ["spring-toggle"] },
];

/** 넣은 뒤 폰에서 무엇을 해 보면 되는지. {cta} 는 그 화면의 주요 버튼 이름 */
export const TRY_IT: Record<ShellMotion, string> = {
  "swipe-action-row": "목록 한 줄을 왼쪽으로 쭉 밀어 보세요.",
  "context-menu": "목록 한 줄을 1초쯤 꾹 눌러 보세요.",
  "magnetic-fab": "둥근 + 버튼을 누르거나, 끌어서 반대쪽에 놓아 보세요.",
  "rubber-band-refresh": "화면을 아래로 쭉 당겼다 놓아 보세요.",
  "morphing-action-button": "[{cta}] 버튼을 눌러 보세요.",
  "confetti-burst": "[{cta}]를 끝까지 해 보세요. 끝나면 색종이가 터져요.",
  "floating-pill": "[{cta}]를 끝까지 해 보세요. 위쪽에 알림이 떠요.",
  "scrubbing-chart": "차트 위를 좌우로 훑어 보세요.",
  "haptic-slider": "[{cta}]를 하기 전에 수량 손잡이를 좌우로 끌어 보세요.",
  "spring-toggle": "스위치를 켜고 꺼 보세요.",
};

/** 모든 앱에 이미 들어 있는 것 */
export const BUILT_IN: ItemId[] = ["rolling-counter", "slide-to-act", "snapping-sheet", "collapsing-sliver-header", "hero-card"];
