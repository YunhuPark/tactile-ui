import type { HapticType } from "./haptics";

export type ItemId =
  | "fintech-wallet"
  | "rolling-counter"
  | "slide-to-act"
  | "snapping-sheet"
  | "collapsing-sliver-header"
  | "hero-card"
  | "swipe-action-row"
  | "morphing-action-button"
  | "spring-toggle"
  | "rubber-band-refresh";

export type CatalogItem = {
  id: ItemId;
  kind: "kit" | "motion";
  name: string;
  short: string;
  desc: string;
  file: string;
  widget: string;
  haptics: { at: string; type: HapticType }[];
  rules: string[];
  composed?: ItemId[];
  try: string;
};

export const ITEMS: CatalogItem[] = [
  {
    id: "fintech-wallet",
    kind: "kit",
    name: "Fintech & Wallet Kit",
    short: "핀테크 정산",
    desc: "축소형 Sliver 잔액 헤더 + Rolling Counter + 최근 내역 Hero 카드 + Slide to Act 송금 시트. 토스형 금융 앱의 첫 화면을 그대로 조립했다.",
    file: "fintech_wallet_kit.dart",
    widget: "FintechWalletApp",
    haptics: [
      { at: "탭 전환", type: "selectionClick" },
      { at: "버튼·카드 눌림", type: "lightImpact" },
      { at: "송금 슬라이드 임계점", type: "mediumImpact" },
      { at: "송금 완료", type: "heavyImpact" },
    ],
    rules: ["R1", "R2", "R3", "R4", "R5", "T1", "T2"],
    composed: ["collapsing-sliver-header", "rolling-counter", "hero-card", "snapping-sheet", "slide-to-act"],
    try: "목록을 스크롤해 헤더가 줄어드는 걸 보고, [송금]을 눌러 시트를 위로 던진 뒤 슬라이드로 송금해 보세요.",
  },
  {
    id: "rolling-counter",
    kind: "motion",
    name: "Rolling Counter",
    short: "RollingNum",
    desc: "잔액·걸음 수가 바뀔 때 자릿수별로 주행거리계처럼 굴러간다. 왼쪽 자리부터 35ms씩 늦게 출발해 오른쪽 자리가 마지막에 멈춘다.",
    file: "rolling_counter.dart",
    widget: "RollingCounter",
    haptics: [],
    rules: ["R1"],
    try: "아래 버튼으로 금액을 바꿔 보세요. 0.2x 슬로우를 켜면 자릿수별 시차가 보입니다.",
  },
  {
    id: "slide-to-act",
    kind: "motion",
    name: "Slide to Act",
    short: "SlideToPay",
    desc: "확인 다이얼로그 대신 밀어서 확정한다. 90% 임계점에서 mediumImpact, 완료 시 heavyImpact, 못 미치면 스프링으로 복귀.",
    file: "slide_to_act.dart",
    widget: "SlideToAct",
    haptics: [
      { at: "임계점 90% 통과", type: "mediumImpact" },
      { at: "완료", type: "heavyImpact" },
    ],
    rules: ["R3", "R4"],
    try: "썸을 끝까지 밀어 보세요. 중간에 놓으면 스프링으로 돌아옵니다.",
  },
  {
    id: "snapping-sheet",
    kind: "motion",
    name: "Snapping Bottom Sheet",
    short: "SnapSheet",
    desc: "30% · 60% · 90% 세 높이에 달라붙는 시트. 손을 뗄 때 속도가 700px/s를 넘으면 위치와 상관없이 그 방향의 다음 스냅으로 간다.",
    file: "snapping_sheet.dart",
    widget: "SnappingSheet",
    haptics: [{ at: "스냅 도착", type: "selectionClick" }],
    rules: ["R2", "R3"],
    try: "시트 손잡이를 위아래로 끌거나 세게 던져 보세요. 60% 위로 올라가면 배경이 어두워집니다.",
  },
  {
    id: "collapsing-sliver-header",
    kind: "motion",
    name: "Collapsing Sliver Header",
    short: "SliverHeader",
    desc: "큰 타이틀이 스크롤에 맞춰 상단 바 가운데 타이틀로 줄어들며 고정된다. 로딩 자리에는 콘텐츠 모양의 Skeleton.",
    file: "collapsing_sliver_header.dart",
    widget: "CollapsingSliverHeader",
    haptics: [],
    rules: ["T2", "R5"],
    try: "화면을 스크롤해 보세요.",
  },
  {
    id: "hero-card",
    kind: "motion",
    name: "Hero Card Transition",
    short: "HeroCard",
    desc: "카드를 누르면 0.97로 눌렸다가 상세 화면 헤더로 끊김 없이 확장된다. 상세에서 오른쪽으로 밀면 돌아온다.",
    file: "hero_card.dart",
    widget: "HeroCard",
    haptics: [{ at: "카드 탭", type: "lightImpact" }],
    rules: ["T1"],
    try: "카드를 누르고, 상세 화면에서 오른쪽으로 스와이프해 돌아와 보세요.",
  },
  {
    id: "swipe-action-row",
    kind: "motion",
    name: "Swipeable Action Row",
    short: "SwipeRow",
    desc: "행을 왼쪽으로 밀면 보관·삭제 액션이 스프링으로 걸리고, 60% 넘게 끝까지 밀면 첫 액션이 바로 실행된다. 스크린리더는 사용자 지정 동작으로 같은 액션을 쓴다.",
    file: "swipe_action_row.dart",
    widget: "SwipeActionRow",
    haptics: [
      { at: "전체 스와이프 임계점", type: "mediumImpact" },
      { at: "액션 실행", type: "heavyImpact" },
    ],
    rules: ["R3", "R4", "A1"],
    try: "알림을 왼쪽으로 조금 밀어 보고, 끝까지 밀어 삭제해 보세요.",
  },
  {
    id: "morphing-action-button",
    kind: "motion",
    name: "Morphing Action Button",
    short: "MorphButton",
    desc: "버튼이 원으로 줄어들며 로딩을 보여 주고, 완료되면 체크를 그린다. 실패하면 좌우로 흔들리며 원래 버튼으로 돌아온다. 로딩 중 중복 탭은 막힌다.",
    file: "morphing_action_button.dart",
    widget: "MorphingActionButton",
    haptics: [
      { at: "누름", type: "lightImpact" },
      { at: "완료", type: "heavyImpact" },
      { at: "실패", type: "mediumImpact" },
    ],
    rules: ["R1", "R3", "R5"],
    try: "결제하기를 눌러 보고, 실패 시뮬레이션을 켠 뒤 다시 눌러 보세요.",
  },
  {
    id: "spring-toggle",
    kind: "motion",
    name: "Spring Toggle & Switch",
    short: "SpringToggle",
    desc: "손잡이가 살짝 튕기며(Bouncy 400/18) 반대편에 붙는다. 누르는 동안 손잡이가 늘어나고, 끌어서 넘길 수도 있다.",
    file: "spring_toggle.dart",
    widget: "SpringToggle",
    haptics: [{ at: "값 변경", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "스위치를 누르거나 손잡이를 끌어 넘겨 보세요.",
  },
  {
    id: "rubber-band-refresh",
    kind: "motion",
    name: "Rubber-band Pull-to-Refresh",
    short: "RubberRefresh",
    desc: "당길수록 무거워지는 고무줄 저항으로 140px 에 점근한다. 72px 를 넘기면 원이 닫히며 mediumImpact, 새로고침이 끝나면 스프링으로 제자리.",
    file: "rubber_band_refresh.dart",
    widget: "RubberBandRefresh",
    haptics: [
      { at: "당김 임계점", type: "mediumImpact" },
      { at: "새로고침 완료", type: "lightImpact" },
    ],
    rules: ["R1", "R3", "R4"],
    try: "목록 맨 위에서 아래로 끌어당겼다 놓아 보세요.",
  },
];

export const byId = (id: string) => ITEMS.find((i) => i.id === id);

export const UPCOMING_KITS = [
  "Local Commerce & Market",
  "Social & Discovery Deck",
  "Health & Habit Tracker",
  "Delivery & Live Status",
  "Media & Editorial Reader",
  "Security & Onboarding Auth",
  "AI Assistant Workspace",
];

export const RULES: Record<string, string> = {
  R1: "No Instant State Jump",
  R2: "No Rigid Bottom Sheet",
  R3: "Mandatory Haptic Sync",
  R4: "Platform-Native Physics",
  R5: "Zero Dead-End Loading",
  T1: "Hero 공유 요소 전환",
  T2: "Collapsing 헤더",
  A1: "스크린리더 대체 수단",
};

export const PERSONAS = [
  { id: "crisp", label: "Crisp & Reliable", stiffness: 320, damping: 30 },
  { id: "bouncy", label: "Bouncy & Playful", stiffness: 400, damping: 18 },
  { id: "fluid", label: "Fluid & Editorial", stiffness: 180, damping: 24 },
] as const;

export const NPX = "npx tactile-ui@latest init --framework flutter";
