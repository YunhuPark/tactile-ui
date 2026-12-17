import type { ShellMotion } from "@/lib/generated/scaffold";

/** 기법을 쓰이는 자리로 나눈 묶음. 내 앱에 바로 넣을 수 있는 것만 담는다. */
export const GOALS: { want: string; motions: ShellMotion[] }[] = [
  { want: "목록", motions: ["filter-chips", "swipe-action-row", "undo-snackbar", "reorder-list", "context-menu", "magnetic-fab"] },
  { want: "첫 안내", motions: ["onboarding-intro", "coach-mark"] },
  { want: "고르기 · 입력", motions: ["gooey-segmented", "fan-card-stack", "wheel-picker", "haptic-slider", "shake-field"] },
  { want: "사진 · 차트", motions: ["snap-carousel", "double-tap-like", "scrubbing-chart"] },
  { want: "기다림 · 완료", motions: ["rubber-band-refresh", "morphing-action-button", "confetti-burst", "floating-pill"] },
  { want: "설정", motions: ["spring-toggle", "expandable-tile"] },
];

/** 넣은 뒤 폰에서 무엇을 해 보면 되는지. {cta} 는 그 화면의 주요 버튼 이름, {delete} 는 이 앱에서 지우는 방법 */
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
  "reorder-list": "줄 오른쪽 손잡이(=)를 잡고 위아래로 끌어 보세요.",
  "undo-snackbar": "목록 한 줄을 {delete} 지운 뒤, 아래에 뜬 [되돌리기]를 눌러 보세요.",
  "expandable-tile": "화살표가 있는 줄을 눌러 펼쳐 보세요.",
  "shake-field": "이름 칸을 비운 채로 [{cta}]를 해 보세요. 칸이 흔들려요.",
  "snap-carousel": "맨 위 그림을 옆으로 밀어 보세요.",
  "filter-chips": "목록 위 버튼을 눌러 보세요. 두 개를 함께 켜도 돼요.",
  "wheel-picker": "[{cta}]를 하기 전에 날짜와 시간을 위아래로 돌려 보세요.",
  "double-tap-like": "목록 위 그림을 빠르게 두 번 눌러 보세요.",
  "gooey-segmented": "아래 탭을 눌러 보세요. 선택 표시가 젤리처럼 늘어나며 따라와요.",
  "fan-card-stack": "겹쳐 쌓인 카드를 눌러 부채꼴로 펼친 뒤, 하나를 골라 보세요.",
  "coach-mark": "말풍선의 [다음]을 눌러 보세요. 탭마다 무엇이 있는지 알려 줘요.",
  "onboarding-intro": "소개 화면을 옆으로 넘겨 보세요. 끝까지 보면 앱이 열려요.",
};
