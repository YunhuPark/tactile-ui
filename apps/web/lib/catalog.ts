import type { HapticType } from "./haptics";

export type ItemId =
  | "fintech-wallet"
  | "secure-onboarding"
  | "social-discovery"
  | "delivery-status"
  | "local-market"
  | "health-habit"
  | "media-reader"
  | "ai-assistant"
  | "rolling-counter"
  | "slide-to-act"
  | "snapping-sheet"
  | "collapsing-sliver-header"
  | "hero-card"
  | "swipe-action-row"
  | "morphing-action-button"
  | "spring-toggle"
  | "rubber-band-refresh"
  | "tactile-keypad"
  | "haptic-slider"
  | "scrubbing-chart"
  | "confetti-burst"
  | "swipe-card-deck"
  | "context-menu"
  | "floating-pill"
  | "magnetic-fab"
  | "skeleton-shimmer"
  | "container-transform"
  | "sticky-tab-sync"
  | "pinch-zoom"
  | "scrollytelling-bento"
  | "parallax-card"
  | "stacked-card-modal"
  | "reorder-list"
  | "undo-snackbar"
  | "expandable-tile"
  | "shake-field"
  | "snap-carousel"
  | "filter-chips"
  | "wheel-picker"
  | "double-tap-like"
  | "coach-mark"
  | "onboarding-intro"
  | "gooey-segmented"
  | "fan-card-stack";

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
    desc: "축소형 Sliver 잔액 헤더 + Rolling Counter + 최근 내역 Hero 카드 + Slide to Act 송금 시트. 간편 송금 앱의 첫 화면을 그대로 조립했다.",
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
    id: "secure-onboarding",
    kind: "kit",
    name: "Security & Onboarding Auth Kit",
    short: "인증 온보딩",
    desc: "스텝 진행률 바가 스프링으로 차오르며 약관 동의(Spring Toggle) → 보안 키패드로 PIN 만들기·확인 → Morphing 버튼으로 가입 → 성공 파동까지. 핀테크 가입 흐름을 그대로 조립했다.",
    file: "secure_onboarding_kit.dart",
    widget: "SecureOnboardingApp",
    haptics: [
      { at: "단계 이동·토글", type: "selectionClick" },
      { at: "키 누름", type: "lightImpact" },
      { at: "PIN 불일치", type: "mediumImpact" },
      { at: "PIN 완성·가입 완료", type: "heavyImpact" },
    ],
    rules: ["R1", "R3", "R4", "R5", "A1"],
    composed: ["spring-toggle", "tactile-keypad", "morphing-action-button"],
    try: "필수 약관 두 개를 켜고, 같은 PIN 을 두 번 입력한 뒤 가입을 마쳐 보세요. 두 번째에 다르게 입력하면 흔들려요.",
  },
  {
    id: "social-discovery",
    kind: "kit",
    name: "Social & Discovery Deck Kit",
    short: "소셜 발견",
    desc: "카드를 던져 좋아요·패스하고, 서로 좋아요면 축하 파티클과 함께 매칭 배너가 통통 튀어 들어온다. 매칭 목록은 길게 눌러 메시지·매칭 취소. Bouncy & Playful 페르소나(400/18).",
    file: "social_discovery_kit.dart",
    widget: "SocialDiscoveryApp",
    haptics: [
      { at: "메뉴 항목 고름", type: "selectionClick" },
      { at: "카드 임계점·메뉴 열림·매칭 취소", type: "mediumImpact" },
      { at: "카드 넘김·서로 좋아요(축하)", type: "heavyImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    composed: ["swipe-card-deck", "confetti-burst", "context-menu"],
    try: "카드를 오른쪽으로 던지거나 ♥를 눌러 보세요. 지우·서연·하은은 이미 나를 좋아해요. 위쪽 매칭 동그라미를 길게 누르면 메뉴가 떠요.",
  },
  {
    id: "delivery-status",
    kind: "kit",
    name: "Delivery & Live Status Kit",
    short: "배달 실시간 상태",
    desc: "지도 위 상태 시트에서 Morphing 버튼으로 주문하면, 위쪽 알약이 실시간 진행률을 보여 주고 라이더가 경로를 따라 움직인다. 도착하면 알약이 펼쳐지며 크게 알린다.",
    file: "delivery_status_kit.dart",
    widget: "DeliveryStatusApp",
    haptics: [
      { at: "주문 버튼 누름", type: "lightImpact" },
      { at: "시트 스냅·배달 단계 바뀜", type: "selectionClick" },
      { at: "주문 실패", type: "mediumImpact" },
      { at: "주문 완료·도착", type: "heavyImpact" },
    ],
    rules: ["R1", "R2", "R3", "R4", "R5", "A1"],
    composed: ["morphing-action-button", "floating-pill", "snapping-sheet"],
    try: "[주문하기]를 누르고 위쪽 알약과 지도 속 라이더를 지켜보세요. 알약을 눌러 펼치거나, 시트를 끌어 지도를 넓혀 볼 수 있어요.",
  },
  {
    id: "local-market",
    kind: "kit",
    name: "Local Commerce & Market Kit",
    short: "동네 마켓",
    desc: "동네 장터 배너가 스크롤에 시차를 두고 움직이고, 상품 행을 밀어 찜·채팅한다. 상세에서는 사진을 핀치로 확대하고, 옵션 시트를 위로 끌어 고른 뒤 구매. Bouncy & Playful 페르소나(400/18).",
    file: "local_market_kit.dart",
    widget: "LocalMarketApp",
    haptics: [
      { at: "찜·옵션 시트 열기", type: "lightImpact" },
      { at: "옵션 고름·시트 스냅·확대 한계", type: "selectionClick" },
      { at: "행 밀기 임계점·구매 실패", type: "mediumImpact" },
      { at: "끝까지 밀어 찜·구매 완료", type: "heavyImpact" },
    ],
    rules: ["R1", "R2", "R3", "R4", "R5", "A1"],
    composed: ["parallax-card", "swipe-action-row", "pinch-zoom", "snapping-sheet"],
    try: "목록을 스크롤해 배너의 시차를 보고, 상품 행을 왼쪽으로 끝까지 밀어 찜해 보세요. 상품을 눌러 사진을 두 번 탭하고 [옵션 선택]으로 시트를 열어 보세요.",
  },
  {
    id: "health-habit",
    kind: "kit",
    name: "Health & Habit Tracker Kit",
    short: "건강·습관",
    desc: "걸음·수면·습관 탭이 스크롤과 맞물리고, 주간 차트를 손가락으로 훑으면 그날 값이 크게 뜬다. 습관을 켤 때마다 완료율 링이 부드럽게 차오르고, 모두 채우면 크게 축하. Fluid & Editorial 페르소나(180/24).",
    file: "health_habit_kit.dart",
    widget: "HealthHabitApp",
    haptics: [
      { at: "탭 바뀜·차트 점 이동·토글", type: "selectionClick" },
      { at: "차트 잡기", type: "lightImpact" },
      { at: "오늘 습관 모두 완료", type: "heavyImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    composed: ["sticky-tab-sync", "scrubbing-chart", "spring-toggle"],
    try: "걸음 차트를 좌우로 훑어 보고, [습관] 탭을 눌러 남은 습관을 모두 켜 보세요. 오른쪽 위 링이 차올라요.",
  },
  {
    id: "media-reader",
    kind: "kit",
    name: "Media & Editorial Reader Kit",
    short: "미디어 플레이어",
    desc: "앨범 카드가 그대로 날아가 앨범 화면의 헤더가 되고, 곡을 고르면 미니 플레이어가 아래에서 부드럽게 떠오른다. 미니 플레이어를 누르면 전체 플레이어로 커지고, 10초 눈금 슬라이더로 탐색. Fluid & Editorial 페르소나(180/24).",
    file: "media_reader_kit.dart",
    widget: "MediaReaderApp",
    haptics: [
      { at: "곡 고름·탐색 눈금", type: "selectionClick" },
      { at: "앨범 열기·플레이어 열기·재생/일시정지", type: "lightImpact" },
      { at: "탐색 끝에 닿음", type: "mediumImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    composed: ["hero-card", "container-transform", "haptic-slider"],
    try: "앨범을 눌러 커버가 날아가는 걸 보고, 곡을 골라 미니 플레이어가 떠오르면 눌러서 전체 플레이어로 키워 보세요.",
  },
  {
    id: "ai-assistant",
    kind: "kit",
    name: "AI Assistant Workspace Kit",
    short: "AI 어시스턴트",
    desc: "입력창을 누르면 그대로 커져 작성 화면이 되고, 답을 기다리는 동안 스피너 대신 답변 모양의 자리가 빛난다. 칩은 누를 때마다 톡 걸리고, 답변을 길게 누르면 복사·다시 만들기. Crisp & Reliable 페르소나(320/30).",
    file: "ai_assistant_kit.dart",
    widget: "AiAssistantApp",
    haptics: [
      { at: "칩 누름", type: "selectionClick" },
      { at: "입력창 열기·보내기·다시 만들기", type: "lightImpact" },
      { at: "답변 메뉴 열림·답변 실패", type: "mediumImpact" },
    ],
    rules: ["R1", "R3", "R5", "A1"],
    composed: ["container-transform", "skeleton-shimmer", "context-menu"],
    try: "추천 칩을 눌러 바로 물어보고, 답변 아래 [더 짧게]를 눌러 보세요. 답변을 길게 누르면 메뉴가 떠요.",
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
  {
    id: "tactile-keypad",
    kind: "motion",
    name: "Tactile Keypad & PIN Input",
    short: "PinInput",
    desc: "키를 누르면 깊이감 있게 들어가고, PIN 점은 스프링으로 튀며 채워진다. 틀리면 점 줄이 흔들리며 비워진다. 보안 키패드(숫자 섞기)도 지원.",
    file: "tactile_keypad.dart",
    widget: "PinInput",
    haptics: [
      { at: "키 누름", type: "lightImpact" },
      { at: "입력 완료", type: "heavyImpact" },
      { at: "틀림", type: "mediumImpact" },
    ],
    rules: ["R1", "R3", "A1"],
    try: "아무 숫자 6자리를 눌러 보세요. 정답은 123456 이에요.",
  },
  {
    id: "haptic-slider",
    kind: "motion",
    name: "Haptic Slider & Stepper",
    short: "HapticSlider",
    desc: "눈금을 지날 때마다 딸깍(selectionClick), 끝에 닿으면 묵직하게(mediumImpact). 끄는 동안 가까운 눈금이 커지고 값 말풍선이 뜬다. 스테퍼는 숫자가 위아래로 굴러 바뀐다.",
    file: "haptic_slider.dart",
    widget: "HapticSlider",
    haptics: [
      { at: "눈금 통과", type: "selectionClick" },
      { at: "끝 도달", type: "mediumImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    try: "슬라이더를 천천히 끌어 보고, 인원 수를 바꿔 보세요.",
  },
  {
    id: "scrubbing-chart",
    kind: "motion",
    name: "Interactive Scrubbing Chart",
    short: "ScrubChart",
    desc: "차트를 문지르면 세로 가이드·점·툴팁이 따라오고, 위쪽 큰 숫자도 같이 바뀐다. 최고·최저점에선 더 또렷한 햅틱. 처음엔 선이 그려지며 나타난다.",
    file: "scrubbing_chart.dart",
    widget: "ScrubbingChart",
    haptics: [
      { at: "데이터 점 이동", type: "selectionClick" },
      { at: "최고·최저점", type: "lightImpact" },
    ],
    rules: ["R1", "R3", "R5", "A1"],
    try: "차트 위를 손가락으로 좌우로 문질러 보세요.",
  },
  {
    id: "confetti-burst",
    kind: "motion",
    name: "Confetti & Particle Burst",
    short: "Confetti",
    desc: "목표 달성 순간 heavyImpact 와 함께 종이 조각이 중력·공기저항을 받아 흩어진다. 터치를 막지 않고, 애니메이션 줄이기 설정이면 햅틱만.",
    file: "confetti_burst.dart",
    widget: "ConfettiBurst",
    haptics: [{ at: "축하", type: "heavyImpact" }],
    rules: ["R1", "R3"],
    try: "물 한 잔 마시기를 눌러 오늘 목표를 채워 보세요.",
  },
  {
    id: "swipe-card-deck",
    kind: "motion",
    name: "Tinder-style Physics Card Deck",
    short: "CardDeck",
    desc: "끄는 만큼 카드가 기울고 좋아요·패스 도장이 진해진다. 임계점에서 mediumImpact, 던지면 손을 뗀 속도 그대로 날아가고 뒤 카드가 올라온다. 버튼·스크린리더로도 같은 결정.",
    file: "swipe_card_deck.dart",
    widget: "SwipeCardDeck",
    haptics: [
      { at: "넘김 임계점", type: "mediumImpact" },
      { at: "카드 넘김", type: "heavyImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    try: "카드를 좌우로 끌거나 세게 던져 보고, 아래 버튼도 눌러 보세요.",
  },
  {
    id: "context-menu",
    kind: "motion",
    name: "Long-Press Context Menu & Blur",
    short: "ContextMenu",
    desc: "누르는 동안 살짝 눌려 들어가다, 길게 누름이 확정되면 배경이 블러되고 요소가 떠오르며 메뉴가 펼쳐진다. 화면 아래쪽 요소는 메뉴가 위로 열린다.",
    file: "context_menu.dart",
    widget: "TactileContextMenu",
    haptics: [
      { at: "메뉴 열림", type: "mediumImpact" },
      { at: "항목 선택", type: "selectionClick" },
    ],
    rules: ["R1", "R3", "A1"],
    try: "말풍선을 길게 눌러 보세요. (마우스는 오른쪽 클릭도 돼요)",
  },
  {
    id: "floating-pill",
    kind: "motion",
    name: "Dynamic Island / Floating Pill",
    short: "FloatingPill",
    desc: "배달·업로드 같은 진행 상황이 화면 위 알약에 머문다. 크기는 스프링으로 늘었다 줄고, 탭하면 펼쳐진다. 완료되면 heavyImpact 로 알리고 잠시 뒤 사라진다.",
    file: "floating_pill.dart",
    widget: "FloatingPillHost",
    haptics: [
      { at: "펼침", type: "lightImpact" },
      { at: "완료", type: "heavyImpact" },
    ],
    rules: ["R1", "R3", "R5"],
    try: "주문하기를 눌러 보고, 위쪽 알약을 탭해 펼쳐 보세요.",
  },
  {
    id: "magnetic-fab",
    kind: "motion",
    name: "Magnetic Floating Action Button",
    short: "MagneticFab",
    desc: "손가락을 따라오다 놓으면 던진 속도를 이어받아 가까운 좌우 가장자리로 달라붙는다. 끄는 동안 살짝 커지고 그림자가 깊어진다.",
    file: "magnetic_fab.dart",
    widget: "MagneticFab",
    haptics: [
      { at: "탭", type: "lightImpact" },
      { at: "가장자리에 붙음", type: "selectionClick" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    try: "연필 버튼을 화면 반대편으로 끌어다 놓아 보세요.",
  },
  {
    id: "skeleton-shimmer",
    kind: "motion",
    name: "Skeleton Shimmer Loading",
    short: "SkeletonShimmer",
    desc: "빙글빙글 스피너 대신, 곧 나타날 내용과 같은 모양의 자리에 빛이 흐른다. 내용이 오면 자리와 크로스페이드로 바뀐다. 스크린리더는 '불러오는 중' 한 번만 읽는다.",
    file: "skeleton_shimmer.dart",
    widget: "SkeletonSwitcher",
    haptics: [],
    rules: ["R2", "R5"],
    try: "새로고침을 눌러 로딩 자리와 내용이 바뀌는 순간을 보세요.",
  },
  {
    id: "container-transform",
    kind: "motion",
    name: "Container Transform (Morphing)",
    short: "ContainerTransform",
    desc: "누른 검색창이 그 자리에서 커지며 전체 화면이 된다. 모서리는 둥근 → 각진, 내용은 중간에 크로스페이드. 닫으면 원래 자리로 돌아간다.",
    file: "container_transform.dart",
    widget: "ContainerTransform",
    haptics: [{ at: "열림", type: "lightImpact" }],
    rules: ["R1", "R2"],
    try: "입력창을 눌러 열고, 왼쪽 위 화살표나 Esc 로 닫아 보세요.",
  },
  {
    id: "sticky-tab-sync",
    kind: "motion",
    name: "Sticky Section & Tab Sync",
    short: "StickyTabSync",
    desc: "탭 바가 위에 붙고, 스크롤하면 지금 보이는 섹션의 탭으로 밑줄이 스프링처럼 미끄러진다. 탭을 누르면 그 섹션으로 부드럽게 스크롤.",
    file: "sticky_tab_sync.dart",
    widget: "StickyTabSync",
    haptics: [{ at: "섹션 바뀜", type: "selectionClick" }],
    rules: ["R1", "R3"],
    try: "메뉴를 스크롤해 보고, 위쪽 탭도 눌러 보세요.",
  },
  {
    id: "pinch-zoom",
    kind: "motion",
    name: "Pinch-to-Zoom & Pan Canvas",
    short: "PinchZoom",
    desc: "손가락 사이 그 지점을 중심으로 확대된다. 1배·최대 배율이나 가장자리를 넘으면 고무줄처럼 버티다 놓는 순간 스프링으로 돌아온다. 두 번 탭하면 확대 ↔ 원래대로.",
    file: "pinch_zoom.dart",
    widget: "PinchZoom",
    haptics: [
      { at: "한계에 닿음", type: "selectionClick" },
      { at: "두 번 탭 확대", type: "lightImpact" },
    ],
    rules: ["R1", "R3", "R4", "A1"],
    try: "사진을 두 번 탭하거나, 트랙패드로 핀치·끌어 보세요. (+/− 키도 돼요)",
  },
  {
    id: "scrollytelling-bento",
    kind: "motion",
    name: "Scrollytelling Bento Grid",
    short: "ScrollytellingBento",
    desc: "화면이 고정된 채, 스크롤한 만큼 벤토 카드가 하나씩 떠오르고 아래 설명이 단계별로 바뀐다. 진행이 손가락에 묶여 있어 되감기도 자연스럽다.",
    file: "scrollytelling_bento.dart",
    widget: "ScrollytellingBento",
    haptics: [{ at: "단계 바뀜", type: "selectionClick" }],
    rules: ["R1", "R3"],
    try: "천천히 스크롤해 보고, 다시 위로 되감아 보세요.",
  },
  {
    id: "parallax-card",
    kind: "motion",
    name: "Parallax Card Stack",
    short: "ParallaxCard",
    desc: "목록을 스크롤하면 카드 속 배경은 느리게, 글자는 살짝 반대로 움직여 입체감이 생긴다. 다시 그리기 없이 그리기 단계에서만 움직여 긴 목록에서도 가볍다.",
    file: "parallax_card.dart",
    widget: "ParallaxCard",
    haptics: [],
    rules: ["R4"],
    try: "여행지 목록을 위아래로 스크롤해 보세요.",
  },
  {
    id: "stacked-card-modal",
    kind: "motion",
    name: "Stacked Card Sheet Modal",
    short: "StackedCardModal",
    desc: "모달이 스프링으로 올라오는 동안 뒤 화면은 살짝 작아지며 모서리가 둥글어진다. 손잡이를 끌어 내리면 뒤 화면도 함께 돌아오고, 속도·거리로 닫을지 정한다.",
    file: "stacked_card_modal.dart",
    widget: "showStackedCardModal",
    haptics: [
      { at: "열림", type: "lightImpact" },
      { at: "닫힘 임계점", type: "mediumImpact" },
    ],
    rules: ["R2", "R3", "R4"],
    try: "프로필 편집을 누르고, 손잡이를 끌어 내려 보세요.",
  },
  {
    id: "reorder-list",
    kind: "motion",
    name: "Reorder List",
    short: "ReorderList",
    desc: "손잡이를 잡으면 줄이 떠오르고, 이웃의 가운데를 넘을 때마다 이웃이 스프링으로 비켜선다. 놓으면 손의 속도를 이어받아 새 자리에 안착. 손잡이만 잡으므로 스크롤·스와이프·롱프레스와 충돌하지 않는다.",
    file: "reorder_list.dart",
    widget: "ReorderList",
    haptics: [{ at: "손잡이 잡음", type: "mediumImpact" }, { at: "자리 바뀜", type: "selectionClick" }, { at: "놓음", type: "lightImpact" }],
    rules: ["R1", "R3", "R4"],
    try: "오른쪽 손잡이(=)를 잡고 위아래로 끌어 보세요.",
  },
  {
    id: "undo-snackbar",
    kind: "motion",
    name: "Undo Snackbar",
    short: "UndoSnackbar",
    desc: "확인 창으로 막지 않고 바로 지운 뒤 4초 동안 되돌릴 수 있게 한다. 아래에서 스프링으로 올라와 남은 시간을 줄로 보여 주고, 아래로 쓸어내리면 닫힌다.",
    file: "undo_snackbar.dart",
    widget: "UndoSnackbarHost",
    haptics: [{ at: "되돌리기", type: "mediumImpact" }],
    rules: ["R3", "R4"],
    try: "한 줄을 지운 뒤 아래에 뜬 되돌리기를 눌러 보세요.",
  },
  {
    id: "expandable-tile",
    kind: "motion",
    name: "Expandable Tile",
    short: "ExpandableTile",
    desc: "누른 자리에서 내용 높이만큼 스프링으로 펼쳐지고 화살표가 뒤집힌다. 접힌 내용은 트리에서 빠져 스크린리더가 읽지 않는다.",
    file: "expandable_tile.dart",
    widget: "ExpandableTile",
    haptics: [{ at: "펼침·접힘", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "질문을 눌러 펼치고, 다시 눌러 접어 보세요.",
  },
  {
    id: "shake-field",
    kind: "motion",
    name: "Shake Field",
    short: "ShakeField",
    desc: "검증에 실패하면 뻣뻣한 스프링(1400/18)에 속도만 줘서 짧게 떨고, 테두리·이유 문장·포커스가 함께 온다. 고치기 시작하면 바로 풀린다.",
    file: "shake_field.dart",
    widget: "ShakeField",
    haptics: [{ at: "입력 오류", type: "mediumImpact" }],
    rules: ["R1", "R3"],
    try: "칸을 비운 채로 만들기를 눌러 보세요.",
  },
  {
    id: "snap-carousel",
    kind: "motion",
    name: "Snap Carousel",
    short: "SnapCarousel",
    desc: "다음 장이 살짝 보이는 88% 너비 카드가 한 장씩 스프링으로 걸린다. 가운데에서 멀수록 작아지고, 점은 손가락을 따라 늘어났다 줄어든다.",
    file: "snap_carousel.dart",
    widget: "SnapCarousel",
    haptics: [{ at: "장 바뀜", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "사진을 좌우로 밀거나 빠르게 튕겨 보세요.",
  },
  {
    id: "filter-chips",
    kind: "motion",
    name: "Filter Chips",
    short: "FilterChips",
    desc: "켜면 체크가 스프링으로 밀고 들어오며 이웃 버튼이 비켜선다. 여러 개를 함께 켤 수 있고, 모두 끄면 '전체'. 결과 목록은 FilterFade 가 새로 떠오르게 한다.",
    file: "filter_chips.dart",
    widget: "FilterChips",
    haptics: [{ at: "켜고 끔", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "버튼을 여러 개 켜고 꺼 보세요. 목록이 바로 바뀌어요.",
  },
  {
    id: "wheel-picker",
    kind: "motion",
    name: "Wheel Picker",
    short: "WheelPicker",
    desc: "열마다 따로 도는 바퀴. 던지면 관성으로 돌다가 칸에 걸리고, 가운데에서 멀수록 뒤로 말려 들어간다. 스크린리더는 늘리기/줄이기로 고른다.",
    file: "wheel_picker.dart",
    widget: "WheelPicker",
    haptics: [{ at: "칸 바뀜", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "날짜와 시간을 위아래로 돌려 보세요. 휙 던져도 돼요.",
  },
  {
    id: "double-tap-like",
    kind: "motion",
    name: "Double Tap Like",
    short: "DoubleTapLike",
    desc: "두 번 누른 바로 그 자리에서 하트가 스프링으로 튀어 오른 뒤 떠오르며 사라진다. 두 번 누르기는 켜기만 하고, 끄기는 하트 버튼이 맡아 스크린리더로도 쓸 수 있다.",
    file: "double_tap_like.dart",
    widget: "DoubleTapLike",
    haptics: [{ at: "좋아요", type: "mediumImpact" }, { at: "좋아요 취소", type: "selectionClick" }],
    rules: ["R1", "R3", "R4"],
    try: "사진을 톡톡 두 번 눌러 보세요.",
  },
  {
    id: "coach-mark",
    kind: "motion",
    name: "Coach Mark",
    short: "CoachMark",
    desc: "화면을 어둡게 하고 한 곳만 비춘 뒤 말풍선으로 설명한다. 비추는 자리가 다음 곳으로 스프링을 타고 옮겨 가며, 언제든 건너뛸 수 있다.",
    file: "coach_mark.dart",
    widget: "CoachMarkHost",
    haptics: [{ at: "다음", type: "selectionClick" }, { at: "끝", type: "lightImpact" }],
    rules: ["R1", "R3"],
    try: "말풍선의 다음을 눌러 하나씩 따라가 보세요.",
  },
  {
    id: "onboarding-intro",
    kind: "motion",
    name: "Onboarding Intro",
    short: "OnboardingIntro",
    desc: "옆으로 넘기는 소개 몇 장. 그림이 글보다 늦게 따라와 깊이가 생기고, 마지막 장에서 버튼이 '시작하기'로 바뀐다. 시작하면 화면이 앞으로 열리며 앱이 나타난다.",
    file: "onboarding_intro.dart",
    widget: "OnboardingIntro",
    haptics: [{ at: "장 바뀜", type: "selectionClick" }, { at: "시작하기", type: "mediumImpact" }],
    rules: ["R1", "R3", "R4"],
    try: "옆으로 밀거나 다음을 눌러 끝까지 넘겨 보세요.",
  },
  {
    id: "gooey-segmented",
    kind: "motion",
    name: "Gooey Segmented Control",
    short: "GooeySegmented",
    desc: "선택 표시의 앞쪽 가장자리는 빠르게, 뒤쪽은 늦게 따라와 탭 사이에서 끈적하게 늘어나고 가운데 목이 가늘어졌다가 끊어지듯 안착한다. 같은 탭을 다시 누르면 아무 일도 없다.",
    file: "gooey_segmented.dart",
    widget: "GooeySegmentedControl",
    haptics: [{ at: "탭 전환", type: "selectionClick" }],
    rules: ["R1", "R3", "R4", "A1"],
    try: "맨 오른쪽 탭을 눌러 선택 표시가 늘어나는 걸 보고, 0.2x 슬로우로 목이 가늘어지는 순간을 보세요.",
  },
  {
    id: "fan-card-stack",
    kind: "motion",
    name: "Fan Card Stack",
    short: "FanCardStack",
    desc: "겹쳐 쌓인 카드를 탭하면 카드마다 시차를 둔 스프링으로 부채꼴로 벌어진다. 하나를 고르면 선택 카드가 앞으로 오며 다시 접히고, 바깥을 누르면 선택 없이 접힌다.",
    file: "fan_card_stack.dart",
    widget: "FanCardStack",
    haptics: [{ at: "펼침·접힘", type: "lightImpact" }, { at: "선택", type: "selectionClick" }],
    rules: ["R1", "R3", "R4", "R6", "A1"],
    try: "카드 더미를 눌러 부채꼴로 펼친 뒤 다른 카드를 골라 보세요. 0.2x 슬로우로 바깥 카드가 늦게 따라오는 시차를 보세요.",
  },
];

export const byId = (id: string) => ITEMS.find((i) => i.id === id);


export const RULES: Record<string, string> = {
  R1: "No Instant State Jump",
  R2: "No Rigid Bottom Sheet",
  R3: "Mandatory Haptic Sync",
  R4: "Platform-Native Physics",
  R5: "Zero Dead-End Loading",
  R6: "No Silent State Change",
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
