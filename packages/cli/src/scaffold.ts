// Tactile App Shell 생성기 — AppSpec(JSON) → lib/tactile/app_shell.dart
// 의존성 없는 순수 TS. CLI(tactile-ui scaffold)와 웹 AI Director 가 같은 파일을 쓴다.
// (웹은 apps/web/scripts/sync-sources.mjs 가 이 파일을 복사해 간다.)
//
// LLM 은 스펙만 만든다. Dart 코드는 여기서 결정적으로 생성되므로 항상 컴파일된다.

import { frameInfo, mergeDartImports, mergeJsImports, pruneUnused } from "./frames.js";
import { dartFrame } from "./frames-dart.js";
import { rnFrame } from "./frames-rn.js";
import { dartPath, ICON_PATHS, ICON_PNGS } from "./icons.js";

export { FRAME_KINDS, FRAME_NAMES, frameInfo, type FrameInfo, type FrameKind } from "./frames.js";

export type Persona = "crisp" | "bouncy" | "fluid";
export type ScreenKind = "dashboard" | "feed" | "action" | "profile";
export type IconName =
  | "home" | "search" | "favorite" | "person" | "chat" | "shopping" | "wallet"
  | "chart" | "settings" | "explore" | "play" | "calendar" | "list" | "notifications";

export type TabSpec = {
  label: string;
  icon: IconName;
  kind: ScreenKind;
  title: string;
  subtitle: string;
  sectionLabel: string;
  metricLabel: string;
  metricValue: number;
  metricSuffix: string;
  ctaLabel: string;
  items: string[];
};

export type AppSpec = {
  appName: string;
  tagline: string;
  persona: Persona;
  personaReason: string;
  brandColor: string;
  tabs: TabSpec[];
  /** 기본 구성 위에 더 넣을 기법. 어느 탭에 들어가는지는 motionTabs 가 정한다. */
  motions: ShellMotion[];
  /** 화면 모양. card: 흰 카드, photo: 큰 사진, bold: 진한 색 블록 */
  look: Look;
  /** 분야 이름(FRAME_KINDS 의 키). 있으면 첫 탭이 그 분야에 맞는 화면으로 바뀐다. */
  frame?: string;
};

export type Look = "card" | "photo" | "bold";
export const LOOK_IDS: readonly Look[] = ["card", "photo", "bold"];

/** 앱 뼈대에 골라 넣을 수 있는 기법 → 들어가는 화면 종류. (기본 5종은 항상 들어 있어 여기 없다) */
export const SHELL_MOTIONS = {
  "swipe-action-row": ["dashboard", "feed"],
  "context-menu": ["dashboard", "feed"],
  "rubber-band-refresh": ["dashboard", "feed"],
  "magnetic-fab": ["feed", "dashboard"],
  "scrubbing-chart": ["dashboard"],
  "morphing-action-button": ["dashboard", "action"],
  "confetti-burst": ["dashboard", "action"],
  "floating-pill": ["dashboard", "action"],
  "haptic-slider": ["dashboard", "action"],
  "spring-toggle": ["profile"],
  "reorder-list": ["dashboard", "feed"],
  "undo-snackbar": ["dashboard", "feed"],
  "expandable-tile": ["profile"],
  "shake-field": ["dashboard", "action"],
  "snap-carousel": ["feed", "dashboard"],
  "filter-chips": ["feed", "dashboard"],
  "wheel-picker": ["action", "dashboard"],
  "fan-card-stack": ["action", "dashboard"],
  "double-tap-like": ["feed", "dashboard"],
  // 아래 둘과 tactile-keypad 는 탭 하나가 아니라 앱 전체를 덮는다. gooey-segmented 는 탭바 자체를 바꾼다.
  "gooey-segmented": ["dashboard", "feed", "action", "profile"],
  "coach-mark": ["dashboard", "feed", "action", "profile"],
  "onboarding-intro": ["dashboard", "feed", "action", "profile"],
  "skeleton-shimmer": ["dashboard", "feed"],
  "container-transform": ["feed", "dashboard"],
  "swipe-card-deck": ["feed", "dashboard"],
  "parallax-card": ["feed", "dashboard"],
  "scrollytelling-bento": ["dashboard", "feed"],
  // 목록을 눌러 연 상세 화면에 들어간다.
  "pinch-zoom": ["dashboard", "feed"],
  "sticky-tab-sync": ["dashboard", "feed"],
  "stacked-card-modal": ["profile"],
  // 앱 전체를 덮는다.
  "tactile-keypad": ["dashboard", "feed", "action", "profile"],
  // 홈의 숫자 옆에 목표 링, 주요 버튼을 끝내면 나타나는 진행 단계
  "progress-ring": ["dashboard"],
  "live-tracker": ["dashboard"],
  "flip-card": ["dashboard", "feed"],
  // 고르기 화면을 한 질문씩 나눈다
  "step-wizard": ["action"],
  // 홈 카드: 한 글자씩 나오는 답(주요 버튼을 끝내면) · 실시간 숫자 · 숨쉬기 원 · 떠오르는 하트
  "streaming-text": ["dashboard"],
  "value-flash": ["dashboard"],
  "breathing-circle": ["dashboard"],
  "floating-hearts": ["dashboard"],
  // 목록 위: 작은 재생 막대. 홈 카드: 지도 핀 · 카메라 찾기 틀 · 누르고 비교 · 책장 넘기기
  "mini-player": ["dashboard", "feed"],
  "drag-pin": ["dashboard"],
  "scan-frame": ["dashboard"],
  "hold-compare": ["dashboard"],
  "page-turn": ["dashboard"],
} as const satisfies Record<string, readonly ScreenKind[]>;
export type ShellMotion = keyof typeof SHELL_MOTIONS;
export const SHELL_MOTION_IDS = Object.keys(SHELL_MOTIONS) as ShellMotion[];

const FIRST_KIND_ONLY: readonly ShellMotion[] = [
  "magnetic-fab", "snap-carousel", "filter-chips", "wheel-picker", "double-tap-like",
  "container-transform", "swipe-card-deck", "parallax-card", "scrollytelling-bento", "fan-card-stack", "flip-card", "mini-player",
];

/** 이 기법이 들어가는 탭 번호들. 비어 있으면 이 앱에는 놓을 화면이 없다. */
export function motionTabs(spec: Pick<AppSpec, "tabs"> & { frame?: string }, id: ShellMotion): number[] {
  // 분야 화면이 있으면 첫 탭은 그 화면이 차지하므로 고른 기법을 두지 않는다.
  const first = frameInfo(spec.frame) ? 1 : 0;
  // 음악 화면은 재생 막대를 모든 탭 위에 이미 띄운다. 카드로 또 넣지 않는다.
  if (id === "mini-player" && frameInfo(spec.frame)?.kind === "music") return [];
  // 부채꼴 카드는 두 장 이상 있어야 펼칠 수 있다.
  const at = (kinds: readonly ScreenKind[]) =>
    spec.tabs.flatMap((t, i) => (i >= first && kinds.includes(t.kind) && (id !== "fan-card-stack" || t.items.length >= 2) ? [i] : []));
  // 이 기법들은 첫 번째로 적은 종류의 탭에만 둔다. 그런 탭이 없을 때만 홈에 둔다(홈에는 이미 주요 버튼과 숫자가 있다).
  if (FIRST_KIND_ONLY.includes(id)) {
    const [first, ...rest] = SHELL_MOTIONS[id];
    const best = at([first]);
    return best.length ? best : at(rest);
  }
  return at(SHELL_MOTIONS[id]);
}

/** 고른 기법 중 실제로 앱에 들어가는 것 */
export const activeMotions = (spec: Pick<AppSpec, "tabs" | "motions"> & { frame?: string }) => spec.motions.filter((m) => motionTabs(spec, m).length > 0);

/** 분야 화면이 쓰는 템플릿(모션 id). 분야 화면이 없으면 빈 목록 */
export function frameMotions(spec: Pick<AppSpec, "frame">, framework: "flutter" | "react-native" = "flutter"): string[] {
  const info = frameInfo(spec.frame);
  if (!info) return [];
  return (framework === "flutter" ? dartFrame(info.kind, spec.frame!) : rnFrame(info.kind, spec.frame!)).motions;
}

/** 첫 탭을 뺀 나머지 탭의 화면 종류(분야 화면이 있을 때). 없으면 모든 탭 */
const shellKinds = (s: AppSpec) => new Set(s.tabs.filter((_, i) => !(i === 0 && frameInfo(s.frame))).map((t) => t.kind));

/** 스위치로 바꿀 만한 설정 항목 번호. 없으면 첫 항목. */
export function toggleItems(t: Pick<TabSpec, "items">): number[] {
  const hit = t.items.flatMap((x, i) => (/알림|푸시|모드|자동|소리|진동|잠금|동의|위치/.test(x) ? [i] : []));
  return hit.length ? hit : [0];
}

/** 내 정보 화면에서 스위치로 보여 줄 항목. 펼치는 칸도 골랐다면 적어도 하나는 남겨 둔다. */
export function switchItems(t: Pick<TabSpec, "items">, keepTile: boolean): number[] {
  const hit = toggleItems(t);
  return keepTile && hit.length > 1 && hit.length === t.items.length ? hit.slice(0, -1) : hit;
}

/** 되돌리기 알림은 지우는 방법(밀기·길게 누르기)이 있어야 뜬다. 둘 다 없으면 밀어서 지우기를 함께 넣는다. */
export function withDeleteSource(motions: readonly ShellMotion[]): ShellMotion[] {
  const alone = motions.includes("undo-snackbar") && !motions.includes("swipe-action-row") && !motions.includes("context-menu");
  return SHELL_MOTION_IDS.filter((m) => motions.includes(m) || (alone && m === "swipe-action-row"));
}

/** 입력 칸 예시 */
export const FIELD = { label: "이름", error: "이름을 적어 주세요", fail: "빈칸을 채워 주세요" };
/** 넘기는 사진 자리에 쓸 항목 수와 글자 */
export const PHOTO_COUNT = 4;
export const photoTitle = (item: string) => `추천 · ${item}`;
/** 필터 버튼 예시. 항목을 차례로 나눠 담는다(실제 앱에서는 항목의 진짜 분류를 쓴다). */
const FILTERS = ["새로운", "자주 찾는", "저장한"];
export function filterGroups(t: Pick<TabSpec, "items">): { label: string; items: number[] }[] {
  const n = Math.min(FILTERS.length, t.items.length);
  return FILTERS.slice(0, n).map((label, k) => ({ label, items: t.items.flatMap((_, j) => (j % n === k ? [j] : [])) }));
}
/** 돌려서 고르는 날짜·시간 */
export const WHEN = {
  labels: ["날짜", "시간"],
  days: ["오늘", "내일", "모레", "3일 뒤", "4일 뒤", "5일 뒤", "6일 뒤"],
  times: ["오전 9시", "오전 10시", "오전 11시", "낮 12시", "오후 1시", "오후 2시", "오후 3시", "오후 4시", "오후 5시", "오후 6시"],
};
/** 부채꼴 카드로 고를 때 보여 줄 항목 수와 카드 크기. 선택 칩 자리를 대신하므로 화면 안에 들어가는 크기로 줄인다. */
/** 목표 링: 지금 값이 목표의 70%쯤 되도록 보기 좋은 목표를 잡는다. 12,480 → 20,000 */
export function ringGoal(value: number): number {
  if (value <= 0) return 10;
  const raw = value / 0.72;
  const unit = 10 ** Math.floor(Math.log10(raw)) / 2;
  return Math.max(1, Math.ceil(raw / unit) * unit);
}
export const ringLabel = (t: Pick<TabSpec, "metricLabel">) => `${t.metricLabel} 목표`;

/** 진행 단계. 주요 버튼을 끝내면 나타나 TRACK.everyMs 마다 한 단계씩 넘어간다. */
export const TRACK = {
  steps: ["접수", "준비 중", "거의 다 됐어요", "완료"],
  eta: ["약 9분 남음", "약 6분 남음", "약 2분 남음", ""],
  everyMs: 3000,
  title: (t: Pick<TabSpec, "ctaLabel">) => `${t.ctaLabel} 진행 상황`,
};

/** 뒤집는 카드: 앞면은 제목, 뒷면은 목록 첫 줄 */
export const FLIP = {
  front: (t: Pick<TabSpec, "sectionLabel">) => (/^오늘/.test(t.sectionLabel) ? t.sectionLabel : `오늘의 ${t.sectionLabel}`),
  hint: "눌러서 뒤집기",
  back: (t: Pick<TabSpec, "items">) => t.items[0] ?? "",
};

/** 한 화면 한 질문: 고르기 → (날짜·수량) → 확인 */
export const WIZARD = { more: "자세히 정해 주세요", check: "마지막으로 확인해 주세요" };

/** 한 글자씩 나오는 답: 주요 버튼을 끝내면 홈에 결과 카드가 생긴다 */
export const STREAM = {
  title: (t: Pick<TabSpec, "ctaLabel">) => `${t.ctaLabel} 결과`,
  text: (t: Pick<TabSpec, "items">) => `「${t.items[0] ?? "요청"}」에 대한 답이에요. 핵심부터 한 줄씩 차근차근 보여 드릴게요.`,
};

/** 실시간 숫자: 목록 앞 세 줄의 등락이 everyMs 마다 steps 만큼 바뀐다. 실제 앱: 서버가 보내 주는 값 */
export const LIVE = {
  title: "실시간",
  everyMs: 2500,
  steps: [0.3, -0.2, 0.4, -0.5, 0.1],
  start: [1.2, -0.8, 3.4],
};
/** 이름 끝에 붙은 등락(예: "가상전자 +1.2%")은 떼어 처음 값으로 쓴다 */
export const liveRows = (t: Pick<TabSpec, "items">) =>
  t.items.slice(0, 3).map((it, j) => {
    const m = /^(.*?)\s*([+-]?\d+(?:\.\d+)?)%$/.exec(it);
    return m && m[1] ? { name: m[1], value: Number(m[2]) } : { name: it, value: LIVE.start[j] };
  });
export const liveFmt = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
/** 등락의 차이는 %p(퍼센트포인트)로 쓴다 */
export const liveDiff = (d: number) => `${d.toFixed(1)}%p`;
/** n 번째 바뀜 뒤의 값 */
export const liveNext = (vals: number[], n: number) => vals.map((v, j) => Math.round((v + LIVE.steps[(n + j) % LIVE.steps.length]) * 10) / 10);

/** 숨쉬기 원 카드 */
export const BREATHE = { title: "숨 고르기", start: "시작", stop: "멈추기", count: (n: number) => `${n}번 쉬었어요` };

/** 떠오르는 하트 카드 */
export const HEARTS = { title: "함께 응원해요", label: "응원하기", base: 1280 };

/** 목록 한 줄의 이름만. "몬스테라 · 오늘 물 주기" → "몬스테라" */
const head = (t: Pick<TabSpec, "items">, fallback: string) => (t.items[0] ?? "").split(" · ")[0].trim() || fallback;

/** 작은 재생 막대: 목록 첫 줄을 재생 중인 것으로 둔다 */
export const PLAYER = {
  track: (t: Pick<TabSpec, "items">) => head(t, "지금 재생 중"),
  sub: (t: Pick<TabSpec, "sectionLabel">) => t.sectionLabel,
};

/** 지도 핀: 지도(한 변 520) 위 고를 수 있는 장소. 실제 앱: 지도 SDK 와 주변 장소 */
export const PIN = {
  title: "위치 고르기",
  start: 1,
  spots: [
    { x: 140, y: 100, label: "역 1번 출구 앞" },
    { x: 300, y: 228, label: "공원 정문" },
    { x: 430, y: 372, label: "도서관 건너편" },
    { x: 180, y: 380, label: "시장 입구" },
  ],
};

/** 카메라 찾기 틀: 찍기를 누르면 찾는 중 → ms 뒤 찾음. 실제 앱: 카메라와 인식 결과 */
export const SCAN = {
  title: "사진으로 찾기",
  hint: "틀 안에 맞춰 주세요",
  wait: "찾는 중…",
  found: (t: Pick<TabSpec, "items">) => `${head(t, "찾는 것")} 같아요`,
  shoot: "찍기",
  again: "다시 찍기",
  ms: 1800,
};

/** 누르고 있으면 원본 */
export const COMPARE = {
  title: "바꾸기 전과 비교",
  label: (t: Pick<TabSpec, "items">) => `${head(t, "적용한")} 모습`,
};

/** 책장 넘기기: 목록 첫 줄을 읽던 것으로 두고 세 장을 넘긴다 */
export const PAGE = {
  title: "이어 읽기",
  label: (t: Pick<TabSpec, "items">) => head(t, "읽던 글"),
  pages: (t: Pick<TabSpec, "items">) => [
    `「${head(t, "읽던 글")}」 첫 장이에요. 오른쪽을 누르거나 왼쪽으로 밀면 다음 장으로 넘어가요.`,
    "둘째 장이에요. 왼쪽을 누르면 앞 장으로 돌아가요.",
    "마지막 장이에요. 다음에 열어도 읽던 곳부터 보여 드려요.",
  ],
};

export const FAN_COUNT = 5;
export const FAN_CARD = { width: 150, height: 190 };
/** 처음 온 사람에게 이 탭을 소개하는 한 줄 */
export const tabLine = (t: Pick<TabSpec, "kind" | "ctaLabel">) =>
  ({
    dashboard: "중요한 숫자와 새 소식을 한눈에 볼 수 있어요.",
    feed: "목록을 둘러보고, 누르면 자세히 볼 수 있어요.",
    action: `[${t.ctaLabel}] 버튼이 여기 있어요. 고르고 바로 해 보세요.`,
    profile: "내 정보를 보고 설정을 바꿀 수 있어요.",
  })[t.kind];
/** 첫 실행 소개 화면에 넣을 장. icon 이 없으면 앱 이름 첫 글자를 그린다. */
export const introPages = (s: Pick<AppSpec, "appName" | "tagline" | "tabs">): { icon?: IconName; title: string; text: string }[] => [
  { title: s.appName, text: s.tagline || "만나서 반가워요. 무엇을 할 수 있는지 보여 드릴게요." },
  ...s.tabs.slice(0, 2).map((t) => ({ icon: t.icon, title: t.title, text: tabLine(t) })),
];
/** 비밀번호 잠금 예시 */
export const LOCK = { pin: "1234", title: "비밀번호 (예시 1234)" };
/** 검색창 안내 글 */
export const SEARCH = { hint: "찾고 싶은 것을 적어 보세요", empty: "찾는 것이 없어요" };
/** 좌우로 넘기는 카드를 다 봤을 때 */
export const DECK = { empty: "모두 봤어요", again: "처음부터 다시" };
/** 스크롤하며 보는 앱 소개로 들어가는 줄 */
export const STORY = { open: "앱 둘러보기", done: "시작하기" };
/** 내 정보 수정 창 */
export const EDIT = { name: "내 이름", open: "수정", title: "내 정보 수정", save: "저장" };
/** 목록에서 연 상세 화면의 탭과 줄 */
export const DETAIL = {
  line: "여기에 내용이 들어가요.",
  sections: [
    { label: "소개", lines: ["특징", "구성", "이런 분께 좋아요"] },
    { label: "이용", lines: ["이용 방법", "이용 시간", "준비물"] },
    { label: "후기", lines: ["별점", "최근 후기", "사진 후기"] },
    { label: "문의", lines: ["자주 묻는 질문", "취소와 변경", "연락처"] },
  ],
};
/** 시트 안에 놓는 것이 많을수록 처음부터 높게 연다. 칸도 바퀴도 없으면 null(기본 높이). */
const sheetDetents = (field: boolean, slider: boolean, wheel: boolean, fan = false) => {
  if (fan) return "[0.92, 0.96]"; // 부채꼴 카드는 높이를 많이 쓴다. 시트 안은 스크롤된다.
  if (wheel) return field ? (slider ? "[0.9, 0.95]" : "[0.86, 0.94]") : slider ? "[0.76, 0.94]" : "[0.62, 0.92]";
  return field ? (slider ? "[0.84, 0.94]" : "[0.7, 0.92]") : "[0.52, 0.9]";
};
/** 펼친 칸에 들어갈 예시 글 */
export const tileBody = (item: string) => `'${item}'에 대한 설명이 들어갈 자리예요. 실제 내용으로 바꿔 주세요.`;

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
/** 브랜드 색에서 조금씩 색조를 돌린 [밝은 색, 어두운 색]. 사진이 들어갈 자리에 쓴다. */
export function photoColors(brand: string, i: number): [string, string] {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(brand.slice(k, k + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const hue = d === 0 ? 210 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  const h = (hue + i * 38) % 360;
  const at = (l: number) => {
    const c = (1 - Math.abs(2 * l - 1)) * 0.62;
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      return (l - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
    };
    return "#" + hex2(f(0)) + hex2(f(8)) + hex2(f(4));
  };
  return [at(0.62), at(0.4)];
}
const shade = (hex: string, f: number) => "#" + [1, 3, 5].map((k) => hex2(parseInt(hex.slice(k, k + 2), 16) * f)).join("");
/** 홈 맨 위 큰 카드의 색. photo 는 위에서 아래로 짙어지는 사진, bold 는 흰 글자가 읽히게 어둡게 한 브랜드 색 */
export function heroColors(look: Look, brand: string): { bg: [string, string]; ink: string; muted: string; button: string; buttonInk: string } {
  if (look === "card") return { bg: ["#FFFFFF", "#FFFFFF"], ink: "#191F28", muted: "rgba(0,0,0,0.5)", button: brand, buttonInk: "#FFFFFF" };
  const [a, b] = photoColors(brand, 0);
  const bg: [string, string] = look === "photo" ? [a, shade(b, 0.78)] : [shade(brand, 0.7), shade(brand, 0.7)];
  return { bg, ink: "#FFFFFF", muted: "rgba(255,255,255,0.82)", button: "#FFFFFF", buttonInk: bg[1] };
}
/** photo 모양에서 목록 줄 앞에 놓는 작은 사진의 색. 항목 번호 % 4 로 고른다 */
export const thumbColors = (brand: string) => [0, 1, 2, 3].map((j) => photoColors(brand, j));
/** 어두운 알림 위에서 읽히도록 흰색을 섞은 브랜드 색 */
export const tint = (brand: string) => "#" + [1, 3, 5].map((k) => hex2(parseInt(brand.slice(k, k + 2), 16) * 0.55 + 255 * 0.45)).join("");

/** 홈 숫자까지 올라오는 일주일 예시 값 */
const WEEK = ["월", "화", "수", "목", "금", "토", "일"];
export const weekPoints = (value: number) =>
  // 개수처럼 작은 숫자는 폭을 넓게 잡아야 반올림해도 평평해지지 않는다.
  (value < 20 ? [0.2, 0.5, 0.3, 0.7, 0.5, 0.9, 1] : [0.52, 0.64, 0.58, 0.76, 0.7, 0.9, 1]).map((k, i) => ({ label: WEEK[i], value: Math.round(value * k) }));

export const PERSONA_PHYSICS: Record<Persona, { label: string; stiffness: number; damping: number; color: string }> = {
  crisp: { label: "Crisp & Reliable", stiffness: 320, damping: 30, color: "#3182F6" },
  bouncy: { label: "Bouncy & Playful", stiffness: 400, damping: 18, color: "#FF6F0F" },
  fluid: { label: "Fluid & Editorial", stiffness: 180, damping: 24, color: "#7C5CFF" },
};

/** 주요 버튼을 끝까지 밀었을 때 홈 숫자가 늘어나는 폭. 금액은 1,000씩, "예약 3건" 같은 개수는 1씩. */
export const metricStep = (value: number) => (value >= 10_000 ? 1000 : 1);

export const SCREEN_KINDS: Record<ScreenKind, string> = {
  dashboard: "요약 수치(Rolling Counter) + 주요 액션(시트 + Slide to Act) + 목록(Hero)",
  feed: "카드 목록(Hero 전환) 중심 탐색 화면",
  action: "선택 칩 + Slide to Act 로 확정하는 실행 화면",
  profile: "설정·프로필 목록 화면",
};

export const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[];

/* ───────────── 스펙 정규화 (LLM 출력을 믿지 않는다) ───────────── */

const str = (v: unknown, fallback: string, max = 40) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim() : "";
  return (s || fallback).slice(0, max);
};
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

export function normalizeSpec(raw: unknown): AppSpec {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const persona = pick(r.persona, ["crisp", "bouncy", "fluid"] as const, "crisp");
  const color = typeof r.brandColor === "string" && /^#[0-9a-fA-F]{6}$/.test(r.brandColor.trim())
    ? r.brandColor.trim().toUpperCase()
    : PERSONA_PHYSICS[persona].color;

  const rawTabs = Array.isArray(r.tabs) ? r.tabs.slice(0, 4) : [];
  const tabs = rawTabs.map((t, i): TabSpec => {
    const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
    const kind = pick(o.kind, ["dashboard", "feed", "action", "profile"] as const, i === 0 ? "dashboard" : "feed");
    const items = (Array.isArray(o.items) ? o.items : [])
      .map((x) => str(x, "", 28))
      .filter(Boolean)
      .slice(0, 8);
    const label = str(o.label, `탭 ${i + 1}`, 8);
    const value = Number(o.metricValue);
    return {
      label,
      icon: pick(o.icon, ICON_NAMES, ICON_NAMES[i % ICON_NAMES.length]),
      kind,
      title: str(o.title, label, 16),
      subtitle: str(o.subtitle, "", 24),
      sectionLabel: str(o.sectionLabel, "최근 항목", 16),
      metricLabel: str(o.metricLabel, "합계", 16),
      metricValue: Number.isFinite(value) ? Math.max(0, Math.min(999_999_999, Math.round(value))) : 12_480,
      metricSuffix: str(o.metricSuffix, "", 4),
      ctaLabel: str(o.ctaLabel, "시작하기", 12),
      items: items.length ? items : ["첫 번째 항목", "두 번째 항목", "세 번째 항목", "네 번째 항목"],
    };
  });

  // 탭이 0–1개면 기본 3탭 구성으로 채운다(사용자 탭이 있으면 첫 자리에 둔다).
  if (tabs.length < 2) {
    const base = normalizeSpec({ ...r, tabs: DEFAULT_TABS });
    return { ...base, tabs: [...tabs, ...base.tabs.slice(tabs.length)] };
  }

  return {
    appName: str(r.appName, "My App", 24),
    tagline: str(r.tagline, "", 60),
    persona,
    personaReason: str(r.personaReason, "", 200),
    brandColor: color,
    tabs,
    motions: withDeleteSource(SHELL_MOTION_IDS.filter((m) => Array.isArray(r.motions) && r.motions.includes(m))),
    look: pick(r.look, LOOK_IDS, "card"),
    ...(typeof r.frame === "string" && frameInfo(r.frame) ? { frame: r.frame } : {}),
  };
}

const DEFAULT_TABS = [
  { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "오늘의 요약" },
  { label: "탐색", icon: "explore", kind: "feed", title: "탐색" },
  { label: "내 정보", icon: "person", kind: "profile", title: "내 정보", items: ["알림 설정", "계정", "고객센터"] },
];

/* ───────────── Dart 생성 ───────────── */

/** Dart 작은따옴표 문자열 리터럴. $·\·'·개행을 이스케이프해 코드 주입을 막는다. */
export function dartStr(s: string): string {
  return (
    "'" +
    s
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/\$/g, "\\$")
      .replace(/\r?\n/g, "\\n") +
    "'"
  );
}

const initial = (s: string) => Array.from(s.trim())[0] ?? "•";
const indent = (code: string, n: number) => code.replace(/^(?=.)/gm, " ".repeat(n));
const dedent = (code: string, n: number) => code.replace(new RegExp(`^ {1,${n}}`, "gm"), "");

/** 앱 뼈대가 그리는 선 아이콘 이름 */
function usedIcons(s: AppSpec): IconName[] {
  const on = new Set(activeMotions(s));
  return [
    ...new Set<IconName>([
      ...(on.has("gooey-segmented") ? [] : s.tabs.map((t) => t.icon)),
      ...(on.has("container-transform") ? (["search"] as const) : []),
      ...(on.has("scrollytelling-bento") ? s.tabs.map((t) => t.icon) : []),
      ...(on.has("onboarding-intro") ? introPages(s).flatMap((p) => (p.icon ? [p.icon] : [])) : []),
    ]),
  ];
}

export function generateAppShell(spec: AppSpec, opts: { materialImport?: "material_ui" | "flutter" } = {}): string {
  const s = normalizeSpec(spec);
  const ph = PERSONA_PHYSICS[s.persona];
  const kinds = shellKinds(s);
  const fr = frameInfo(s.frame);
  const usesList = kinds.has("dashboard") || kinds.has("feed");
  const picked = new Set(activeMotions(s));
  const on = (id: ShellMotion, i: number) => picked.has(id) && motionTabs(s, id).includes(i);
  const morph = picked.has("morphing-action-button");
  const usesSlide = (kinds.has("dashboard") || kinds.has("action")) && !morph;
  const swipe = picked.has("swipe-action-row");
  const menu = picked.has("context-menu");
  const reorder = picked.has("reorder-list");
  const rowExtras = swipe || menu;
  const shimmer = picked.has("skeleton-shimmer");
  const zoom = picked.has("pinch-zoom");
  const detailTabs = picked.has("sticky-tab-sync");
  /** 목록에서 연 상세를 따로 그리는지 */
  const rich = zoom || detailTabs;
  const detailPage = rich ? "_ItemPage" : "_DetailPage";
  const look = s.look;
  const hero = heroColors(look, s.brandColor);
  const dc = (hex: string) => `Color(0xFF${hex.slice(1).toUpperCase()})`;

  // 햅틱을 직접 부르는 자리가 없으면 services import 가 불필요해 analyze 에 걸린다.
  // (gooey 가 탭바를, fan 이 선택 칩을 바꾸면 둘 다 사라진다)
  const usesHaptic =
    !picked.has("gooey-segmented") ||
    s.tabs.some((t, i) => t.kind === "action" && !on("fan-card-stack", i));
  const imports = [
    ...(s.tabs.some((_, i) => on("live-tracker", i) || on("value-flash", i) || on("scan-frame", i)) ? ["import 'dart:async';", ""] : []),
    opts.materialImport === "flutter"
      ? "import 'package:flutter/material.dart';"
      : "import 'package:material_ui/material_ui.dart';",
    ...(usesHaptic ? ["import 'package:flutter/services.dart';"] : []),
    "",
    ...[
      "collapsing_sliver_header",
      "hero_card",
      kinds.has("dashboard") ? "rolling_counter" : null,
      usesSlide ? "slide_to_act" : null,
      kinds.has("dashboard") ? "snapping_sheet" : null,
      ...[...picked].map((m) => m.replace(/-/g, "_")),
    ]
      .filter((x) => x !== null)
      .sort()
      .map((x) => `import '${x}.dart';`),
  ];

  const items = (t: TabSpec, i: number) =>
    `[\n${t.items.map((it, j) => `    _Item(${dartStr(`t${i}-${j}`)}, ${dartStr(it)}, ${dartStr(initial(it))}),`).join("\n")}\n  ]`;

  const header = (t: TabSpec) =>
    `        const CollapsingSliverHeader(\n          title: ${dartStr(t.title)},\n${t.subtitle ? `          subtitle: ${dartStr(t.subtitle)},\n` : ""}          backgroundColor: kBackground,\n        ),`;

  const tabClasses = s.tabs.map((t, i) => {
    const name = `_Tab${i}`;
    const common = `class ${name} extends StatefulWidget {\n  const ${name}();\n\n  @override\n  State<${name}> createState() => ${name}State();\n}\n\n`;
    const loading = `  bool _loading = true;\n\n  @override\n  void initState() {\n    super.initState();\n    Future<void>.delayed(const Duration(milliseconds: 900), () {\n      if (mounted) setState(() => _loading = false);\n    });\n  }\n`;
    // 줄을 지우거나 더하는 기법이 있으면 목록을 고칠 수 있는 복사본(_rows)으로 그린다.
    const editable = on("swipe-action-row", i) || on("context-menu", i) || on("magnetic-fab", i) || on("reorder-list", i);
    const undo = on("undo-snackbar", i);
    const onRemove = undo ? "_remove(item)" : "setState(() => _rows.remove(item))";
    const filter = on("filter-chips", i);
    const all = editable ? "_rows" : "_items";
    const rows = filter ? "_shown" : all;
    const rowBuilder = (height: number) => {
      if (!rowExtras) return `(context, i) => _loading ? const _RowSkeleton(height: ${height}) : _itemCard(context, ${rows}[i], height: ${height})`;
      const onTop = menu ? `\n                onTop: () => setState(() => _rows\n                  ..remove(item)\n                  ..insert(0, item)),` : "";
      return `(context, i) {\n              if (_loading) return const _RowSkeleton(height: ${height});\n              final item = ${rows}[i];\n              return _itemRow(\n                context,\n                item,\n                height: ${height},\n                onRemove: () => ${onRemove},${onTop}\n              );\n            }`;
    };
    /** 손잡이로 순서를 바꾸는 목록 */
    const reorderList = (height: number) => {
      const onTop = menu ? `\n                        onTop: () => setState(() => _rows\n                          ..remove(item)\n                          ..insert(0, item)),` : "";
      const row = rowExtras
        ? `{\n                      final item = ${rows}[i];\n                      return _itemRow(\n                        context,\n                        item,\n                        height: ${height},\n                        handle: handle,\n                        onRemove: () => ${onRemove},${onTop}\n                      );\n                    }`
        : `=> _itemCard(context, ${rows}[i], height: ${height}, handle: handle)`;
      const onReorder = filter
        ? `(from, to) => setState(() {\n                      final item = _shown[from];\n                      final at = _rows.indexOf(_shown[to]);\n                      _rows\n                        ..remove(item)\n                        ..insert(at, item);\n                    })`
        : `(from, to) => setState(() => _rows.insert(to, _rows.removeAt(from)))`;
      return `SliverToBoxAdapter(\n            child: _loading\n                ? const Column(\n                    children: [\n                      _RowSkeleton(height: ${height}),\n                      SizedBox(height: 8),\n                      _RowSkeleton(height: ${height}),\n                      SizedBox(height: 8),\n                      _RowSkeleton(height: ${height}),\n                    ],\n                  )\n                : ReorderList(\n                    spring: kSpring,\n                    itemCount: ${rows}.length,\n                    itemKey: (i) => ${rows}[i].id,\n                    itemLabel: (i) => ${rows}[i].title,\n                    onReorder: ${onReorder},\n                    itemBuilder: (context, i, handle) ${row},\n                  ),\n          )`;
    };
    /** 목록 위에 놓는 넘기는 사진 */
    const like = on("double-tap-like", i);
    const deck = on("swipe-card-deck", i);
    const photos = t.items.slice(0, on("snap-carousel", i) || deck ? PHOTO_COUNT : 1);
    /** 두 번 누르면 좋아요가 되는 사진 */
    const likable = (n: string) =>
      `DoubleTapLike(\n  liked: _liked.contains(${n}),\n  onChanged: (v) => setState(() => v ? _liked.add(${n}) : _liked.remove(${n})),\n  child: _photos[${n}],\n)`;
    const carousel = on("snap-carousel", i)
      ? `        SliverPadding(\n          padding: const EdgeInsets.only(top: 8, bottom: 16),\n          sliver: SliverToBoxAdapter(\n            child: SnapCarousel(\n              height: 180,\n              color: kBrand,\n              spring: kSpring,\n              semanticLabel: '추천',\n              itemCount: _photos.length,\n              itemBuilder: (context, i) => ${like ? indent(likable("i"), 14).trimStart() : "_photos[i]"},\n            ),\n          ),\n        ),\n`
      : like
        ? `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),\n          sliver: SliverToBoxAdapter(\n            child: SizedBox(\n              height: 220,\n              child: ClipRRect(\n                borderRadius: BorderRadius.circular(24),\n                child: ${indent(likable("0"), 16).trimStart()},\n              ),\n            ),\n          ),\n        ),\n`
        : "";
    /** 제목과 목록 사이에 놓는 것들. 검색창 → 둘러보기 → 넘기는 카드 → 사진 → 입체 사진 차례 */
    const topBox = (child: string, gap = "fromLTRB(16, 0, 16, 24)") =>
      `        SliverPadding(\n          padding: const EdgeInsets.${gap},\n          sliver: SliverToBoxAdapter(\n            child: ${indent(child, 12).trimStart()},\n          ),\n        ),\n`;
    const search = on("container-transform", i)
      ? topBox(`ContainerTransform(\n  semanticLabel: '검색',\n  openColor: kBackground,\n  closedBuilder: (context, open) => const _SearchBar(),\n  openBuilder: (context, close) => _SearchPage(items: ${all}, onBack: close),\n)`, "fromLTRB(16, 0, 16, 16)")
      : "";
    const story = on("scrollytelling-bento", i) ? topBox("const _StoryCard()") : "";
    const flip = on("flip-card", i)
      ? topBox(`FlipCard(\n  semanticLabel: ${dartStr(FLIP.front(t))},\n  height: 150,\n  spring: kSpring,\n  front: const _FlipFront(title: ${dartStr(FLIP.front(t))}),\n  back: const _FlipBack(label: ${dartStr(t.sectionLabel)}, title: ${dartStr(FLIP.back(t))}),\n)`)
      : "";
    const player = on("mini-player", i)
      ? topBox(`const MiniPlayer(\n  title: ${dartStr(PLAYER.track(t))},\n  subtitle: ${dartStr(PLAYER.sub(t))},\n  color: kBrand,\n  expandedHeight: 400,\n)`)
      : "";
    const cards = deck
      ? topBox(
          `Column(\n  children: [\n    SizedBox(\n      height: 240,\n      child: _seenAll\n          ? _DeckEnd(onAgain: () => setState(() => _seenAll = false))\n          : SwipeCardDeck<_Photo>(\n              key: _deck,\n              items: _photos,\n              spring: kSpring,\n              builder: (context, photo) => ClipRRect(borderRadius: BorderRadius.circular(24), child: photo),\n              onSwipe: (photo, direction) {}, // 실제 앱: 어느 쪽으로 넘겼는지 저장한다\n              onEmpty: () => setState(() => _seenAll = true),\n            ),\n    ),\n    const SizedBox(height: 44), // 뒤 카드가 아래로 살짝 보이는 자리\n    Row(\n      mainAxisAlignment: MainAxisAlignment.center,\n      children: [\n        _RoundButton(\n          icon: Icons.close_rounded,\n          color: const Color(0xFFF04452),\n          label: '패스',\n          onTap: () => _deck.currentState?.swipe(SwipeDirection.left),\n        ),\n        const SizedBox(width: 24),\n        _RoundButton(\n          icon: Icons.favorite_rounded,\n          color: const Color(0xFF16C784),\n          label: '좋아요',\n          onTap: () => _deck.currentState?.swipe(SwipeDirection.right),\n        ),\n      ],\n    ),\n  ],\n)`,
        )
      : "";
    const parallax = on("parallax-card", i)
      ? topBox(
          `ParallaxCard(\n  margin: EdgeInsets.zero,\n  height: 200,\n  depth: 0.35,\n  background: const _Scenery(colors: [${photoColors(s.brandColor, 3).map((c) => `Color(0xFF${c.slice(1)})`).join(", ")}]),\n  child: const _PhotoTitle(${dartStr(photoTitle(t.items[1] ?? t.items[0]))}),\n)`,
        )
      : "";
    const photoField = on("snap-carousel", i) || like || deck
      ? `  static const _photos = [\n${photos.map((it, j) => `    _Photo(title: ${dartStr(photoTitle(it))}, colors: [${photoColors(s.brandColor, j).map((c) => `Color(0xFF${c.slice(1)})`).join(", ")}]),\n`).join("")}  ];\n`
      : "";
    const filterBar = filter
      ? `        SliverPadding(\n          padding: const EdgeInsets.only(bottom: 8),\n          sliver: SliverToBoxAdapter(\n            child: FilterChips(\n              labels: _filters.keys.toList(),\n              selected: _picked,\n              color: kBrand,\n              squash: ${s.persona === "bouncy"},\n              spring: kSpring,\n              onChanged: (v) => setState(() => _picked = v),\n            ),\n          ),\n        ),\n`
      : "";
    /** 고른 필터가 바뀌면 목록이 새로 떠오른다 */
    const faded = (sliver: string) =>
      filter ? `FilterFade.sliver(\n            trigger: _picked.join(','),\n            spring: kSpring,\n            sliver: ${indent(sliver, 2).trimStart()},\n          )` : sliver;
    const listSliver = (height: number) =>
      search + story + flip + player + cards + carousel + parallax +
      `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),\n          sliver: SliverToBoxAdapter(\n            child: Text(${dartStr(t.sectionLabel)}, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),\n          ),\n        ),\n${filterBar}        SliverPadding(\n          padding: const EdgeInsets.symmetric(horizontal: 16),\n          sliver: ${faded(
        on("reorder-list", i)
          ? reorderList(height)
          : `SliverList.separated(\n            itemCount: _loading ? 4 : ${rows}.length,\n            separatorBuilder: (context, index) => const SizedBox(height: 8),\n            itemBuilder: ${rowBuilder(height)},\n          )`,
      )},\n        ),`;

    // 고른 기법이 쓰는 상태와 함수
    const confetti = on("confetti-burst", i);
    const pill = on("floating-pill", i);
    const celebrate = confetti || pill;
    const doneText = t.kind === "dashboard" ? `${t.metricLabel}에 반영됐어요` : "잘 처리됐어요";
    const shake = on("shake-field", i);
    const wheel = on("wheel-picker", i);
    const fan = on("fan-card-stack", i);
    const tracker = on("live-tracker", i);
    const wizard = on("step-wizard", i);
    const stream = on("streaming-text", i);
    const live = on("value-flash", i);
    const breathe = on("breathing-circle", i);
    const hearts = on("floating-hearts", i);
    const pin = on("drag-pin", i);
    const scan = on("scan-frame", i);
    const compare = on("hold-compare", i);
    const page = on("page-turn", i);
    const fields = [
      photoField,
      filter
        ? `  // 실제 앱: 항목마다 분류 값을 두고 고른다\n  static const _filters = {\n${filterGroups(t).map((g) => `    ${dartStr(g.label)}: {${g.items.map((j) => dartStr(`t${i}-${j}`)).join(", ")}},`).join("\n")}\n  };\n  Set<int> _picked = {}; // 켜진 필터. 비어 있으면 전체\n`
        : "",
      like ? `  final Set<int> _liked = {}; // 좋아요를 누른 사진\n` : "",
      deck ? `  final _deck = GlobalKey<SwipeCardDeckState<_Photo>>();\n  bool _seenAll = false; // 카드를 끝까지 넘겼는지\n` : "",
      wheel ? `  List<int> _when = const [0, 0]; // 고른 날짜와 시간의 번호\n` : "",
      shake ? `  final _name = GlobalKey<ShakeFieldState>();\n` : "",
      undo ? `  final _undo = UndoSnackbarController();\n` : "",
      editable ? `  final List<_Item> _rows = [..._items];\n` : "",
      on("magnetic-fab", i) ? `  int _added = 0;\n` : "",
      confetti ? `  final _confetti = GlobalKey<ConfettiBurstState>();\n` : "",
      pill ? `  final _pill = FloatingPillController();\n` : "",
      tracker
        ? `  static const _steps = [${TRACK.steps.map(dartStr).join(", ")}];\n  static const _etas = [${TRACK.eta.map(dartStr).join(", ")}];\n  int _stage = -1; // 진행 단계. -1 이면 아직 시작 전\n  Timer? _tracking;\n`
        : "",
      wizard ? `  final _wizard = GlobalKey<StepWizardState>();\n` : "",
      stream ? `  int _asked = 0; // 주요 버튼을 끝낸 횟수. 끝낼 때마다 답을 새로 쓴다\n` : "",
      live
        ? `  // 실시간 숫자. 실제 앱: 서버가 보내 주는 값으로 바꾼다\n  static const _liveNames = [${liveRows(t).map((r) => dartStr(r.name)).join(", ")}];\n  static const _liveSteps = [${LIVE.steps.join(", ")}];\n  List<double> _live = [${liveRows(t).map((r) => r.value.toFixed(1)).join(", ")}];\n  int _ticks = 0;\n  Timer? _ticking;\n`
        : "",
      breathe ? `  bool _breathing = false;\n  int _breaths = 0;\n` : "",
      hearts ? `  int _cheers = ${HEARTS.base};\n` : "",
      pin
        ? `  // 지도 위 장소. 실제 앱: 지도 SDK 와 주변 장소\n  static const _spots = [\n${PIN.spots.map((p) => `    PinSpot(Offset(${p.x}, ${p.y}), ${dartStr(p.label)}),\n`).join("")}  ];\n  int _spot = ${PIN.start};\n`
        : "",
      scan ? `  int _scan = 0; // 0 기다림 · 1 찾는 중 · 2 찾음\n  Timer? _scanning;\n` : "",
    ].join("");
    const methods = [
      filter
        ? `  List<_Item> get _shown => _picked.isEmpty\n      ? ${all}\n      : [\n          for (final item in ${all})\n            if (_picked.any((f) => _filters.values.elementAt(f).contains(item.id))) item,\n        ];\n`
        : "",
      pill || undo || tracker || live || scan ? `  @override\n  void dispose() {\n${pill ? "    _pill.dispose();\n" : ""}${undo ? "    _undo.dispose();\n" : ""}${tracker ? "    _tracking?.cancel();\n" : ""}${live ? "    _ticking?.cancel();\n" : ""}${scan ? "    _scanning?.cancel();\n" : ""}    super.dispose();\n  }\n` : "",
      scan
        ? `  /// 찍으면 ${SCAN.ms / 1000}초 동안 찾다가 결과를 보여 준다. 실제 앱: 카메라로 찍고 인식 결과를 기다린다\n  void _shoot() {\n    if (_scan == 1) return;\n    if (_scan == 2) {\n      setState(() => _scan = 0);\n      return;\n    }\n    setState(() => _scan = 1);\n    _scanning = Timer(const Duration(milliseconds: ${SCAN.ms}), () {\n      if (mounted) setState(() => _scan = 2);\n    });\n  }\n`
        : "",
      live
        ? `  void _tick() {\n    if (!mounted) return;\n    setState(() {\n      _ticks++;\n      _live = [for (var j = 0; j < _live.length; j++) ((_live[j] + _liveSteps[(_ticks + j) % _liveSteps.length]) * 10).round() / 10];\n    });\n  }\n`
        : "",
      tracker
        ? `  /// 주요 버튼을 끝내면 진행 단계가 나타나 ${TRACK.everyMs / 1000}초마다 한 단계씩 넘어간다. 실제 앱: 서버가 알려 주는 단계로 바꾼다\n  void _track() {\n    _tracking?.cancel();\n    setState(() => _stage = 0);\n    _tracking = Timer.periodic(const Duration(milliseconds: ${TRACK.everyMs}), (timer) {\n      if (!mounted || _stage >= _steps.length - 1) {\n        timer.cancel();\n        return;\n      }\n      setState(() => _stage++);\n    });\n  }\n`
        : "",
      undo
        ? `  void _remove(_Item item) {\n    final at = _rows.indexOf(item);\n    setState(() => _rows.remove(item));\n    _undo.show('한 줄을 지웠어요', onUndo: () {\n      if (!mounted || _rows.contains(item)) return;\n      setState(() => _rows.insert(at > _rows.length ? _rows.length : at, item));\n    });\n  }\n`
        : "",
      on("rubber-band-refresh", i)
        ? `  Future<void> _refresh() async {\n    await Future<void>.delayed(const Duration(milliseconds: 900)); // 실제 앱: 여기서 목록을 다시 불러온다\n${editable ? "    if (!mounted) return;\n    setState(() => _rows\n      ..clear()\n      ..addAll(_items));\n" : ""}  }\n`
        : "",
      on("magnetic-fab", i) ? `  void _add() {\n    setState(() {\n      _added++;\n${filter ? "      _picked = {}; // 새 줄이 걸러져 안 보이는 일이 없게\n" : ""}      _rows.insert(0, _Item('t${i}-new$_added', '새 항목 $_added', '+'));\n    });\n  }\n` : "",
      celebrate
        ? `  void _celebrate() {\n    if (!mounted) return;\n${confetti ? "    _confetti.currentState?.burst();\n" : ""}${pill ? `    _pill.show(const PillContent(icon: Icons.check_rounded, title: ${dartStr(`${t.ctaLabel} 완료`)}));\n    _pill.complete(${dartStr(`${t.ctaLabel} 완료`)}, detail: ${dartStr(doneText)});\n` : ""}  }\n`
        : "",
    ]
      .filter(Boolean)
      .map((m) => m + "\n")
      .join("");

    /** 수량 고르기. set 은 다시 그릴 범위(화면 전체 또는 시트 안) */
    const amountSlider = (set: string) =>
      `_ValueRow(label: '수량', value: '\${_amount.round()}개'),\nHapticSlider(\n  value: _amount,\n  min: 1,\n  max: 10,\n  step: 1,\n  color: kBrand,\n  spring: kSpring,\n  semanticLabel: '수량',\n  format: (v) => '\${v.round()}개',\n  onChanged: (v) => ${set}(() => _amount = v),\n),\n`;

    /** 날짜와 시간 고르기 */
    const whenWheel = (set: string) =>
      `_ValueRow(label: '언제', value: '\${_days[_when[0]]} \${_times[_when[1]]}'),\nconst SizedBox(height: 4),\nWheelPicker(\n  columns: const [_days, _times],\n  labels: const [${WHEN.labels.map(dartStr).join(", ")}],\n  initial: _when,\n  visible: 3,\n  spring: kSpring,\n  onChanged: (v) => ${set}(() => _when = v),\n),\n`;
    /** 부채꼴로 펼쳐서 고르기. 선택 칩 자리를 대신하고, 고른 이름은 아래 글자로도 보여 준다(R6). */
    const fanStack = (set: string) =>
      `Center(\n  child: FanCardStack<_Item>(\n    items: _items.take(${FAN_COUNT}).toList(),\n    selected: _selected,\n    labelOf: (item) => item.title,\n    cardWidth: ${FAN_CARD.width},\n    cardHeight: ${FAN_CARD.height},\n    spring: kSpring,\n    onSelect: (i) => ${set}(() => _selected = i),\n    builder: (context, item) => _FanCard(item: item, colors: _fanColors[_items.indexOf(item) % _fanColors.length]),\n  ),\n),\nCenter(child: Text(_items[_selected].title, style: const TextStyle(fontWeight: FontWeight.w700))),\n`;
    /** 시트 안에서 값이 바뀌면 그 부분만 다시 그린다 */
    const inSheet = (code: string) =>
      `            const SizedBox(height: 20),\n            StatefulBuilder(\n              builder: (context, setSheet) => Column(\n                crossAxisAlignment: CrossAxisAlignment.start,\n                children: [\n${indent(code, 18)}                ],\n              ),\n            ),\n`;

    /** 확정하기 전에 채워야 하는 칸. 비어 있으면 칸이 흔들리고 버튼은 처음으로 돌아간다. */
    const nameField = `ShakeField(\n  key: _name,\n  label: ${dartStr(FIELD.label)},\n  color: kBrand,\n  validator: (v) => v.trim().isEmpty ? ${dartStr(FIELD.error)} : null,\n),\n`;
    const check = shake ? `if (!_name.currentState!.validate()) throw const FormatException('빈칸'); // 칸이 흔들리고 버튼은 처음으로 돌아간다\nFocusManager.instance.primaryFocus?.unfocus();\n` : "";
    const failure = shake ? `failureLabel: ${dartStr(FIELD.fail)},\n` : "";

    /** 화면 전체를 감싸는 기법들 */
    const wrap = (body: string) => {
      const box = (open: string, inner: string) => `${open}\n  child: ${indent(inner, 2).trimStart()},\n)`;
      if (on("rubber-band-refresh", i)) {
        body = box(`RubberBandRefresh(\n  topInset: MediaQuery.paddingOf(context).top,\n  color: kBrand,\n  spring: kSpring,\n  onRefresh: _refresh,`, body);
      }
      if (on("magnetic-fab", i)) {
        body = `Stack(\n  children: [\n${indent(body, 4)},\n    MagneticFab(\n      color: kBrand,\n      semanticLabel: '새로 만들기',\n      onPressed: _add,\n      child: const Icon(Icons.add_rounded),\n    ),\n  ],\n)`;
      }
      if (undo) body = box(`UndoSnackbarHost(\n  controller: _undo,\n  color: const Color(0xFF${tint(s.brandColor).slice(1)}),\n  spring: kSpring,`, body);
      if (confetti) body = box(`ConfettiBurst(\n  key: _confetti,`, body);
      if (pill) body = box(`FloatingPillHost(\n  controller: _pill,\n  color: kBrand,`, body);
      return body;
    };
    /** 화면의 build 함수. slivers 는 8칸 들여쓰기된 코드 */
    const build = (slivers: string) =>
      `  @override\n  Widget build(BuildContext context) {\n    return ${indent(wrap(`CustomScrollView(\n  physics: _platformPhysics(context),\n  slivers: [\n${dedent(slivers, 4)}\n  ],\n)`), 4).trimStart()};\n  }\n}\n`;

    if (t.kind === "dashboard") {
      const finish = [
        `if (mounted) setState(() => _value += ${on("haptic-slider", i) ? `${metricStep(t.metricValue) > 1 ? `${metricStep(t.metricValue)} * ` : ""}_amount.round()` : metricStep(t.metricValue)});`,
        `if (sheetContext.mounted) Navigator.of(sheetContext).pop();`,
        ...(celebrate ? ["_celebrate();"] : []),
        ...(tracker ? ["if (mounted) _track();"] : []),
        ...(stream ? ["if (mounted) setState(() => _asked++);"] : []),
      ].join("\n");
      const sheetAction = morph
        ? `            MorphingActionButton(\n              label: ${dartStr(t.ctaLabel)},\n              color: kBrand,\n              spring: kSpring,\n${indent(failure, 14)}              onPressed: () async {\n${indent(check, 16)}                await Future<void>.delayed(const Duration(milliseconds: 700)); // 실제 앱: await api.…()\n                // 체크 표시를 잠깐 보여 준 뒤 닫는다\n                Future<void>.delayed(const Duration(milliseconds: 700), () {\n${indent(finish, 18)}\n                });\n              },\n            ),\n`
        : `            SlideToAct(\n              label: ${dartStr(`밀어서 ${t.ctaLabel}`)},\n              completedLabel: '완료',\n              spring: kSpring,\n              onCompleted: () async {\n${indent(check, 16)}                await Future<void>.delayed(const Duration(milliseconds: 400));\n${indent(finish, 16)}\n              },\n            ),\n`;
      const sheetField = shake ? `            const SizedBox(height: 20),\n${indent(nameField, 12)}` : "";
      // 글자판이 올라오면 시트가 쓸 수 있는 높이가 줄어든다. 칸과 버튼이 함께 보이도록 처음부터 높게 연다.
      const detents = sheetDetents(shake, on("haptic-slider", i), wheel, fan);
      const sheetHeight = `      detents: const ${detents},\n`;
      const sheetSlider = (fan ? inSheet(fanStack("setSheet")) : "") + (wheel ? inSheet(whenWheel("setSheet")) : "") + (on("haptic-slider", i) ? inSheet(amountSlider("setSheet")) : "");
      const chart = on("scrubbing-chart", i)
        ? `                  const SizedBox(height: 16),\n${look === "card" ? "" : "                  Container(\n                    padding: const EdgeInsets.all(8),\n                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),\n                    child: "}                  SizedBox(\n                    height: 190,\n                    child: _loading\n                        ? null\n                        : ScrubbingChart(\n                            points: const [\n${weekPoints(t.metricValue).map((w) => `                              ChartPoint('${w.label}', ${w.value}),\n`).join("")}                            ],\n                            height: 190,\n                            color: kBrand,\n                            format: ${t.metricSuffix ? `(v) => '\${_comma(v)}${dartStr(t.metricSuffix).slice(1)}` : `_comma`},\n                            semanticLabel: ${dartStr(`${t.metricLabel} 일주일 흐름`)},\n                          ),\n                  ),\n${look === "card" ? "" : "                  ),\n"}`
        : "";
      /** 숫자 블록(이름 · 숫자). 링이 있으면 오른쪽에 목표 링을 둔다 */
      const rolling = `RollingCounter(\n  value: _value,\n  suffix: ${dartStr(t.metricSuffix)},\n  style: const TextStyle(${look === "card" ? "" : "color: Colors.white, "}fontSize: ${look === "bold" ? 40 : 30}, fontWeight: FontWeight.w800, letterSpacing: -0.6, height: 1.2),\n)`;
      // 옆에 링이 있으면 숫자 칸이 좁아진다. 큰 숫자는 칸에 맞게 줄인다.
      const fitted = on("progress-ring", i)
        ? `FittedBox(\n  fit: BoxFit.scaleDown,\n  alignment: Alignment.centerLeft,\n  child: ${indent(rolling, 2).trimStart()},\n)`
        : rolling;
      const counter = `                  Text(${dartStr(t.metricLabel)}, style: TextStyle(color: ${look === "card" ? "Colors.black.withValues(alpha: 0.5)" : "Colors.white.withValues(alpha: 0.82)"})),\n                  const SizedBox(height: 6),\n                  _loading\n                      ? const ${shimmer ? "Shimmer(child: SkeletonBox(width: 180, height: 36))" : "Skeleton(width: 180, height: 36)"}\n                      : ${indent(fitted, 24).trimStart()},\n`;
      const ringColor = look === "card" ? "kBrand" : "Colors.white";
      /** 홈 흰 카드: 위에 작은 제목, 아래 내용 */
      const whiteCard = (title: string, body: string, cross = "stretch") =>
        `Container(\n  padding: const EdgeInsets.all(20),\n  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n  child: Column(\n    crossAxisAlignment: CrossAxisAlignment.${cross},\n    children: [\n      Text(${dartStr(title)}, style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.5))),\n      const SizedBox(height: 10),\n${indent(body, 6)}    ],\n  ),\n)`;
      const homeCards = [
        pin
          ? topBox(
              whiteCard(
                PIN.title,
                `DragPin(\n  spots: _spots,\n  value: _spot,\n  color: kBrand,\n  onChanged: (j) => setState(() => _spot = j),\n),\n`,
              ),
            )
          : "",
        scan
          ? topBox(
              whiteCard(
                SCAN.title,
                `ScanFrame(\n  found: _scan == 2,\n  hint: _scan == 1 ? ${dartStr(SCAN.wait)} : ${dartStr(SCAN.hint)},\n  foundLabel: ${dartStr(SCAN.found(t))},\n  height: 220,\n  color: kBrand,\n),\nconst SizedBox(height: 12),\nFilledButton(\n  style: FilledButton.styleFrom(backgroundColor: kBrand, minimumSize: const Size.fromHeight(48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)), textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),\n  onPressed: _scan == 1 ? null : _shoot,\n  child: Text(_scan == 2 ? ${dartStr(SCAN.again)} : _scan == 1 ? ${dartStr(SCAN.wait)} : ${dartStr(SCAN.shoot)}),\n),\n`,
              ),
            )
          : "",
        compare
          ? topBox(
              whiteCard(
                COMPARE.title,
                `const HoldCompare(\n  semanticLabel: ${dartStr(COMPARE.label(t))},\n  height: 200,\n  // 사진이 들어갈 자리. 실제 앱: 원본 사진과 바꾼 사진\n  before: DecoratedBox(\n    decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF8B95A1), Color(0xFF4E5968)])),\n  ),\n  after: DecoratedBox(\n    decoration: BoxDecoration(gradient: LinearGradient(colors: [kBrand, Color(0xFFFF8A65)])),\n  ),\n),\n`,
              ),
            )
          : "",
        page
          ? topBox(
              whiteCard(
                PAGE.title,
                `const PageTurn(\n  pages: [\n${PAGE.pages(t).map((x) => `    ${dartStr(x)},\n`).join("")}  ],\n  semanticLabel: ${dartStr(PAGE.label(t))},\n  height: 240,\n),\n`,
              ),
            )
          : "",
        stream
          ? `        if (_asked > 0)\n${topBox(whiteCard(STREAM.title(t), `StreamingText(\n  key: ValueKey(_asked),\n  text: ${dartStr(STREAM.text(t))},\n  style: const TextStyle(fontSize: 15, height: 1.55),\n),\n`))}`
          : "",
        breathe
          ? topBox(
              whiteCard(
                BREATHE.title,
                `Center(\n  child: BreathingCircle(\n    running: _breathing,\n    size: 150,\n    color: kBrand,\n    onCycle: (n) => setState(() => _breaths = n),\n  ),\n),\nconst SizedBox(height: 8),\nCenter(child: Text('$_breaths번 쉬었어요', style: TextStyle(color: Colors.black.withValues(alpha: 0.5)))),\nconst SizedBox(height: 12),\nFilledButton(\n  style: FilledButton.styleFrom(backgroundColor: _breathing ? const Color(0xFF4E5968) : kBrand, minimumSize: const Size.fromHeight(48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)), textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),\n  onPressed: () => setState(() => _breathing = !_breathing),\n  child: Text(_breathing ? ${dartStr(BREATHE.stop)} : ${dartStr(BREATHE.start)}),\n),\n`,
              ),
            )
          : "",
        live
          ? topBox(
              whiteCard(
                LIVE.title,
                `for (var j = 0; j < _live.length; j++)\n  Padding(\n    padding: const EdgeInsets.symmetric(vertical: 6),\n    child: Row(\n      children: [\n        Expanded(child: Text(_liveNames[j], style: const TextStyle(fontSize: 16))),\n        ValueFlash(\n          value: _live[j],\n          semanticLabel: _liveNames[j],\n          format: (v) => '\${v > 0 ? '+' : ''}\${v.toStringAsFixed(1)}%',\n          formatDiff: (d) => '\${d.toStringAsFixed(1)}%p',\n          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),\n        ),\n      ],\n    ),\n  ),\n`,
              ),
            )
          : "",
        hearts
          ? topBox(
              `Container(\n  padding: const EdgeInsets.fromLTRB(20, 12, 12, 12),\n  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n  child: Row(\n    crossAxisAlignment: CrossAxisAlignment.end,\n    children: [\n      Expanded(\n        child: Padding(\n          padding: const EdgeInsets.only(bottom: 8),\n          child: Column(\n            crossAxisAlignment: CrossAxisAlignment.start,\n            children: [\n              Text(${dartStr(HEARTS.title)}, style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.5))),\n              const SizedBox(height: 4),\n              Text('$_cheers번', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),\n            ],\n          ),\n        ),\n      ),\n      FloatingHearts(\n        count: _cheers,\n        semanticLabel: ${dartStr(HEARTS.label)},\n        color: kBrand,\n        height: 90,\n        onTap: () => setState(() => _cheers++),\n      ),\n    ],\n  ),\n)`,
            )
          : "",
      ].join("");
      const metric = on("progress-ring", i)
        ? `                  Row(\n                    children: [\n                      Expanded(\n                        child: Column(\n                          crossAxisAlignment: CrossAxisAlignment.start,\n                          children: [\n${indent(counter, 8)}                          ],\n                        ),\n                      ),\n                      const SizedBox(width: 12),\n                      ProgressRing(\n                        progress: _value / _goal,\n                        semanticLabel: ${dartStr(ringLabel(t))},\n                        size: 76,\n                        color: ${ringColor},\n${look === "card" ? "" : "                        trackColor: Colors.white.withValues(alpha: 0.25),\n"}                        spring: kSpring,\n                        child: Text(\n                          '\${(_value * 100 / _goal).clamp(0, 100).round()}%',\n                          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700${look === "card" ? "" : ", color: Colors.white"}),\n                        ),\n                      ),\n                    ],\n                  ),\n`
        : counter;
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n  int _value = ${t.metricValue};\n${on("progress-ring", i) ? `  static const _goal = ${ringGoal(t.metricValue)}; // 목표. 실제 앱: 사용자가 정한 값\n` : ""}${fan ? "  int _selected = 0;\n" : ""}${on("haptic-slider", i) ? "  double _amount = 3;\n" : ""}${fields}${live ? loading.replace("super.initState();\n", `super.initState();\n    _ticking = Timer.periodic(const Duration(milliseconds: ${LIVE.everyMs}), (_) => _tick());\n`) : loading}\n${methods}` +
        `  void _openAction() {\n    showTactileSheet<void>(\n      context,\n      spring: kSpring,\n${sheetHeight}      builder: (sheetContext) => ${shake || wheel || fan ? "SingleChildScrollView" : "Padding"}(\n        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),\n        child: Column(\n          crossAxisAlignment: CrossAxisAlignment.start,\n          children: [\n            Text(${dartStr(t.ctaLabel)}, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),\n            const SizedBox(height: 4),\n            Text(${dartStr(`${t.metricLabel}에 반영됩니다`)}, style: TextStyle(color: Colors.black.withValues(alpha: 0.5))),\n${sheetField}${sheetSlider}            const SizedBox(height: 40), // Spacer 를 쓰면 60% 높이에서 버튼이 화면 밖으로 밀린다\n${sheetAction}          ],\n        ),\n      ),\n    );\n  }\n\n` +
        build(`${header(t)}\n` +
        `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),\n          sliver: SliverToBoxAdapter(\n            child: Container(\n              padding: const EdgeInsets.${look === "photo" ? "fromLTRB(20, 96, 20, 20)" : "all(20)"},\n              decoration: ${look === "card" ? "BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24))" : look === "photo" ? `const BoxDecoration(\n                borderRadius: BorderRadius.all(Radius.circular(24)),\n                // 사진이 들어갈 자리. 실제 앱에서는 image: DecorationImage(…) 로 바꾼다.\n                gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [${dc(hero.bg[0])}, ${dc(hero.bg[1])}]),\n              )` : `const BoxDecoration(color: ${dc(hero.bg[0])}, borderRadius: BorderRadius.all(Radius.circular(24)))`},\n              child: Column(\n                crossAxisAlignment: CrossAxisAlignment.start,\n                children: [\n${metric}${chart}                  const SizedBox(height: 16),\n                  TactilePressable(\n                    onTap: _openAction, squash: ${s.persona === "bouncy"},\n                    child: Container(\n                      height: 48,\n                      alignment: Alignment.center,\n                      decoration: BoxDecoration(color: ${look === "card" ? "kBrand" : "Colors.white"}, borderRadius: BorderRadius.circular(14)),\n                      child: Text(${dartStr(t.ctaLabel)}, style: const TextStyle(color: ${look === "card" ? "Colors.white" : dc(hero.buttonInk)}, fontSize: 15, fontWeight: FontWeight.w700)),\n                    ),\n                  ),\n                ],\n              ),\n            ),\n          ),\n        ),\n` +
        (tracker
          ? `        if (_stage >= 0)\n${topBox(`Container(\n  padding: const EdgeInsets.all(20),\n  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n  child: Column(\n    crossAxisAlignment: CrossAxisAlignment.stretch,\n    children: [\n      Text(${dartStr(TRACK.title(t))}, style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.5))),\n      const SizedBox(height: 10),\n      LiveTracker(\n        steps: _steps,\n        current: _stage,\n        eta: _etas[_stage].isEmpty ? null : _etas[_stage],\n        color: kBrand,\n        spring: kSpring,\n      ),\n    ],\n  ),\n)`)}`
          : "") +
        homeCards +
        `${listSliver(72)}\n        const SliverToBoxAdapter(child: SizedBox(height: 32)),`)
      );
    }

    if (t.kind === "feed") {
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n${fields}${loading}\n${methods}` +
        build(`${header(t)}\n${listSliver(72)}\n        const SliverToBoxAdapter(child: SizedBox(height: 32)),`)
      );
    }

    if (t.kind === "action") {
      const party = celebrate ? "                      _celebrate();\n" : "";
      const slider =
        (wheel ? `                  const SizedBox(height: 24),\n${indent(whenWheel("setState"), 18)}` : "") +
        (on("haptic-slider", i) ? `                  const SizedBox(height: 24),\n${indent(amountSlider("setState"), 18)}` : "");
      const actionButton = morph
        ? `                  MorphingActionButton(\n                    label: ${dartStr(t.ctaLabel)},\n                    color: kBrand,\n                    spring: kSpring,\n                    resetAfter: const Duration(milliseconds: 1600),\n${indent(failure, 20)}                    onPressed: () async {\n${indent(check, 22)}                      await Future<void>.delayed(const Duration(milliseconds: 900)); // 실제 앱: await api.…()\n${wizard ? "                      Future<void>.delayed(const Duration(milliseconds: 1600), () => _wizard.currentState?.reset());\n" : ""}${party}                    },\n                  ),\n`
        : `                  SlideToAct(\n                    key: ValueKey(_round),\n                    label: ${dartStr(`밀어서 ${t.ctaLabel}`)},\n                    completedLabel: '완료',\n                    spring: kSpring,\n                    onCompleted: () async {\n${indent(check, 22)}                      await Future<void>.delayed(const Duration(milliseconds: 900));\n                      if (mounted) setState(() => _round++);\n${wizard ? "                      _wizard.currentState?.reset();\n" : ""}${party}                    },\n                  ),\n`;
      /** 고르기: 부채꼴 카드 또는 칩 */
      const picker = fan
        ? fanStack("setState")
        : `Wrap(\n  spacing: 8,\n  runSpacing: 8,\n  children: [\n    for (var i = 0; i < _items.length; i++)\n      _Choice(\n        label: _items[i].title,\n        selected: _selected == i,\n        onTap: () {\n          HapticFeedback.selectionClick();\n          setState(() => _selected = i);\n        },\n      ),\n  ],\n),\n`;
      /** 한 질문씩: 고르기 → (날짜·수량) → 확인과 확정 버튼 */
      const more = (wheel ? whenWheel("setState") : "") + (on("haptic-slider", i) ? amountSlider("setState") : "");
      const summary = [
        "_items[_selected].title",
        ...(wheel ? ["'\${_days[_when[0]]} \${_times[_when[1]]}'"] : []),
        ...(on("haptic-slider", i) ? ["'\${_amount.round()}개'"] : []),
      ];
      const col = (body: string) => `Column(\n  crossAxisAlignment: CrossAxisAlignment.start,\n  mainAxisSize: MainAxisSize.min,\n  children: [\n${indent(body, 4)}  ],\n)`;
      const wizardCode = `StepWizard(\n  key: _wizard,\n  color: kBrand,\n  spring: kSpring,\n  steps: [\n    WizardStep(\n      title: ${dartStr(t.sectionLabel)},\n      child: ${indent(col(picker), 6).trimStart()},\n    ),\n${more ? `    WizardStep(\n      title: ${dartStr(WIZARD.more)},\n      child: ${indent(col(more), 6).trimStart()},\n    ),\n` : ""}    WizardStep(\n      title: ${dartStr(WIZARD.check)},\n      child: ${indent(col(`Container(\n  width: double.infinity,\n  padding: const EdgeInsets.all(16),\n  decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.04), borderRadius: BorderRadius.circular(16)),\n  child: Text([${summary.join(", ")}].join(' · '), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),\n),\n${shake ? `const SizedBox(height: 16),\n${nameField}` : ""}`), 6).trimStart()},\n    ),\n  ],\n  finish: ${indent(dedent(actionButton, 18).replace(/,\n$/, ""), 2).trimStart()},\n)`;
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n  int _selected = 0;\n${morph ? "" : "  int _round = 0;\n"}${on("haptic-slider", i) ? "  double _amount = 3;\n" : ""}${fields}\n${methods}` +
        build(`${header(t)}\n` +
        `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),\n          sliver: SliverToBoxAdapter(\n            child: Container(\n              padding: const EdgeInsets.all(20),\n              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n              child: ${wizard ? indent(wizardCode, 14).trimStart() : `Column(\n                crossAxisAlignment: CrossAxisAlignment.start,\n                children: [\n                  Text(${dartStr(t.sectionLabel)}, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),\n                  const SizedBox(height: 12),\n${indent(picker, 18)}${shake ? `                  const SizedBox(height: 20),\n${indent(nameField, 18)}` : ""}${slider}                  const SizedBox(height: 28),\n${actionButton}                ],\n              )`},\n            ),\n          ),\n        ),`)
      );
    }

    // profile
    const toggles = on("spring-toggle", i);
    const switchRow = toggles
      ? `_switches.contains(_items[i].id)\n                ? Container(\n                    height: 56,\n                    padding: const EdgeInsets.symmetric(horizontal: 16),\n                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),\n                    child: Row(\n                      children: [\n                        Expanded(child: Text(_items[i].title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))),\n                        SpringToggle(\n                          value: _on.contains(_items[i].id),\n                          activeColor: kBrand,\n                          semanticLabel: _items[i].title,\n                          onChanged: (v) => setState(() => v ? _on.add(_items[i].id) : _on.remove(_items[i].id)),\n                        ),\n                      ],\n                    ),\n                  )\n                : `
      : "";
    const tiles = on("expandable-tile", i);
    const ids = switchItems(t, tiles).map((j) => dartStr(`t${i}-${j}`));
    const edit = on("stacked-card-modal", i);
    const editState = edit
      ? `  String _name = ${dartStr(EDIT.name)};\n\n  /// 뒤 화면이 물러나며 카드가 올라온다. 저장하면 적은 이름이 돌아온다.\n  Future<void> _edit() async {\n    final name = await showStackedCardModal<String>(\n      context: context,\n      spring: kSpring,\n      builder: (_) => _NamePage(name: _name),\n    );\n    if (!mounted || name == null || name.trim().isEmpty) return;\n    setState(() => _name = name.trim()); // 실제 앱: 서버에도 저장한다\n  }\n`
      : "";
    const editRow = edit
      ? `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),\n          sliver: SliverToBoxAdapter(\n            child: TactilePressable(\n              onTap: _edit,\n              child: Container(\n                padding: const EdgeInsets.all(16),\n                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),\n                child: Row(\n                  children: [\n                    CircleAvatar(\n                      radius: 24,\n                      backgroundColor: kBrand.withValues(alpha: 0.12),\n                      child: const Icon(Icons.person_rounded, color: kBrand),\n                    ),\n                    const SizedBox(width: 12),\n                    Expanded(child: Text(_name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),\n                    const Text(${dartStr(EDIT.open)}, style: TextStyle(color: kBrand, fontWeight: FontWeight.w700)),\n                  ],\n                ),\n              ),\n            ),\n          ),\n        ),\n`
      : "";
    const plainRow = tiles
      ? `ExpandableTile(\n              key: ValueKey(_items[i].id),\n              color: Colors.white,\n              spring: kSpring,\n              title: Text(_items[i].title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),\n              child: Text(\n                "'\${_items[i].title}'에 대한 설명이 들어갈 자리예요. 실제 내용으로 바꿔 주세요.",\n                style: TextStyle(height: 1.5, color: Colors.black.withValues(alpha: 0.6)),\n              ),\n            )`
      : `TactilePressable(\n              squash: ${s.persona === "bouncy"},\n              onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => _DetailPage(item: _items[i]))),\n              child: Container(\n                height: 56,\n                padding: const EdgeInsets.symmetric(horizontal: 16),\n                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),\n                child: Row(\n                  children: [\n                    Expanded(child: Text(_items[i].title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))),\n                    const Text('›', style: TextStyle(fontSize: 15, color: Color(0x40000000))),\n                  ],\n                ),\n              ),\n            )`;
    return (
      common +
      `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n${toggles ? `  static const _switches = {${ids.join(", ")}}; // 스위치로 보여 줄 항목\n  final _on = {${ids[0]}}; // 켜진 항목\n` : ""}${editState}\n` +
      build(`${header(t)}\n${editRow}` +
      `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),\n          sliver: SliverList.separated(\n            itemCount: _items.length,\n            separatorBuilder: (context, index) => const SizedBox(height: 8),\n            itemBuilder: (context, i) => ${switchRow}${plainRow},\n          ),\n        ),`)
    );
  });

  let rowBody = `_itemCard(context, item, height: height${reorder ? ", handle: handle" : ""})`;
  if (menu) {
    rowBody = `TactileContextMenu(${swipe ? "" : "\n  key: ValueKey(item.id),"}\n  borderRadius: 20,\n  actions: [\n    TactileMenuAction(label: '맨 위로', icon: Icons.vertical_align_top_rounded, onTap: onTop),\n    TactileMenuAction(label: '삭제', icon: Icons.delete_rounded, destructive: true, onTap: onRemove),\n  ],\n  child: ${rowBody},\n)`;
  }
  if (swipe) {
    rowBody = `ClipRRect(\n  key: ValueKey(item.id),\n  borderRadius: BorderRadius.circular(20),\n  child: SwipeActionRow(\n    spring: kSpring,\n    backgroundColor: Colors.white,\n    actions: [\n      SwipeAction(label: '삭제', icon: Icons.delete_rounded, color: const Color(0xFFF04452), onTap: onRemove),\n    ],\n    child: ${indent(rowBody, 4).trimStart()},\n  ),\n)`;
  }
  const itemRow = rowExtras
    ? `/// 목록 한 줄: ${[swipe && "밀면 삭제", menu && "길게 누르면 메뉴"].filter(Boolean).join(", ")}\nWidget _itemRow(\n  BuildContext context,\n  _Item item, {\n  required double height,\n${reorder ? "  required Widget handle,\n" : ""}  required VoidCallback onRemove,\n${menu ? "  required VoidCallback onTop,\n" : ""}}) {\n  return ${indent(rowBody, 2).trimStart()};\n}\n\n`
    : "";
  const comma = picked.has("scrubbing-chart")
    ? `\n/// 12480 → 12,480\nString _comma(double v) => v.round().toString().replaceAllMapped(RegExp(r'\\B(?=(\\d{3})+$)'), (_) => ',');\n`
    : "";

  const itemCard = usesList
    ? `${look === "photo" ? `
/// 목록 줄 앞의 작은 사진. 실제 앱에서는 Image.network(…) 로 바꾼다.
const _thumbs = [
${thumbColors(s.brandColor).map((c) => `  [${c.map(dc).join(", ")}],`).join("\n")}
];
` : ""}
Widget _itemCard(BuildContext context, _Item item, {double height = 72${reorder ? ", Widget? handle" : ""}}) {
  return HeroCard(
    tag: 'item-\${item.id}',
    color: Colors.white,
    onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => ${detailPage}(item: item))),
    child: SizedBox(
      height: height,
      child: Padding(
        padding: const EdgeInsets.${reorder ? "only(left: 16, right: 6)" : "symmetric(horizontal: 16)"},
        child: Row(
          children: [
            ${look === "photo" ? `Container(
              width: 40,
              height: 40,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: _thumbs[item.id.codeUnits.last % _thumbs.length]),
              ),
              child: Text(item.initial, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
            )` : `CircleAvatar(
              backgroundColor: ${look === "bold" ? "kBrand" : "kBrand.withValues(alpha: 0.12)"},
              child: Text(item.initial, style: const TextStyle(${look === "bold" ? "color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700" : "color: Color(0xFF191F28), fontSize: 18, fontWeight: FontWeight.w400"})),
            )`},
            const SizedBox(width: 12),
            Expanded(
              child: Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
            ${reorder ? "handle ?? " : ""}const Icon(Icons.chevron_right_rounded, size: 24, color: Color(0x40000000)),
          ],
        ),
      ),
    ),
  );
}

${itemRow}class _RowSkeleton extends StatelessWidget {
  const _RowSkeleton({required this.height});
  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
${
        shimmer
          ? `      child: const Shimmer(
        child: Row(
          children: [
            SkeletonBox(height: 40, circle: true),
            SizedBox(width: 12),
            SkeletonBox(width: 140, height: 14),
          ],
        ),
      ),`
          : `      child: const Row(
        children: [
          Skeleton(width: 40, height: 40, radius: 20),
          SizedBox(width: 12),
          Skeleton(width: 140, height: 14),
        ],
      ),`
      }
    );
  }
}
`
    : "";

  const likes = picked.has("double-tap-like");
  const photo = picked.has("snap-carousel") || likes || picked.has("swipe-card-deck")
    ? `
/// 사진이 들어갈 자리. 실제 앱에서는 Image.network(…, fit: BoxFit.cover) 로 바꾼다.
class _Photo extends StatelessWidget {
  const _Photo({required this.title, required this.colors});
  final String title;
  final List<Color> colors;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: colors)),
      child: Align(
        alignment: Alignment.bottomLeft,
        child: Padding(
          padding: const EdgeInsets.${likes ? "fromLTRB(20, 20, 72, 20)" : "all(20)"},
          child: Text(
            title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }
}
`
    : "";

  const flipCls = picked.has("flip-card")
    ? `
/// 뒤집는 카드의 앞면. 실제 앱에서는 카드 뒷무늬 그림으로 바꿔도 된다.
class _FlipFront extends StatelessWidget {
  const _FlipFront({required this.title});
  final String title;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [kBrand, Color.lerp(kBrand, Colors.black, 0.35)!],
        ),
      ),
      alignment: Alignment.center,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text('✦', style: TextStyle(color: Colors.white, fontSize: 28, height: 1)),
          const SizedBox(height: 4),
          Text(title, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
          const SizedBox(height: 2),
          Text(${dartStr(FLIP.hint)}, style: TextStyle(color: Colors.white.withValues(alpha: 0.75), fontSize: 13)),
        ],
      ),
    );
  }
}

/// 뒤집는 카드의 뒷면
class _FlipBack extends StatelessWidget {
  const _FlipBack({required this.label, required this.title});
  final String label;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(label, style: TextStyle(fontSize: 13, color: Colors.black.withValues(alpha: 0.45))),
          const SizedBox(height: 6),
          Text(title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1.3)),
        ],
      ),
    );
  }
}
`
    : "";
  const fanCard = picked.has("fan-card-stack")
    ? `
const _fanColors = [
${Array.from({ length: FAN_COUNT }, (_, j) => `  [${photoColors(s.brandColor, j).map(dc).join(", ")}],`).join("\n")}
];

/// 부채꼴 카드 한 장. 실제 앱에서는 사진·금액 같은 진짜 내용으로 바꾼다.
class _FanCard extends StatelessWidget {
  const _FanCard({required this.item, required this.colors});
  final _Item item;
  final List<Color> colors;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: colors),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          CircleAvatar(
            backgroundColor: Colors.white.withValues(alpha: 0.25),
            child: Text(item.initial, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
          ),
          const Spacer(),
          Text(
            item.title,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}
`
    : "";
  const whenLists = picked.has("wheel-picker")
    ? `\nconst _days = [${WHEN.days.map(dartStr).join(", ")}];\nconst _times = [\n${WHEN.times.map((x) => `  ${dartStr(x)},\n`).join("")}];\n`
    : "";

  // 앱 전체를 덮는 기법
  const guide = picked.has("coach-mark");
  const intro = picked.has("onboarding-intro");
  const lock = picked.has("tactile-keypad");
  const edits = picked.has("stacked-card-modal");
  const extraClasses = [
    picked.has("parallax-card") || zoom ? DART_SCENERY : "",
    picked.has("parallax-card") ? DART_PHOTO_TITLE : "",
    picked.has("swipe-card-deck") ? DART_DECK : "",
    picked.has("container-transform") ? dartSearch(detailPage) : "",
    picked.has("scrollytelling-bento") ? dartStory(s.tabs) : "",
    edits ? DART_NAME_PAGE : "",
    lock ? DART_LOCK : "",
    rich ? dartItemPage(zoom, detailTabs, s.brandColor) : "",
  ].join("");
  /** 목록에서 연 상세를 따로 그리면, 기본 상세는 내 정보 화면이 쓸 때만 남긴다 */
  const plainDetail = !rich || (kinds.has("profile") && !picked.has("expandable-tile"));
  const gooey = picked.has("gooey-segmented");
  const introArt = intro
    ? `
/// 소개 화면 그림이 들어갈 자리. 실제 앱에서는 Image.asset(…) 으로 바꾼다.
class _IntroArt extends StatelessWidget {
  const _IntroArt({required this.colors, required this.child});
  final List<Color> colors;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 180,
      height: 180,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(56),
        gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: colors),
      ),
      child: child,
    );
  }
}
`
    : "";
  const firstRun =
    (guide || intro
      ? `  // 실제 앱: 봤는지를 기기에 저장해 두고, 처음 켰을 때만 true 로 시작한다.\n${intro ? "  bool _intro = true;\n" : ""}${guide ? `  bool _guide = true;\n  final _nav = List.generate(${s.tabs.length}, (_) => GlobalKey());\n` : ""}`
      : "") + (lock ? "  bool _locked = true; // 실제 앱: 다시 켜거나 오래 자리를 비웠을 때 true 로 되돌린다.\n" : "");
  // 끈적한 선택 탭을 고르면 아이콘 탭바 대신 탭 이름이 든 세그먼트가 탭바가 된다.
  // 안내 말풍선은 segmentKeys 로 칸마다 짚는다.
  /** 분야 화면이 어두우면 그 탭에서 탭바도 어둡다. 음악은 재생 막대가 어디서나 보여 늘 어둡다 */
  const darkBar = !fr?.dark ? "" : fr.kind === "music" ? "true" : "_tab == 0";
  const barTop = "Border(top: BorderSide(color: Color(0x0D000000)))";
  const barBox =
    darkBar === "_tab == 0"
      ? `BoxDecoration(color: _tab == 0 ? const Color(0xFF0D0D0D) : Colors.white, border: const ${barTop})`
      : `const BoxDecoration(color: ${darkBar ? "Color(0xFF0D0D0D)" : "Colors.white"}, border: ${barTop})`;
  const bottomBar = gooey
    ? `Container(
    decoration: ${barBox},
    child: SafeArea(
      top: false,
      child: SizedBox(
        height: 60,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Center(
            child: GooeySegmentedControl(
              labels: const [${s.tabs.map((t) => dartStr(t.label)).join(", ")}],
              selected: _tab,
              color: kBrand,
              spring: kSpring,
${guide ? "              segmentKeys: _nav,\n" : ""}              onChanged: (i) => setState(() => _tab = i),
            ),
          ),
        ),
      ),
    ),
  )`
    : `_BottomBar(
    selected: _tab,
${darkBar ? `    dark: ${darkBar},\n` : ""}${guide ? "    itemKeys: _nav,\n" : ""}    items: const [${s.tabs.map((t) => `(${dartStr(t.icon)}, ${dartStr(t.label)})`).join(", ")}],
    onChanged: (i) {
      if (i != _tab) HapticFeedback.selectionClick();
      setState(() => _tab = i);
    },
  )`;
  let shell = `Scaffold(
  body: IndexedStack(
    index: _tab,
    children: const [${s.tabs.map((_, i) => `_Tab${i}()`).join(", ")}],
  ),
  bottomNavigationBar: ${indent(bottomBar, 2).trimStart()},
)`;
  if (edits) shell = `StackedCardScope(\n  child: ${indent(shell, 2).trimStart()},\n)`;
  if (guide) {
    const steps = s.tabs.map((t, i) => `    CoachStep(target: _nav[${i}], title: ${dartStr(t.label)}, text: ${dartStr(tabLine(t))}),`).join("\n");
    shell = `CoachMarkHost(\n  visible: _guide${intro ? " && !_intro" : ""}${lock ? " && !_locked" : ""},\n  onDone: () => setState(() => _guide = false),\n  color: kBrand,\n  spring: kSpring,\n  steps: [\n${steps}\n  ],\n  child: ${indent(shell, 2).trimStart()},\n)`;
  }
  if (lock) {
    shell = `Stack(\n  fit: StackFit.expand,\n  children: [\n${indent(shell, 4)},\n    if (_locked) _LockScreen(onUnlock: () => setState(() => _locked = false)),\n  ],\n)`;
  }
  if (intro) {
    const pages = introPages(s)
      .map((p, i) => {
        const art = p.icon
          ? `_LineIcon(${dartStr(p.icon)}, size: 84, color: Colors.white)`
          : `Text(${dartStr(initial(p.title))}, style: TextStyle(color: Colors.white, fontSize: 84, fontWeight: FontWeight.w800))`;
        const colors = photoColors(s.brandColor, i).map((c) => `Color(0xFF${c.slice(1)})`).join(", ");
        return `IntroPage(\n  art: _IntroArt(\n    colors: [${colors}],\n    child: ${art},\n  ),\n  title: ${dartStr(p.title)},\n  text: ${dartStr(p.text)},\n),`;
      })
      .join("\n");
    shell = `Stack(\n  fit: StackFit.expand,\n  children: [\n${indent(shell, 4)},\n    if (_intro)\n      OnboardingIntro(\n        color: kBrand,\n        spring: kSpring,\n        onDone: () => setState(() => _intro = false),\n        pages: const [\n${indent(pages, 10)}\n        ],\n      ),\n  ],\n)`;
  }

  const hex = s.brandColor.replace("#", "").toUpperCase();
  // 분야 화면: 첫 탭을 그 분야 화면으로 바꾸고, 화면 코드는 파일 끝에 붙인다.
  const frameCode = fr ? dartFrame(fr.kind, s.frame!) : null;
  if (frameCode) {
    tabClasses[0] = `class _Tab0 extends StatelessWidget {\n  const _Tab0();\n\n  @override\n  Widget build(BuildContext context) => const _Frame();\n}\n`;
  }

  const lineIcons = usedIcons(s); // 이 앱이 쓰는 선 아이콘만 넣는다
  const shellParts = [
    gooey ? "" : dartBottomBar(!!darkBar, guide),
    lineIcons.length ? dartLineIcons(lineIcons, intro || picked.has("container-transform") || picked.has("scrollytelling-bento")) : "",
    s.tabs.some((t, i) => t.kind === "action" && !on("fan-card-stack", i)) ? DART_CHOICE : "",
    picked.has("wheel-picker") || picked.has("haptic-slider") ? DART_VALUE_ROW : "",
    (usesList && !detailTabs) || plainDetail ? DART_FACT : "",
  ].join("");

  const out = `// GENERATED by Tactile App Director — ${s.appName}
// persona: ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · brand ${s.brandColor}
//
// 사용법: npx tactile-ui add ${[...new Set(["fintech-wallet", ...picked, ...(frameCode?.motions ?? [])])].join(" ")}  (모션 템플릿을 lib/tactile/ 로 복사)
//        이 파일을 lib/tactile/app_shell.dart 로 저장하고
//        void main() => runApp(const TactileAppShell());
${(frameCode ? mergeDartImports([...imports, ...frameCode.imports]) : imports).join("\n")}

const kBrand = Color(0xFF${hex});
const kBackground = Color(0xFFF2F4F6);
const kSpring = SpringDescription(mass: 1, stiffness: ${ph.stiffness}, damping: ${ph.damping});
${whenLists}
class TactileAppShell extends StatelessWidget {
  const TactileAppShell({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: ${dartStr(s.appName)},
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: kBrand, primary: kBrand, surface: Colors.white, onSurface: const Color(0xFF191F28)),
        scaffoldBackgroundColor: kBackground,
        // 크기를 따로 적지 않은 글자
        textTheme: const TextTheme(bodyMedium: TextStyle(fontSize: 14, height: 1.5, letterSpacing: 0, color: Color(0xFF191F28))),
      ),
      home: const _Shell(),
    );
  }
}

class _Shell extends StatefulWidget {
  const _Shell();

  @override
  State<_Shell> createState() => _ShellState();
}

class _ShellState extends State<_Shell> {
  int _tab = 0;
${firstRun}
  @override
  Widget build(BuildContext context) {
    return ${indent(shell, 4).trimStart()};
  }
}

ScrollPhysics _platformPhysics(BuildContext context) {
  final platform = Theme.of(context).platform;
  return platform == TargetPlatform.iOS || platform == TargetPlatform.macOS
      ? const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics())
      : const ClampingScrollPhysics(parent: AlwaysScrollableScrollPhysics());
}

class _Item {
  const _Item(this.id, this.title, this.initial);
  final String id;
  final String title;
  final String initial;
}
${comma}${photo}${introArt}${fanCard}${flipCls}${itemCard}${extraClasses}${plainDetail ? DART_DETAIL_PAGE : ""}
${tabClasses.join("\n")}${shellParts}${frameCode ? frameCode.code : ""}`;
  return fr ? pruneUnused(out, "dart") : out;
}

/* ───────────── Dart 조각: 고른 기법이 쓰는 위젯 ───────────── */

/** 아래 탭바: 흰 바탕에 선 아이콘과 이름 */
const dartBottomBar = (dark: boolean, keys: boolean) => `
/// 아래 탭바: 선 아이콘과 이름. 고른 탭만 브랜드 색이다.
class _BottomBar extends StatelessWidget {
  const _BottomBar({required this.selected, required this.items, required this.onChanged${dark ? ", required this.dark" : ""}${keys ? ", required this.itemKeys" : ""}});
  final int selected;

  /// (아이콘, 이름)
  final List<(String, String)> items;
  final ValueChanged<int> onChanged;
${dark ? "  final bool dark;\n" : ""}${keys ? "  final List<GlobalKey> itemKeys;\n" : ""}
  @override
  Widget build(BuildContext context) {
    ${dark ? "final on = dark ? Colors.white : kBrand;\n    final off = dark ? const Color(0x66FFFFFF) : const Color(0x59000000);" : "const off = Color(0x59000000);"}
    return DecoratedBox(
      decoration: ${dark ? "BoxDecoration(\n        color: dark ? const Color(0xFF0D0D0D) : Colors.white,\n        border: Border(top: BorderSide(color: dark ? const Color(0x1AFFFFFF) : const Color(0x0D000000))),\n      )" : "const BoxDecoration(\n        color: Colors.white,\n        border: Border(top: BorderSide(color: Color(0x0D000000))),\n      )"},
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 60,
          // 큰 글자 설정에서도 이름이 막대 밖으로 넘치지 않게 한다
          child: MediaQuery.withClampedTextScaling(
            maxScaleFactor: 1.3,
            child: Row(
              children: [
                for (var i = 0; i < items.length; i++)
                  Expanded(
                    ${keys ? "key: itemKeys[i],\n                    " : ""}child: Semantics(
                      container: true,
                      button: true,
                      selected: i == selected,
                      child: GestureDetector(
                        key: ValueKey('tab-$i'),
                        behavior: HitTestBehavior.opaque,
                        onTap: () => onChanged(i),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _LineIcon(items[i].$1, color: i == selected ? ${dark ? "on" : "kBrand"} : off),
                            const SizedBox(height: 4),
                            Text(
                              items[i].$2,
                              maxLines: 1,
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w500, color: i == selected ? ${dark ? "on" : "kBrand"} : off),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
`;

/** 선 아이콘. names 만 넣는다 */
const dartLineIcons = (names: IconName[], sized: boolean) => `
/// 24×24 칸에 그린 선 아이콘
final _iconPaths = <String, Path>{
${names.map((n) => `  ${dartStr(n)}: ${indent(dartPath(ICON_PATHS[n]), 2).trimStart()},`).join("\n")}
};

class _LineIcon extends StatelessWidget {
  const _LineIcon(this.name, {required this.color${sized ? ", this.size = 24" : ""}});
  final String name;
  final Color color;
${sized ? "  final double size;\n" : ""}
  @override
  Widget build(BuildContext context) => CustomPaint(size: ${sized ? "Size.square(size)" : "const Size.square(24)"}, painter: _LineIconPainter(name, color));
}

class _LineIconPainter extends CustomPainter {
  const _LineIconPainter(this.name, this.color);
  final String name;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 24);
    canvas.drawPath(
      _iconPaths[name]!,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = ${sized ? "size.width > 40 ? 1.6 : 2" : "2"}
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..color = color,
    );
  }

  @override
  bool shouldRepaint(_LineIconPainter oldDelegate) => name != oldDelegate.name || color != oldDelegate.color;
}
`;

const DART_CHOICE = `
/// 여럿 가운데 하나를 고르는 둥근 단추
class _Choice extends StatelessWidget {
  const _Choice({required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      button: true,
      selected: selected,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(color: selected ? kBrand : const Color(0x0D000000), borderRadius: BorderRadius.circular(999)),
          child: Text(label, style: TextStyle(fontWeight: FontWeight.w600, color: selected ? Colors.white : const Color(0xFF191F28))),
        ),
      ),
    );
  }
}
`;

const DART_VALUE_ROW = `
/// 고르는 값의 이름(왼쪽)과 지금 값(오른쪽)
class _ValueRow extends StatelessWidget {
  const _ValueRow({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text(label, style: TextStyle(color: Colors.black.withValues(alpha: 0.5)))),
        Text(value, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
      ],
    );
  }
}
`;

const DART_FACT = `
/// 상세 화면의 한 줄. 실제 앱에서는 진짜 값을 넣는다.
class _Fact extends StatelessWidget {
  const _Fact(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 0, 8, 16),
      child: Row(
        children: [
          Expanded(child: Text(label, style: TextStyle(fontSize: 15, color: Colors.black.withValues(alpha: 0.5)))),
          Text(value, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500)),
        ],
      ),
    );
  }
}
`;

const DART_DETAIL_PAGE = `
class _DetailPage extends StatelessWidget {
  const _DetailPage({required this.item});
  final _Item item;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        toolbarHeight: 48,
        leading: IconButton(onPressed: () => Navigator.maybePop(context), tooltip: '뒤로', icon: const Icon(Icons.arrow_back_ios_new, size: 18)),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        children: [
          HeroSurface(
            tag: 'item-\${item.id}',
            color: kBrand.withValues(alpha: 0.08),
            radius: 28,
            // 카드가 커지는 동안엔 자리가 작다. 넘친 만큼 잘라 보여 준다.
            child: SingleChildScrollView(
              primary: false,
              physics: const NeverScrollableScrollPhysics(),
              padding: const EdgeInsets.all(28),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 32,
                    backgroundColor: kBrand.withValues(alpha: 0.12),
                    child: Text(item.initial, style: const TextStyle(color: Color(0xFF191F28), fontSize: 29, fontWeight: FontWeight.w400)),
                  ),
                  const SizedBox(height: 12),
                  Text(item.title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          const _Fact('상태', '진행 중'),
          const _Fact('메모', '없음'),
        ],
      ),
    );
  }
}
`;

/** 사진 자리에 그리는 풍경. 밋밋한 색만 깔면 시차나 확대가 눈에 보이지 않는다. */
const DART_SCENERY = `
/// 사진이 들어갈 자리에 그리는 풍경. 실제 앱에서는 Image.network(…, fit: BoxFit.cover) 로 바꾼다.
class _Scenery extends StatelessWidget {
  const _Scenery({required this.colors});
  final List<Color> colors;

  @override
  Widget build(BuildContext context) => CustomPaint(painter: _SceneryPainter(colors), size: Size.infinite);
}

class _SceneryPainter extends CustomPainter {
  const _SceneryPainter(this.colors);
  final List<Color> colors;

  @override
  void paint(Canvas canvas, Size size) {
    final (w, h) = (size.width, size.height);
    final area = Offset.zero & size;
    canvas.clipRect(area);
    canvas.drawRect(
      area,
      Paint()
        ..shader = LinearGradient(begin: const Alignment(-0.25, -1.66), end: const Alignment(0.25, 1.66), colors: colors).createShader(area),
    );
    canvas.drawCircle(Offset(w * 0.84 - 28, h * 0.22 + 28), 28, Paint()..color = Colors.white.withValues(alpha: 0.6));
    canvas.drawOval(Rect.fromLTWH(-w * 0.15, h * 0.58, w * 0.85, h * 0.9), Paint()..color = Colors.black.withValues(alpha: 0.1));
    canvas.drawOval(Rect.fromLTWH(w * 0.25, h * 0.68, w * 0.95, h * 0.9), Paint()..color = Colors.black.withValues(alpha: 0.15));
  }

  @override
  bool shouldRepaint(_SceneryPainter oldDelegate) => colors != oldDelegate.colors;
}
`;

const DART_PHOTO_TITLE = `
class _PhotoTitle extends StatelessWidget {
  const _PhotoTitle(this.title);
  final String title;

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.bottomLeft,
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Text(
          title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }
}
`;

const DART_DECK = `
/// 카드를 끝까지 넘긴 뒤에 보이는 자리
class _DeckEnd extends StatelessWidget {
  const _DeckEnd({required this.onAgain});
  final VoidCallback onAgain;

  @override
  Widget build(BuildContext context) {
    return Container(
      alignment: Alignment.center,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Text(${dartStr(DECK.empty)}, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
          TextButton(onPressed: onAgain, child: const Text(${dartStr(DECK.again)})),
        ],
      ),
    );
  }
}

class _RoundButton extends StatelessWidget {
  const _RoundButton({required this.icon, required this.color, required this.label, required this.onTap});
  final IconData icon;
  final Color color;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      onTap: onTap,
      excludeSemantics: true,
      child: TactilePressable(
        onTap: onTap,
        child: Container(
          width: 56,
          height: 56,
          decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
          child: Icon(icon, color: color, size: 28),
        ),
      ),
    );
  }
}
`;

const dartSearch = (page: string) => `
class _SearchBar extends StatelessWidget {
  const _SearchBar();

  @override
  Widget build(BuildContext context) {
    return Material(
      type: MaterialType.transparency,
      child: Container(
        height: 52,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(
          children: [
            const _LineIcon('search', size: 20, color: Color(0x80000000)),
            const SizedBox(width: 10),
            Expanded(
              child: Text(${dartStr(SEARCH.hint)}, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, color: Colors.black.withValues(alpha: 0.5))),
            ),
          ],
        ),
      ),
    );
  }
}

/// 검색창이 커져서 된 화면. 적는 대로 목록을 거른다.
class _SearchPage extends StatefulWidget {
  const _SearchPage({required this.items, required this.onBack});
  final List<_Item> items;
  final VoidCallback onBack;

  @override
  State<_SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<_SearchPage> {
  String _text = '';

  @override
  Widget build(BuildContext context) {
    final word = _text.trim().toLowerCase();
    final found = [
      for (final item in widget.items)
        if (item.title.toLowerCase().contains(word)) item,
    ];
    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        backgroundColor: kBackground,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(onPressed: widget.onBack, tooltip: '뒤로', icon: const Icon(Icons.arrow_back_ios_new, size: 18)),
        titleSpacing: 0,
        title: Padding(
          padding: const EdgeInsets.only(right: 16),
          child: TextField(
            autofocus: true,
            textInputAction: TextInputAction.search,
            style: const TextStyle(fontSize: 16),
            decoration: InputDecoration(
              hintText: ${dartStr(SEARCH.hint)},
              isDense: true,
              filled: true,
              fillColor: Colors.white,
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
            ),
            onChanged: (v) => setState(() => _text = v),
          ),
        ),
      ),
      body: found.isEmpty
          ? const Center(child: Text(${dartStr(SEARCH.empty)}))
          : ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: found.length,
              separatorBuilder: (context, index) => const SizedBox(height: 8),
              itemBuilder: (context, i) => TactilePressable(
                onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => ${page}(item: found[i]))),
                child: Container(
                  height: 56,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: Row(
                    children: [
                      Expanded(child: Text(found[i].title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))),
                      const Icon(Icons.chevron_right_rounded, size: 24, color: Color(0x40000000)),
                    ],
                  ),
                ),
              ),
            ),
    );
  }
}
`;

const dartStory = (tabs: TabSpec[]) => `
/// 스크롤하며 보는 앱 소개로 들어가는 줄
class _StoryCard extends StatelessWidget {
  const _StoryCard();

  @override
  Widget build(BuildContext context) {
    return TactilePressable(
      onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => const _StoryPage())),
      child: Container(
        height: 56,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
        child: const Row(
          children: [
            Expanded(child: Text(${dartStr(STORY.open)}, style: TextStyle(color: kBrand, fontSize: 15, fontWeight: FontWeight.w700))),
            Icon(Icons.chevron_right_rounded, size: 20, color: kBrand),
          ],
        ),
      ),
    );
  }
}

class _StoryPage extends StatelessWidget {
  const _StoryPage();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: kBackground,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(onPressed: () => Navigator.maybePop(context), tooltip: '뒤로', icon: const Icon(Icons.arrow_back_ios_new, size: 18)),
      ),
      body: SafeArea(
        top: false,
        child: ScrollytellingBento(
          steps: const [
${tabs.map((t) => `            BentoStep(title: ${dartStr(t.label)}, body: ${dartStr(tabLine(t))}, tile: _LineIcon(${dartStr(t.icon)}, size: 44, color: kBrand)),`).join("\n")}
          ],
          footer: SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
              child: TactilePressable(
                onTap: () => Navigator.of(context).pop(),
                child: Container(
                  height: 56,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: kBrand, borderRadius: BorderRadius.circular(16)),
                  child: const Text(${dartStr(STORY.done)}, style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
`;

const DART_NAME_PAGE = `
/// 카드형 창 안의 이름 고치기
class _NamePage extends StatefulWidget {
  const _NamePage({required this.name});
  final String name;

  @override
  State<_NamePage> createState() => _NamePageState();
}

class _NamePageState extends State<_NamePage> {
  late final _text = TextEditingController(text: widget.name);

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(${dartStr(EDIT.title)}, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
          const SizedBox(height: 20),
          TextField(
            controller: _text,
            style: const TextStyle(fontSize: 16),
            decoration: InputDecoration(
              hintText: ${dartStr(FIELD.label)},
              filled: true,
              fillColor: kBackground,
              contentPadding: const EdgeInsets.all(16),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 16),
          TactilePressable(
            onTap: () => Navigator.of(context).pop(_text.text),
            child: Container(
              height: 56,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: kBrand, borderRadius: BorderRadius.circular(16)),
              child: const Text(${dartStr(EDIT.save)}, style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }
}
`;

const DART_LOCK = `
/// 비밀번호를 맞춰야 앱이 열린다.
/// 실제 앱: 비밀번호를 코드에 적지 않는다. 서버에 물어보거나 기기의 안전한 저장소에 둔 값과 비교한다.
class _LockScreen extends StatefulWidget {
  const _LockScreen({required this.onUnlock});
  final VoidCallback onUnlock;

  @override
  State<_LockScreen> createState() => _LockScreenState();
}

class _LockScreenState extends State<_LockScreen> {
  final _pin = GlobalKey<PinInputState>();

  @override
  Widget build(BuildContext context) {
    return BlockSemantics(
      child: Material(
        color: Colors.white,
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: PinInput(
                key: _pin,
                length: ${LOCK.pin.length},
                color: kBrand,
                title: ${dartStr(LOCK.title)},
                onCompleted: (code) {
                  if (code == ${dartStr(LOCK.pin)}) {
                    widget.onUnlock();
                  } else {
                    _pin.currentState?.shake();
                  }
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
`;

const dartItemPage = (zoom: boolean, tabs: boolean, brand: string) => {
  const head = `HeroSurface(
  tag: 'item-\${item.id}',
  color: kBrand.withValues(alpha: 0.08),
  radius: 28,
  // 카드가 커지는 동안엔 자리가 작다. 넘친 만큼 잘라 보여 준다.
  child: SingleChildScrollView(
    primary: false,
    physics: const NeverScrollableScrollPhysics(),
    padding: const EdgeInsets.all(28),
    child: Column(
      children: [
        CircleAvatar(
          radius: 32,
          backgroundColor: kBrand.withValues(alpha: 0.12),
          child: Text(item.initial, style: const TextStyle(color: Color(0xFF191F28), fontSize: 29, fontWeight: FontWeight.w400)),
        ),
        const SizedBox(height: 12),
        Text(item.title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
      ],
    ),
  ),
),
${zoom ? `const SizedBox(height: 16),
// 두 손가락으로 벌리거나 두 번 누르면 커진다.
ClipRRect(
  borderRadius: BorderRadius.circular(24),
  child: SizedBox(
    height: 220,
    child: PinchZoom(
      semanticLabel: '\${item.title} 사진',
      spring: kSpring,
      child: const _Scenery(colors: [${photoColors(brand, 1).map((c) => `Color(0xFF${c.slice(1)})`).join(", ")}]),
    ),
  ),
),
` : ""}`;
  const body = tabs
    ? `StickyTabSync(
  color: kBrand,
  background: Colors.white,
  spring: kSpring,
  header: SliverToBoxAdapter(
    child: Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
${indent(head, 10)}        ],
      ),
    ),
  ),
  sections: const [
${DETAIL.sections.map((x) => `    TabSection(label: ${dartStr(x.label)}, child: _DetailSection(title: ${dartStr(x.label)}, lines: [${x.lines.map(dartStr).join(", ")}])),`).join("\n")}
  ],
)`
    : `ListView(
  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
  children: [
${indent(head, 4)}    const SizedBox(height: 24),
    const _Fact('상태', '진행 중'),
    const _Fact('메모', '없음'),
  ],
)`;
  return `
/// 목록에서 연 상세 화면
class _ItemPage extends StatelessWidget {
  const _ItemPage({required this.item});
  final _Item item;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        toolbarHeight: 48,
        leading: IconButton(onPressed: () => Navigator.maybePop(context), tooltip: '뒤로', icon: const Icon(Icons.arrow_back_ios_new, size: 18)),
      ),
      body: ${indent(body, 6).trimStart()},
    );
  }
}
${tabs ? `
/// 상세 화면의 탭 하나. 실제 앱에서는 줄마다 진짜 내용을 넣는다.
class _DetailSection extends StatelessWidget {
  const _DetailSection({required this.title, required this.lines});
  final String title;
  final List<String> lines;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 24, 16, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
          const SizedBox(height: 12),
          for (final line in lines)
            Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: kBackground, borderRadius: BorderRadius.circular(16)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(line, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Text(${dartStr(DETAIL.line)}, style: TextStyle(color: Colors.black.withValues(alpha: 0.55))),
                ],
              ),
            ),
        ],
      ),
    );
  }
}
` : ""}`;
};

/* ───────────── React Native(Expo) 생성 ───────────── */

/** JS 문자열 리터럴. JSON 이스케이프라 따옴표·역슬래시·개행·${} 모두 안전하다(템플릿 리터럴을 쓰지 않음). */
export function jsStr(s: string): string {
  return JSON.stringify(s).replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));
}

/** RN App Shell 이 쓰는 Tactile 템플릿(=fintech-wallet 키트의 구성 모션)과 그 외부 패키지 */
export const RN_SHELL_DEPENDENCIES = ["expo-haptics", "react-native-reanimated", "react-native-gesture-handler"];

const RN_MOTION_IMPORT: Record<ShellMotion, string> = {
  "progress-ring": `import { ProgressRing } from "./ProgressRing";`,
  "live-tracker": `import { LiveTracker } from "./LiveTracker";`,
  "flip-card": `import { FlipCard } from "./FlipCard";`,
  "step-wizard": `import { StepWizard } from "./StepWizard";`,
  "streaming-text": `import { StreamingText } from "./StreamingText";`,
  "value-flash": `import { ValueFlash } from "./ValueFlash";`,
  "breathing-circle": `import { BreathingCircle } from "./BreathingCircle";`,
  "floating-hearts": `import { FloatingHearts } from "./FloatingHearts";`,
  "mini-player": `import { MiniPlayer } from "./MiniPlayer";`,
  "drag-pin": `import { DragPin } from "./DragPin";`,
  "scan-frame": `import { ScanFrame } from "./ScanFrame";`,
  "hold-compare": `import { HoldCompare } from "./HoldCompare";`,
  "page-turn": `import { PageTurn } from "./PageTurn";`,
  "swipe-action-row": `import { SwipeActionRow } from "./SwipeActionRow";`,
  "context-menu": `import { TactileContextMenu, type TactileContextMenuHandle } from "./ContextMenu";`,
  "rubber-band-refresh": `import { RubberBandScrollView } from "./RubberBandRefresh";`,
  "magnetic-fab": `import { MagneticFab } from "./MagneticFab";`,
  "scrubbing-chart": `import { ScrubbingChart } from "./ScrubbingChart";`,
  "morphing-action-button": `import { MorphingActionButton } from "./MorphingActionButton";`,
  "confetti-burst": `import { ConfettiBurst, type ConfettiBurstHandle } from "./ConfettiBurst";`,
  "floating-pill": `import { FloatingPillHost, type FloatingPillHandle } from "./FloatingPill";`,
  "haptic-slider": `import { HapticSlider } from "./HapticSlider";`,
  "spring-toggle": `import { SpringToggle } from "./SpringToggle";`,
  "reorder-list": `import { ReorderList, moveItem } from "./ReorderList";`,
  "undo-snackbar": `import { UndoSnackbarHost, type UndoSnackbarHandle } from "./UndoSnackbar";`,
  "expandable-tile": `import { ExpandableTile } from "./ExpandableTile";`,
  "shake-field": `import { ShakeField, type ShakeFieldHandle } from "./ShakeField";`,
  "snap-carousel": `import { SnapCarousel } from "./SnapCarousel";`,
  "filter-chips": `import { FilterChips, FilterFade } from "./FilterChips";`,
  "wheel-picker": `import { WheelPicker } from "./WheelPicker";`,
  "double-tap-like": `import { DoubleTapLike } from "./DoubleTapLike";`,
  "gooey-segmented": `import { GooeySegmentedControl } from "./GooeySegmented";`,
  "fan-card-stack": `import { FanCardStack } from "./FanCardStack";`,
  "coach-mark": `import { CoachMarkHost } from "./CoachMark";`,
  "onboarding-intro": `import { OnboardingIntro } from "./OnboardingIntro";`,
  "skeleton-shimmer": `import { Shimmer, SkeletonBox } from "./SkeletonShimmer";`,
  "container-transform": `import { ContainerTransform } from "./ContainerTransform";`,
  "swipe-card-deck": `import { SwipeCardDeck, type SwipeCardDeckHandle } from "./SwipeCardDeck";`,
  "parallax-card": `import { ParallaxCard } from "./ParallaxCard";`,
  "scrollytelling-bento": `import { ScrollytellingBento } from "./ScrollytellingBento";`,
  "pinch-zoom": `import { PinchZoom } from "./PinchZoom";`,
  "sticky-tab-sync": `import { StickyTabSync } from "./StickyTabSync";`,
  "stacked-card-modal": `import { StackedCardScope, useStackedCardModal } from "./StackedCardModal";`,
  "tactile-keypad": `import { PinInput, type PinInputHandle } from "./TactileKeypad";`,
};

export function generateRNAppShell(spec: AppSpec): string {
  const s = normalizeSpec(spec);
  const look = s.look;
  const hero = heroColors(look, s.brandColor);
  const ph = PERSONA_PHYSICS[s.persona];
  const kinds = shellKinds(s);
  const fr = frameInfo(s.frame);
  const usesList = kinds.has("dashboard") || kinds.has("feed");
  const picked = new Set(activeMotions(s));
  const on = (id: ShellMotion, i: number) => picked.has(id) && motionTabs(s, id).includes(i);
  const morph = picked.has("morphing-action-button");
  const usesSlide = (kinds.has("dashboard") || kinds.has("action")) && !morph;
  const swipe = picked.has("swipe-action-row");
  const menu = picked.has("context-menu");
  const reorder = picked.has("reorder-list");
  const rowExtras = swipe || menu;
  /** 카드가 스크린리더 동작(삭제·위로 옮기기 등)을 받는지 */
  const cardActions = rowExtras || reorder;
  const shakeHome = picked.has("shake-field") && kinds.has("dashboard");
  const guide = picked.has("coach-mark");
  const intro = picked.has("onboarding-intro");
  const lock = picked.has("tactile-keypad");
  const edits = picked.has("stacked-card-modal");
  const shimmer = picked.has("skeleton-shimmer");
  const search = picked.has("container-transform");
  const story = picked.has("scrollytelling-bento");
  const deck = picked.has("swipe-card-deck");
  const zoom = picked.has("pinch-zoom");
  const detailTabs = picked.has("sticky-tab-sync");
  const scenery = zoom || picked.has("parallax-card");
  /** 목록에서 연 상세를 따로 그리는지 */
  const rich = zoom || detailTabs;
  const loader = !shimmer;
  /** 흐르는 색(gradient)을 쓰는지 */
  const frameCode = fr ? rnFrame(fr.kind, s.frame!) : null;
  const flows = /(^|[^-\w])gradient\(/.test(frameCode?.code ?? "") || look === "photo" || deck || scenery || (["snap-carousel", "double-tap-like", "flip-card", "fan-card-stack", "hold-compare", "onboarding-intro"] as const).some((m) => picked.has(m));
  /** 이 앱이 쓰는 선 아이콘만 넣는다 */
  const lineIcons = usedIcons(s);
  const gooey = picked.has("gooey-segmented");
  /** 시트에 칸과 바퀴가 함께 있으면 글자판이 올라왔을 때 넘친다 → 시트 안을 스크롤되게 */
  const scrollSheet = s.tabs.some((t, i) => t.kind === "dashboard" && (on("fan-card-stack", i) || (on("wheel-picker", i) && on("shake-field", i))));

  const imports = [
    `import * as Haptics from "expo-haptics";`,
    `import { ${guide ? "createRef, " : ""}useEffect, useRef, useState, ${picked.has("rubber-band-refresh") ? "type ComponentProps, " : ""}type ReactNode } from "react";`,
    `import { ${loader ? "AccessibilityInfo, Animated, " : ""}${lineIcons.length ? "Image, " : ""}${shakeHome ? "KeyboardAvoidingView, " : ""}${picked.has("shake-field") ? "Keyboard, " : ""}${kinds.has("dashboard") || story ? "Modal, " : ""}Platform, Pressable, ${scrollSheet || search ? "ScrollView, " : ""}StatusBar, StyleSheet, Text, ${search || edits ? "TextInput, " : ""}View${loader ? ", type DimensionValue" : ""}${flows ? ", type ViewStyle" : ""} } from "react-native";`,
    `import { GestureHandlerRootView } from "react-native-gesture-handler";`,
    picked.has("parallax-card") ? `import { useSharedValue } from "react-native-reanimated";` : null,
    `import { CollapsingHeaderScrollView } from "./CollapsingHeader";`,
    `import { HeroCard${cardActions ? ", type HeroCardProps" : ""} } from "./HeroCard";`,
    kinds.has("dashboard") ? `import { RollingCounter } from "./RollingCounter";` : null,
    usesSlide ? `import { SlideToAct } from "./SlideToAct";` : null,
    kinds.has("dashboard") ? `import { SnappingSheet } from "./SnappingSheet";` : null,
    ...[...picked].map((m) => RN_MOTION_IMPORT[m]),
  ].filter((x) => x !== null);

  /** 줄을 지우거나 더하는 기법이 있으면 목록을 상태로 둔다 */
  const editable = (i: number) => on("swipe-action-row", i) || on("context-menu", i) || on("magnetic-fab", i) || on("reorder-list", i);
  /** 줄을 잡아 옮기는 동안 당겨서 새로고침을 멈춘다 */
  const pausable = (i: number) => on("reorder-list", i) && on("rubber-band-refresh", i);
  const party = (i: number) => on("confetti-burst", i) || on("floating-pill", i);
  /** 고른 기법이 쓰는 상태와 함수 */
  const extras = (t: TabSpec, i: number) => {
    const done = `${t.ctaLabel} 완료`;
    const doneText = t.kind === "dashboard" ? `${t.metricLabel}에 반영됐어요` : "잘 처리됐어요";
    return [
      editable(i) ? `  const [rows, setRows] = useState(ITEMS);\n` : "",
      on("filter-chips", i)
        ? `  const [picked, setPicked] = useState<number[]>([]); // 켜진 필터. 비어 있으면 전체\n  const shown = ${editable(i) ? "rows" : "ITEMS"}.filter((item) => !picked.length || picked.some((f) => Tab${i}_FILTERS[f].items.includes(item.id)));\n`
        : "",
      on("filter-chips", i) && on("reorder-list", i)
        ? `  /** 걸러진 목록에서 옮긴 자리를 전체 목록의 자리로 바꾼다 */\n  const move = (from: number, to: number) => setRows((r) => moveItem(r, r.indexOf(shown[from]), r.indexOf(shown[Math.max(0, Math.min(shown.length - 1, to))])));\n`
        : "",
      on("wheel-picker", i) ? `  const [when, setWhen] = useState([0, 0]); // 고른 날짜와 시간의 번호\n` : "",
      on("double-tap-like", i)
        ? `  const [liked, setLiked] = useState<number[]>([]); // 좋아요를 누른 사진\n  const like = (i: number, v: boolean) => setLiked((l) => (v ? [...l, i] : l.filter((x) => x !== i)));\n`
        : "",
      on("swipe-card-deck", i) ? `  const deck = useRef<SwipeCardDeckHandle>(null);\n  const [deckRound, setDeckRound] = useState(0); // 처음부터 다시 볼 때마다 1씩 는다\n` : "",
      on("parallax-card", i) ? `  const scrollY = useSharedValue(0);\n` : "",
      pausable(i) ? `  const [moving, setMoving] = useState(false);\n` : "",
      on("undo-snackbar", i)
        ? `  const undo = useRef<UndoSnackbarHandle>(null);\n  const remove = (item: Item) => {\n    const at = rows.indexOf(item);\n    setRows((r) => r.filter((x) => x.id !== item.id));\n    undo.current?.show("한 줄을 지웠어요", () => setRows((r) => (r.some((x) => x.id === item.id) ? r : [...r.slice(0, at), item, ...r.slice(at)])));\n  };\n`
        : "",
      on("shake-field", i) ? `  const name = useRef<ShakeFieldHandle>(null);\n` : "",
      on("magnetic-fab", i)
        ? `  const added = useRef(0);\n  const add = () => {\n    const n = ++added.current;\n${on("filter-chips", i) ? "    setPicked([]); // 새 줄이 걸러져 안 보이는 일이 없게\n" : ""}    setRows((r) => [{ id: "t${i}-new" + n, title: "새 항목 " + n, initial: "+" }, ...r]);\n  };\n`
        : "",
      on("rubber-band-refresh", i)
        ? `  const refresh = async () => {\n    await new Promise((r) => setTimeout(r, 900)); // 실제 앱: 여기서 목록을 다시 불러온다\n${editable(i) ? "    setRows(ITEMS);\n" : ""}  };\n`
        : "",
      on("confetti-burst", i) ? `  const confetti = useRef<ConfettiBurstHandle>(null);\n` : "",
      on("floating-pill", i) ? `  const pill = useRef<FloatingPillHandle>(null);\n` : "",
      party(i)
        ? `  const celebrate = () => {\n${on("confetti-burst", i) ? "    confetti.current?.burst();\n" : ""}${on("floating-pill", i) ? `    pill.current?.show({ title: ${jsStr(done)} });\n    pill.current?.complete(${jsStr(done)}, ${jsStr(doneText)});\n` : ""}  };\n`
        : "",
    ].join("");
  };
  /** 화면 전체를 감싸는 기법들. body 는 4칸 들여쓰기된 JSX */
  const wrap = (body: string, i: number) => {
    const nest = (open: string, inner: string, close: string) => `    ${open}\n${indent(inner, 2)}\n    ${close}`;
    if (on("magnetic-fab", i)) {
      body = nest(`<View style={styles.fill}>`, `${body}\n    <MagneticFab onPress={add} accessibilityLabel="새로 만들기" color={BRAND}>\n      <Text style={styles.fabText}>+</Text>\n    </MagneticFab>`, `</View>`);
    }
    if (on("undo-snackbar", i)) body = nest(`<UndoSnackbarHost ref={undo} color=${jsStr(tint(s.brandColor))} spring={SPRING}>`, body, `</UndoSnackbarHost>`);
    if (on("confetti-burst", i)) body = nest(`<ConfettiBurst ref={confetti}>`, body, `</ConfettiBurst>`);
    if (on("floating-pill", i)) body = nest(`<FloatingPillHost ref={pill} topInset={topInset + 4} accent={BRAND}>`, body, `</FloatingPillHost>`);
    return body;
  };

  const rnAmount = `<View style={{ height: 24 }} />
<ValueRow label="수량" value={amount + "개"} />
<HapticSlider value={amount} onValueChange={setAmount} min={1} max={10} step={1} format={(v) => v + "개"} color={BRAND} spring={SPRING} accessibilityLabel="수량" />
`;

  const rnWheel = `<View style={{ height: 20 }} />
<ValueRow label="언제" value={DAYS[when[0]] + " " + TIMES[when[1]]} />
<WheelPicker columns={[DAYS, TIMES]} labels={[${WHEN.labels.map(jsStr).join(", ")}]} initial={when} onChange={setWhen} visible={3} />
`;

  /** 부채꼴로 펼쳐서 고르기. 선택 칩 자리를 대신하고, 고른 이름은 아래 글자로도 보여 준다(R6). */
  const rnFan = `<View style={styles.fan}>
  <FanCardStack
    items={ITEMS.slice(0, ${FAN_COUNT})}
    keyOf={(item) => item.id}
    labelOf={(item) => item.title}
    selected={selected}
    onSelect={setSelected}
    cardWidth={${FAN_CARD.width}}
    cardHeight={${FAN_CARD.height}}
    spring={SPRING}
    renderCard={(item) => (
      <View style={[styles.fanCard, gradient(...FAN_COLORS[ITEMS.indexOf(item) % FAN_COLORS.length])]}>
        <View style={styles.fanAvatar}>
          <Text style={styles.fanAvatarText}>{item.initial}</Text>
        </View>
        <Text style={styles.fanTitle} numberOfLines={2}>
          {item.title}
        </Text>
      </View>
    )}
  />
  <Text style={styles.fanPicked}>{ITEMS[selected].title}</Text>
</View>
`;

  const rnField = `<View style={{ height: 20 }} />
<ShakeField ref={name} label=${jsStr(FIELD.label)} color={BRAND} validator={(v) => (v.trim() ? null : ${jsStr(FIELD.error)})} />
`;
  /** 흰 카드 안은 요소 사이가 이미 6씩 벌어져 있어, 띄우는 칸을 그만큼 줄인다 */
  const inCard = (code: string) => code.replace(/^<View style=\{\{ height: (\d+) \}\} \/>/, (_, h) => `<View style={{ height: ${Number(h) - 12} }} />`);
  const rnCheck = `if (!name.current?.validate()) throw new Error("빈칸"); // 칸이 흔들리고 버튼은 처음으로 돌아간다
Keyboard.dismiss();
`;
  const photos = (t: TabSpec, i: number) =>
    on("snap-carousel", i) || on("double-tap-like", i) || on("swipe-card-deck", i)
      ? `const ${`Tab${i}`}_PHOTOS = [\n${t.items.slice(0, on("snap-carousel", i) || on("swipe-card-deck", i) ? PHOTO_COUNT : 1).map((it, j) => `  { id: "p${j}", title: ${jsStr(photoTitle(it))}, colors: [${photoColors(s.brandColor, j).map((c) => jsStr(c)).join(", ")}] },`).join("\n")}\n];\n\n`
      : "";

  const filters = (t: TabSpec, i: number) =>
    on("filter-chips", i)
      ? `/** 실제 앱: 항목마다 분류 값을 두고 고른다 */\nconst Tab${i}_FILTERS = [\n${filterGroups(t).map((g) => `  { label: ${jsStr(g.label)}, items: [${g.items.map((j) => jsStr(`t${i}-${j}`)).join(", ")}] },`).join("\n")}\n];\n\n`
      : "";

  const items = (t: TabSpec, i: number) =>
    `[\n${t.items.map((it, j) => `  { id: ${jsStr(`t${i}-${j}`)}, title: ${jsStr(it)}, initial: ${jsStr(initial(it))} },`).join("\n")}\n]`;

  const header = (t: TabSpec, i: number) =>
    `<CollapsingHeaderScrollView title={${jsStr(t.title)}}${t.subtitle ? ` subtitle={${jsStr(t.subtitle)}}` : ""} topInset={topInset} backgroundColor={BACKGROUND} contentStyle={styles.content}${on("parallax-card", i) ? " scrollOffset={scrollY}" : ""}${on("rubber-band-refresh", i) ? ` renderScroll={(p) => <RefreshScroll {...p} onRefresh={refresh}${pausable(i) ? " enabled={!moving}" : ""} />}` : ""}>`;

  const list = (t: TabSpec, i: number, height: number) => {
    const sort = on("reorder-list", i);
    const filter = on("filter-chips", i);
    const moves = `[
                  { name: "up", label: "위로 옮기기", onPress: () => ${filter ? "move(i, i - 1)" : "setRows((r) => moveItem(r, i, Math.max(0, i - 1)))"} },
                  { name: "down", label: "아래로 옮기기", onPress: () => ${filter ? "move(i, i + 1)" : "setRows((r) => moveItem(r, i, i + 1))"} },
                ]`;
    const row = rowExtras
      ? `<ItemRow
                key={item.id}
                item={item}
                height={${height}}
                topInset={topInset}
                onRemove={() => ${on("undo-snackbar", i) ? "remove(item)" : "setRows((r) => r.filter((x) => x.id !== item.id))"}}${menu ? `
                onTop={() => setRows((r) => [item, ...r.filter((x) => x.id !== item.id)])}` : ""}${sort ? `
                handle={handle}
                moves={${moves}}` : ""}
              />`
      : sort
        ? `<ItemCard
                item={item}
                height={${height}}
                topInset={topInset}
                handle={handle}
                accessibilityActions={${moves}}
              />`
        : `<ItemCard key={item.id} item={item} height={${height}} topInset={topInset} />`;
    const body = sort
      ? `            <ReorderList
              data={${filter ? "shown" : "rows"}}
              keyOf={(item) => item.id}
              labelOf={(item) => item.title}
              spring={SPRING}
              onReorder={${filter ? "move" : "(from, to) => setRows((r) => moveItem(r, from, to))"}}${pausable(i) ? `
              onDragChange={setMoving}` : ""}
              renderItem={(item, i, handle) => (
                ${row.replace(/^ {16}key=.*\n/m, "").replace(/\n/g, "\n  ")}
              )}
            />`
      : `            {${filter ? "shown" : editable(i) ? "rows" : "ITEMS"}.map((item) => (
              ${row}
            ))}`;
    const like = on("double-tap-like", i);
    const card = (p: string) => `<View style={[styles.photo, gradient(${p}.colors[0], ${p}.colors[1])]}>
  <Text style={styles.photoText}>{${p}.title}</Text>
</View>`;
    const likable = (p: string, n: string) => `<DoubleTapLike liked={liked.includes(${n})} onChange={(v) => like(${n}, v)}>\n${indent(card(p), 2)}\n</DoubleTapLike>`;
    const photo = on("snap-carousel", i)
      ? `        <View style={styles.photos}>
          <SnapCarousel
            data={Tab${i}_PHOTOS}
            keyOf={(p) => p.id}
            height={180}
            color={BRAND}
            spring={SPRING}
            accessibilityLabel="추천"
            renderItem={(p${like ? ", i" : ""}) => (
              // 사진이 들어갈 자리. 실제 앱에서는 <Image source={{ uri }} style={{ flex: 1 }} /> 로 바꾼다.
${indent(like ? likable("p", "i") : card("p"), 14)}
            )}
          />
        </View>
`
      : like
        ? `        {/* 사진이 들어갈 자리. 실제 앱에서는 안쪽을 <Image source={{ uri }} style={{ flex: 1 }} /> 로 바꾼다. */}
        <View style={styles.likeCard}>
${indent(likable(`Tab${i}_PHOTOS[0]`, "0"), 10)}
        </View>
`
        : "";
    const searchBar = on("container-transform", i)
      ? `        <View style={styles.top}>
          <ContainerTransform
            closedRadius={16}
            closedColor="#fff"
            openColor={BACKGROUND}
            renderClosed={(open) => (
              <Pressable accessibilityRole="button" accessibilityLabel="검색" onPress={open} style={styles.searchBar}>
                <LineIcon name="search" size={20} color="rgba(0,0,0,0.5)" />
                <Text style={styles.searchHint}>{${jsStr(SEARCH.hint)}}</Text>
              </Pressable>
            )}
            renderOpen={(close) => <SearchPage items={${editable(i) ? "rows" : "ITEMS"}} onBack={close} topInset={topInset} />}
          />
        </View>
`
      : "";
    const playerCard = on("mini-player", i)
      ? `        <View style={styles.playerWrap}>
          <MiniPlayer title={${jsStr(PLAYER.track(t))}} subtitle={${jsStr(PLAYER.sub(t))}} color={BRAND} />
        </View>
`
      : "";
    const storyCard = on("scrollytelling-bento", i) ? `        <StoryCard topInset={topInset} />\n` : "";
    const flipCard = on("flip-card", i)
      ? `        <View style={styles.flip}>
          <FlipCard label={${jsStr(FLIP.front(t))}} height={150} spring={SPRING} front={<FlipFront title={${jsStr(FLIP.front(t))}} />} back={<FlipBack label={${jsStr(t.sectionLabel)}} title={${jsStr(FLIP.back(t))}} />} />
        </View>
`
      : "";
    const cards = on("swipe-card-deck", i)
      ? `        <View style={styles.deck}>
          <SwipeCardDeck
            key={deckRound}
            ref={deck}
            inScroll
            items={Tab${i}_PHOTOS}
            keyOf={(p) => p.id}
            spring={SPRING}
            renderCard={(p) => (
${indent(card("p").replace("styles.photo,", "styles.photo, styles.deckCard,"), 14)}
            )}
            onSwipe={() => {}} // 실제 앱: 어느 쪽으로 넘겼는지 저장한다
            empty={
              <View style={styles.deckEnd}>
                <Text style={styles.itemTitle}>{${jsStr(DECK.empty)}}</Text>
                <Pressable accessibilityRole="button" onPress={() => setDeckRound((n) => n + 1)} hitSlop={12}>
                  <Text style={styles.link}>{${jsStr(DECK.again)}}</Text>
                </Pressable>
              </View>
            }
          />
        </View>
        <View style={styles.deckButtons}>
          <Press label="패스" onPress={() => deck.current?.swipe("left")} style={styles.round}>
            <Text style={[styles.roundText, { color: "#F04452" }]}>✕</Text>
          </Press>
          <Press label="좋아요" onPress={() => deck.current?.swipe("right")} style={styles.round}>
            <Text style={[styles.roundText, { color: "#16C784" }]}>♥</Text>
          </Press>
        </View>
`
      : "";
    const parallax = on("parallax-card", i)
      ? `        {/* 스크롤 뷰의 바로 아래 자식이어야 자리를 바르게 잰다 */}
        <ParallaxCard scrollY={scrollY} height={200} depth={0.35} style={styles.depth} background={<Scenery colors={[${photoColors(s.brandColor, 3).map((c) => jsStr(c)).join(", ")}]} />}>
          <Text style={styles.photoText}>{${jsStr(photoTitle(t.items[1] ?? t.items[0]))}}</Text>
        </ParallaxCard>
`
      : "";
    const filterBar = filter
      ? `        <View style={styles.filters}>
          <FilterChips labels={Tab${i}_FILTERS.map((f) => f.label)} selected={picked} onChange={setPicked} color={BRAND} ${s.persona === "bouncy" ? "squash " : ""}spring={SPRING} />
        </View>
`
      : "";
    const listView = `<View style={styles.list}>
${body}
          </View>`;
    return `${searchBar}${storyCard}${flipCard}${playerCard}${cards}${photo}${parallax}        <Text style={styles.section} accessibilityRole="header">
          {${jsStr(t.sectionLabel)}}
        </Text>
${filterBar}        {loading ? (
          <RowSkeleton height={${height}} />
        ) : (
          ${filter ? `<FilterFade trigger={picked.join()} spring={SPRING}>\n            ${indent(listView, 2).trimStart()}\n          </FilterFade>` : listView}
        )}`;
  };

  const useLoading = `  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);`;

  const tabs = s.tabs.map((t, i) => {
    const name = `Tab${i}`;
    const data = `const ${name}_ITEMS: Item[] = ${items(t, i)};\n\n${photos(t, i)}${filters(t, i)}`;
    const shake = on("shake-field", i);
    const wheel = on("wheel-picker", i);
    const fan = on("fan-card-stack", i);
    const open = `function ${name}({ topInset }: { topInset: number }) {\n  const ITEMS = ${name}_ITEMS;\n`;

    if (t.kind === "dashboard") {
      const unit = metricStep(t.metricValue);
      /** 글자판이 올라오면 시트도 그만큼 위로 올라오게 감싼다 */
      const keyboard = (sheet: string) =>
        shake
          ? `        <KeyboardAvoidingView behavior="padding" style={styles.fill}>\n          {/* 글자판이 올라오면 시트도 그만큼 위로 올라온다 */}\n          <View style={styles.fill}>\n${indent(sheet, 4)}          </View>\n        </KeyboardAvoidingView>\n`
          : sheet;
      const step = on("haptic-slider", i) ? (unit > 1 ? `${unit} * amount` : "amount") : unit;
      const closeLater = party(i)
        ? `                // 완료 표시를 본 뒤 닫고 축하한다\n                setTimeout(() => {\n                  setOpen(false);\n                  celebrate();\n                }, 600);\n`
        : `                setTimeout(() => setOpen(false), 600); // 완료 표시를 본 뒤 닫는다\n`;
      /** 숫자 블록(이름 · 숫자). 링이 있으면 오른쪽에 목표 링을 둔다 */
      const counter = `          <Text style={${look === "card" ? "styles.muted" : "[styles.muted, styles.heroMuted]"}}>{${jsStr(t.metricLabel)}}</Text>
          {loading ? (
${shimmer ? `            <Shimmer>
              <SkeletonBox width={180} height={36} />
            </Shimmer>` : `            <Breathing label="불러오는 중">
              <Block width={180} height={36} />
            </Breathing>`}
          ) : (
            <RollingCounter value={value} suffix={${jsStr(t.metricSuffix)}} style={${look === "card" ? "styles.metric" : "{ ...styles.metric, ...styles.heroMetric }"}} />
          )}
`;
      const metric = on("progress-ring", i)
        ? `          <View style={styles.ringRow}>
            <View style={styles.grow}>
${indent(counter, 4)}            </View>
            <ProgressRing progress={value / ${name}_GOAL} label={${jsStr(ringLabel(t))}} size={76} color={${look === "card" ? "BRAND" : '"#fff"'}}${look === "card" ? "" : ' trackColor="rgba(255,255,255,0.25)"'} spring={SPRING}>
              <Text style={${look === "card" ? "styles.ringPct" : '[styles.ringPct, { color: "#fff" }]'}}>{Math.min(100, Math.round((value * 100) / ${name}_GOAL))}%</Text>
            </ProgressRing>
          </View>
`
        : counter;
      const homeCards =
        (on("drag-pin", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(PIN.title)}}</Text>
          <DragPin spots={PIN_SPOTS} value={spot} onChange={setSpot} color={BRAND} />
        </View>
`
          : "") +
        (on("scan-frame", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(SCAN.title)}}</Text>
          <ScanFrame found={scan === 2} hint={scan === 1 ? ${jsStr(SCAN.wait)} : ${jsStr(SCAN.hint)}} foundLabel={${jsStr(SCAN.found(t))}} height={220} color={BRAND} />
          <Press label={scan === 2 ? ${jsStr(SCAN.again)} : ${jsStr(SCAN.shoot)}} onPress={() => setScan((n) => (n === 2 ? 0 : 1))} style={[styles.button, { backgroundColor: BRAND, marginTop: 2, opacity: scan === 1 ? 0.5 : 1 }]}>
            <Text style={styles.buttonText}>{scan === 2 ? ${jsStr(SCAN.again)} : scan === 1 ? ${jsStr(SCAN.wait)} : ${jsStr(SCAN.shoot)}}</Text>
          </Press>
        </View>
`
          : "") +
        (on("hold-compare", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(COMPARE.title)}}</Text>
          {/* 사진이 들어갈 자리. 실제 앱: 원본 사진과 바꾼 사진 */}
          <HoldCompare
            label={${jsStr(COMPARE.label(t))}}
            height={200}
            before={<View style={[styles.layer, gradient("#8B95A1", "#4E5968")]} />}
            after={<View style={[styles.layer, gradient(BRAND, "#FF8A65")]} />}
          />
        </View>
`
          : "") +
        (on("page-turn", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(PAGE.title)}}</Text>
          <PageTurn pages={${name}_PAGES} label={${jsStr(PAGE.label(t))}} height={240} />
        </View>
`
          : "") +
        (on("streaming-text", i)
          ? `        {asked > 0 ? (
          <View style={[styles.card, styles.homeCard]}>
            <Text style={styles.muted}>{${jsStr(STREAM.title(t))}}</Text>
            <StreamingText key={asked} text={${jsStr(STREAM.text(t))}} style={styles.answer} />
          </View>
        ) : null}
`
          : "") +
        (on("breathing-circle", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(BREATHE.title)}}</Text>
          <View style={styles.center}>
            <BreathingCircle running={breathing} size={150} color={BRAND} onCycle={setBreaths} />
            <Text style={styles.muted}>{\`\${breaths}번 쉬었어요\`}</Text>
          </View>
          <Press label={breathing ? ${jsStr(BREATHE.stop)} : ${jsStr(BREATHE.start)}} onPress={() => setBreathing((b) => !b)} style={[styles.button, { backgroundColor: breathing ? "#4E5968" : BRAND, marginTop: 2 }]}>
            <Text style={styles.buttonText}>{breathing ? ${jsStr(BREATHE.stop)} : ${jsStr(BREATHE.start)}}</Text>
          </Press>
        </View>
`
          : "") +
        (on("value-flash", i)
          ? `        <View style={[styles.card, styles.homeCard]}>
          <Text style={styles.muted}>{${jsStr(LIVE.title)}}</Text>
          {${name}_LIVE.map((row, j) => (
            <View key={row} style={styles.liveRow}>
              <Text style={styles.liveName}>{row}</Text>
              <ValueFlash value={live[j]} label={row} format={(v) => (v > 0 ? "+" : "") + v.toFixed(1) + "%"} formatDiff={(d) => d.toFixed(1) + "%p"} style={styles.liveValue} />
            </View>
          ))}
        </View>
`
          : "") +
        (on("floating-hearts", i)
          ? `        <View style={[styles.card, styles.heartsCard]}>
          <View style={styles.grow}>
            <Text style={styles.muted}>{${jsStr(HEARTS.title)}}</Text>
            <Text style={styles.cheers}>{\`\${cheers}번\`}</Text>
          </View>
          <FloatingHearts count={cheers} label={${jsStr(HEARTS.label)}} color={BRAND} height={90} onTap={() => setCheers((n) => n + 1)} />
        </View>
`
          : "");
      const trackCard = on("live-tracker", i)
        ? `        {stage >= 0 ? (
          <View style={[styles.card, styles.trackCard]}>
            <Text style={styles.muted}>{${jsStr(TRACK.title(t))}}</Text>
            <LiveTracker steps={TRACK_STEPS} current={stage} eta={TRACK_ETA[stage] || undefined} color={BRAND} spring={SPRING} />
          </View>
        ) : null}
`
        : "";
      const liveData = on("value-flash", i)
        ? `/** 실시간 숫자. 실제 앱: 서버가 보내 주는 값 */\nconst ${name}_LIVE = [${liveRows(t).map((r) => jsStr(r.name)).join(", ")}];\nconst ${name}_LIVE_START = [${liveRows(t).map((r) => r.value.toFixed(1)).join(", ")}];\n\n`
        : "";
      const pageData = on("page-turn", i) ? `/** 읽던 글. 실제 앱: 저장해 둔 본문과 읽던 쪽 */\nconst ${name}_PAGES = [\n${PAGE.pages(t).map((x) => `  ${jsStr(x)},\n`).join("")}];\n\n` : "";
      return (
        liveData +
        pageData +
        (on("progress-ring", i) ? `/** 목표. 실제 앱: 사용자가 정한 값 */\nconst ${name}_GOAL = ${ringGoal(t.metricValue)};\n\n` : "") +
        data + open +
        `  const [value, setValue] = useState(${t.metricValue});
  const [open, setOpen] = useState(false);
${fan ? "  const [selected, setSelected] = useState(0);\n" : ""}
${on("haptic-slider", i) ? "  const [amount, setAmount] = useState(3);\n" : ""}${on("live-tracker", i) ? `  const [stage, setStage] = useState(-1); // 진행 단계. -1 이면 아직 시작 전
  // 주요 버튼을 끝내면 진행 단계가 나타나 ${TRACK.everyMs / 1000}초마다 한 단계씩 넘어간다. 실제 앱: 서버가 알려 주는 단계로 바꾼다
  useEffect(() => {
    if (stage < 0 || stage >= TRACK_STEPS.length - 1) return;
    const t = setTimeout(() => setStage((n) => n + 1), ${TRACK.everyMs});
    return () => clearTimeout(t);
  }, [stage]);
` : ""}${on("streaming-text", i) ? "  const [asked, setAsked] = useState(0); // 주요 버튼을 끝낸 횟수. 끝낼 때마다 답을 새로 쓴다\n" : ""}${on("breathing-circle", i) ? "  const [breathing, setBreathing] = useState(false);\n  const [breaths, setBreaths] = useState(0);\n" : ""}${on("floating-hearts", i) ? `  const [cheers, setCheers] = useState(${HEARTS.base});\n` : ""}${on("drag-pin", i) ? `  const [spot, setSpot] = useState(${PIN.start});\n` : ""}${on("scan-frame", i) ? `  const [scan, setScan] = useState(0); // 0 기다림 · 1 찾는 중 · 2 찾음
  // 찍으면 ${SCAN.ms / 1000}초 동안 찾다가 결과를 보여 준다. 실제 앱: 카메라로 찍고 인식 결과를 기다린다
  useEffect(() => {
    if (scan !== 1) return;
    const t = setTimeout(() => setScan(2), ${SCAN.ms});
    return () => clearTimeout(t);
  }, [scan]);
` : ""}${on("value-flash", i) ? `  const [live, setLive] = useState(${name}_LIVE_START);
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      const k = n;
      setLive((vals) => vals.map((v, j) => Math.round((v + LIVE_STEPS[(k + j) % LIVE_STEPS.length]) * 10) / 10));
    }, ${LIVE.everyMs});
    return () => clearInterval(id);
  }, []);
` : ""}${extras(t, i)}${useLoading}
  return (
${wrap(`    <View style={styles.fill}>
      ${header(t, i)}
        <View style={${look === "card" ? "styles.card" : look === "photo" ? `[styles.card, styles.heroCard, gradient(${jsStr(hero.bg[0])}, ${jsStr(hero.bg[1])}, 180)]` : "[styles.card, styles.heroCard]"}}>
${look === "photo" ? "          {/* 사진이 들어갈 자리. 실제 앱에서는 <ImageBackground> 로 바꾼다. */}\n" : ""}${metric}${on("scrubbing-chart", i) ? `          <View style={${look === "card" ? "styles.chart" : "[styles.chart, styles.heroChart]"}}>
            {loading ? null : (
              <ScrubbingChart
                points={[
${weekPoints(t.metricValue).map((w) => `                  { label: "${w.label}", value: ${w.value} },`).join("\n")}
                ]}
                height={190}
                color={BRAND}
                format={(v) => Math.round(v).toLocaleString() + ${jsStr(t.metricSuffix)}}
                accessibilityLabel={${jsStr(`${t.metricLabel} 일주일 흐름`)}}
              />
            )}
          </View>
` : ""}          <Press label={${jsStr(t.ctaLabel)}} onPress={() => setOpen(true)} style={[styles.button, { backgroundColor: ${look === "card" ? "BRAND" : '"#fff"'}${on("scrubbing-chart", i) || look === "bold" ? "" : ", marginTop: 14"} }]}>
            <Text style={${look === "card" ? "styles.buttonText" : "[styles.buttonText, styles.heroButtonText]"}}>{${jsStr(t.ctaLabel)}}</Text>
          </Press>
        </View>
${trackCard}${homeCards}${list(t, i, 72)}
      </CollapsingHeaderScrollView>
      <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={() => setOpen(false)}>
${keyboard(`        <SnappingSheet detents={${sheetDetents(shake, on("haptic-slider", i), wheel, fan)}} initialDetent={0} animateIn spring={SPRING} onDismiss={() => setOpen(false)}>
          ${fan || (wheel && shake) ? `<ScrollView contentContainerStyle={[styles.sheet, { paddingBottom: 140 }]} keyboardShouldPersistTaps="handled">` : "<View style={styles.sheet}>"}
            <Text style={styles.sheetTitle}>{${jsStr(t.ctaLabel)}}</Text>
            <Text style={styles.muted}>{${jsStr(`${t.metricLabel}에 반영됩니다`)}}</Text>
${shake ? indent(rnField, 12) : ""}${fan ? indent(rnFan, 12) : ""}${wheel ? indent(rnWheel, 12) : ""}${on("haptic-slider", i) ? indent(rnAmount, 12) : ""}            <View style={{ height: 40 }} />
${morph ? `            <MorphingActionButton
              label={${jsStr(t.ctaLabel)}}
              color={BRAND}
${s.persona === "bouncy" ? "              squash\n" : ""}              spring={SPRING}
${shake ? `              failLabel=${jsStr(FIELD.fail)}\n` : ""}              onPress={async () => {
${shake ? indent(rnCheck, 16) : ""}                await new Promise((r) => setTimeout(r, 700)); // 실제 앱: await api.…()
                setValue((v) => v + ${step});
${on("live-tracker", i) ? "                setStage(0);\n" : ""}${on("streaming-text", i) ? "                setAsked((n) => n + 1);\n" : ""}${closeLater}              }}
            />
` : `            <SlideToAct
              label={${jsStr(`밀어서 ${t.ctaLabel}`)}}
              doneLabel="완료"
              color={BRAND}
              spring={SPRING}
              onComplete={async () => {
${shake ? indent(rnCheck, 16) : ""}                await new Promise((r) => setTimeout(r, 400)); // 실제 앱: await api.…()
                setValue((v) => v + ${step});
${on("live-tracker", i) ? "                setStage(0);\n" : ""}${on("streaming-text", i) ? "                setAsked((n) => n + 1);\n" : ""}${closeLater}              }}
            />
`}          ${fan || (wheel && shake) ? "</ScrollView>" : "</View>"}
        </SnappingSheet>
`)}      </Modal>
    </View>`, i)}
  );
}
`
      );
    }

    if (t.kind === "feed") {
      return (
        data + open + extras(t, i) + useLoading +
        `
  return (
${wrap(`    ${header(t, i)}
${list(t, i, 72)}
    </CollapsingHeaderScrollView>`, i)}
  );
}
`
      );
    }

    if (t.kind === "action") {
      const wizard = on("step-wizard", i);
      const cheer = (party(i) ? "            celebrate();\n" : "") + (wizard && morph ? "            setTimeout(() => setRound((n) => n + 1), 1600); // 첫 질문으로\n" : "");
      const chips = `<View style={styles.chips}>
  {ITEMS.map((item, i) => (
    <Pressable
      key={item.id}
      accessibilityRole="radio"
      accessibilityState={{ selected: selected === i }}
      onPress={() => {
        Haptics.selectionAsync();
        setSelected(i);
      }}
      style={[styles.chip, selected === i && { backgroundColor: BRAND }]}
    >
      <Text style={[styles.chipText, selected === i && { color: "#fff" }]}>{item.title}</Text>
    </Pressable>
  ))}
</View>
`;
      /** 확정 버튼 (8칸 들여쓰기) */
      const button = `${morph ? `        <MorphingActionButton
          label={${jsStr(t.ctaLabel)}}
          color={BRAND}
${s.persona === "bouncy" ? "          squash\n" : ""}          spring={SPRING}
${shake ? `          failLabel=${jsStr(FIELD.fail)}\n` : ""}          onPress={async () => {
${shake ? indent(rnCheck, 12) : ""}            await new Promise((r) => setTimeout(r, 900)); // 실제 앱: await api.…(ITEMS[selected])
${cheer}          }}
        />
` : `        <SlideToAct
          key={round}
          label={${jsStr(`밀어서 ${t.ctaLabel}`)}}
          doneLabel="완료"
          color={BRAND}
          spring={SPRING}
          onComplete={async () => {
${shake ? indent(rnCheck, 12) : ""}            await new Promise((r) => setTimeout(r, 900)); // 실제 앱: await api.…(ITEMS[selected])
            setRound((n) => n + 1);
${cheer}          }}
        />
`}`;
      const plainAction = `${fan ? indent(rnFan, 8) : `        <View style={styles.chips}>
          {ITEMS.map((item, i) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: selected === i }}
              onPress={() => {
                Haptics.selectionAsync();
                setSelected(i);
              }}
              style={[styles.chip, selected === i && { backgroundColor: BRAND }]}
            >
              <Text style={[styles.chipText, selected === i && { color: "#fff" }]}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
`}${shake ? indent(inCard(rnField), 8) : ""}${wheel ? indent(inCard(rnWheel), 8) : ""}${on("haptic-slider", i) ? indent(inCard(rnAmount), 8) : ""}        <View style={{ height: 16 }} />
${button}`;
      /** 한 질문씩: 고르기 → (날짜·수량) → 확인과 확정 버튼 */
      const more = (wheel ? rnWheel : "") + (on("haptic-slider", i) ? rnAmount : "");
      const summary = [
        "ITEMS[selected].title",
        ...(wheel ? ["DAYS[when[0]] + \" \" + TIMES[when[1]]"] : []),
        ...(on("haptic-slider", i) ? ["amount + \"개\""] : []),
      ];
      const frag = (body: string) => `<>\n${indent(body, 2)}</>`;
      const rnWizard = `<StepWizard
  color={BRAND}
  spring={SPRING}
  key={round}
  steps={[
    {
      title: ${jsStr(t.sectionLabel)},
      content: (
${indent(frag(fan ? rnFan : chips), 8)}
      ),
    },
${more ? `    {
      title: ${jsStr(WIZARD.more)},
      content: (
${indent(frag(more), 8)}
      ),
    },
` : ""}    {
      title: ${jsStr(WIZARD.check)},
      content: (
${indent(frag(`<Text style={styles.summary}>{[${summary.join(", ")}].join(" · ")}</Text>\n${shake ? rnField : ""}`), 8)}
      ),
    },
  ]}
  finish={
${indent(dedent(button, 8).trimEnd(), 4)}
  }
/>
`;
      return (
        data + open +
        `  const [selected, setSelected] = useState(0);
${morph && !wizard ? "" : "  const [round, setRound] = useState(0);\n"}${on("haptic-slider", i) ? "  const [amount, setAmount] = useState(3);\n" : ""}${extras(t, i)}  return (
${wrap(`    ${header(t, i)}
      <View style={styles.card}>
${wizard ? "" : `        <Text style={styles.sectionInCard} accessibilityRole="header">
          {${jsStr(t.sectionLabel)}}
        </Text>
`}${wizard ? indent(rnWizard, 8) : plainAction}      </View>
    </CollapsingHeaderScrollView>`, i)}
  );
}
`
      );
    }

    // profile
    const toggles = on("spring-toggle", i);
    const tiles = on("expandable-tile", i);
    const ids = switchItems(t, tiles).map((j) => jsStr(`t${i}-${j}`));
    return (
      data + open +
      `${toggles ? `  const switches = [${ids.join(", ")}]; // 스위치로 보여 줄 항목
  const [on, setOn] = useState<Record<string, boolean>>({ ${ids[0]}: true });
` : ""}${on("stacked-card-modal", i) ? `  const modal = useStackedCardModal();
  const [name, setName] = useState(${jsStr(EDIT.name)});
  /** 뒤 화면이 물러나며 카드가 올라온다 */
  const edit = () =>
    modal.open((close) => (
      <NameForm
        name={name}
        onSave={(v) => {
          if (v.trim()) setName(v.trim()); // 실제 앱: 서버에도 저장한다
          close();
        }}
      />
    ));
` : ""}  return (
    ${header(t, i)}
${on("stacked-card-modal", i) ? `      <Press label={name + " " + ${jsStr(EDIT.open)}} onPress={edit} style={styles.me}>
        <View style={styles.face}>
          <View style={styles.faceHead} />
          <View style={styles.faceBody} />
        </View>
        <Text style={[styles.meName, styles.fill]}>{name}</Text>
        <Text style={styles.link}>{${jsStr(EDIT.open)}}</Text>
      </Press>
` : ""}      <View style={styles.list}>
        {ITEMS.map((item) => ${toggles ? `switches.includes(item.id) ? (
          <View key={item.id} style={[styles.profileRow, styles.switchRow]}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <SpringToggle value={!!on[item.id]} onValueChange={(v) => setOn((o) => ({ ...o, [item.id]: v }))} activeColor={BRAND} accessibilityLabel={item.title} />
          </View>
        ) : ` : ""}(
${tiles ? `          <ExpandableTile key={item.id} title={item.title} spring={SPRING}>
            <Text style={styles.tileText}>{"'" + item.title + "'에 대한 설명이 들어갈 자리예요. 실제 내용으로 바꿔 주세요."}</Text>
          </ExpandableTile>
` : `          <HeroCard key={item.id} radius={16} backgroundColor="#fff" accessibilityLabel={item.title} renderDetail={({ close }) => <Detail item={item} onClose={close} topInset={topInset} />}>
            <View style={styles.profileRow}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.arrow}>›</Text>
            </View>
          </HeroCard>
`}        ))}
      </View>
    </CollapsingHeaderScrollView>
  );
}
`
    );
  });

  const spoken = [menu && `{ name: "top", label: "맨 위로", onPress: onTop }`, `{ name: "remove", label: "삭제", onPress: onRemove }`].filter(Boolean).join(", ");
  let rowBody = `<ItemCard item={item} height={height} topInset={topInset}${menu ? " onLongPress={() => menu.current?.open()}" : ""} ${reorder ? " handle={handle}" : ""} accessibilityActions={[${spoken}${reorder ? ", ...(moves ?? [])" : ""}]} />`;
  if (menu) {
    rowBody = `<TactileContextMenu\n  ref={menu}\n  trigger="manual"\n  borderRadius={20}\n  actions={[\n    { label: "맨 위로", onPress: onTop },\n    { label: "삭제", destructive: true, onPress: onRemove },\n  ]}\n>\n  ${rowBody}\n</TactileContextMenu>`;
  }
  if (swipe) {
    rowBody = `<View style={styles.swipe}>\n  <SwipeActionRow actions={[{ label: "삭제", color: "#F04452", onPress: onRemove }]} spring={SPRING}>\n${indent(rowBody, 4)}\n  </SwipeActionRow>\n</View>`;
  }
  const itemRow =
    rowExtras && usesList
      ? `/** 목록 한 줄: ${[swipe && "밀면 삭제", menu && "길게 누르면 메뉴"].filter(Boolean).join(", ")} */
function ItemRow({ item, height, topInset, onRemove${menu ? ", onTop" : ""}${reorder ? ", handle, moves" : ""} }: { item: Item; height: number; topInset: number; onRemove: () => void${menu ? "; onTop: () => void" : ""}${reorder ? `; handle?: ReactNode; moves?: HeroCardProps["accessibilityActions"]` : ""} }) {
${menu ? "  const menu = useRef<TactileContextMenuHandle>(null);\n" : ""}  return (
${indent(rowBody, 4)}
  );
}

`
      : "";
  const sortRefresh = reorder && picked.has("rubber-band-refresh");
  const refreshScroll = picked.has("rubber-band-refresh")
    ? `type ScrollSlot = Parameters<NonNullable<ComponentProps<typeof CollapsingHeaderScrollView>["renderScroll"]>>[0];

/** 접히는 제목 + 당겨서 새로고침 */
function RefreshScroll({ scrollY, headerHeight, contentContainerStyle, children, onRefresh${sortRefresh ? ", enabled" : ""} }: ScrollSlot & { onRefresh: () => Promise<void>${sortRefresh ? "; enabled: boolean" : ""} }) {
  return (
    <RubberBandScrollView${sortRefresh ? " enabled={enabled}" : ""} onRefresh={onRefresh} color={BRAND} spring={SPRING} scrollOffset={scrollY} indicatorTop={headerHeight} contentContainerStyle={contentContainerStyle}>
      {children}
    </RubberBandScrollView>
  );
}

`
    : "";
  const helpers = refreshScroll + itemRow;
  const extraParts = [
    picked.has("value-flash") ? `/** 실시간 숫자가 한 번에 바뀌는 폭 */\nconst LIVE_STEPS = [${LIVE.steps.join(", ")}];\n\n` : "",
    picked.has("drag-pin") ? `/** 지도(한 변 520) 위 고를 수 있는 장소. 실제 앱: 지도 SDK 와 주변 장소 */\nconst PIN_SPOTS = [\n${PIN.spots.map((p) => `  { x: ${p.x}, y: ${p.y}, label: ${jsStr(p.label)} },\n`).join("")}];\n\n` : "",
    picked.has("live-tracker") ? `/** 진행 단계. 실제 앱: 서버가 알려 주는 단계 이름과 남은 시간 */\nconst TRACK_STEPS = [${TRACK.steps.map(jsStr).join(", ")}];\nconst TRACK_ETA = [${TRACK.eta.map(jsStr).join(", ")}];\n\n` : "",
    picked.has("flip-card")
      ? `/** 뒤집는 카드의 앞면. 실제 앱에서는 카드 뒷무늬 그림으로 바꿔도 된다. */
function FlipFront({ title }: { title: string }) {
  return (
    <View style={[styles.flipFront, gradient(BRAND, ${jsStr(photoColors(s.brandColor, 0)[1])})]}>
      <Text style={styles.flipStar}>✦</Text>
      <Text style={styles.flipTitle}>{title}</Text>
      <Text style={styles.flipHint}>{${jsStr(FLIP.hint)}}</Text>
    </View>
  );
}

/** 뒤집는 카드의 뒷면 */
function FlipBack({ label, title }: { label: string; title: string }) {
  return (
    <View style={styles.flipBack}>
      <Text style={styles.flipLabel}>{label}</Text>
      <Text style={styles.flipValue} numberOfLines={2}>
        {title}
      </Text>
    </View>
  );
}

`
      : "",
    scenery ? RN_SCENERY : "",
    search ? RN_SEARCH : "",
    story ? rnStory(s.tabs) : "",
    edits ? RN_NAME_FORM : "",
    lock ? RN_LOCK : "",
    rich ? rnItemDetail(zoom, detailTabs, s.brandColor) : "",
  ].join("");
  const plainDetail = !rich || (kinds.has("profile") && !picked.has("expandable-tile"));
  const extraStyles = [
    look === "card"
      ? ""
      : `  heroCard: { backgroundColor: ${jsStr(hero.bg[1])}, overflow: "hidden"${look === "photo" ? ", paddingTop: 96" : ""} },\n  heroButtonText: { color: ${jsStr(hero.buttonInk)} },\n  heroChart: { backgroundColor: "#fff", borderRadius: 16, padding: 8 },\n  heroMetric: { color: "#fff"${look === "bold" ? ", fontSize: 40" : ""} },\n  heroMuted: { color: "rgba(255,255,255,0.82)" },\n${look === "photo" ? `  thumb: { borderRadius: 12 },\n` : ""}  onColor: { color: "#fff", fontSize: 16, fontWeight: "700" },\n`,
    edits || story || deck ? `  link: { color: BRAND, fontSize: 15, fontWeight: "700" },\n` : "",
    search ? `  top: { marginBottom: 16, marginHorizontal: 16 },\n  searchBar: { alignItems: "center", flexDirection: "row", gap: 10, height: 52, paddingHorizontal: 16 },\n  searchHint: { color: "rgba(0,0,0,0.5)", fontSize: 15 },\n  searchHead: { alignItems: "center", flexDirection: "row", paddingBottom: 12, paddingRight: 16 },\n  searchInput: { backgroundColor: "#fff", borderRadius: 16, color: "#191F28", flex: 1, fontSize: 16, height: 48, paddingHorizontal: 16 },\n  searchEmpty: { color: "#6B7684", fontSize: 15, marginTop: 80, textAlign: "center" },\n  searchList: { gap: 8, paddingBottom: 16, paddingHorizontal: 16 },\n` : "",
    story ? `  storyCard: { alignItems: "center", backgroundColor: "#fff", borderRadius: 16, flexDirection: "row", height: 56, justifyContent: "space-between", marginBottom: 24, marginHorizontal: 16, paddingHorizontal: 16 },\n  storyPage: { backgroundColor: BACKGROUND, flex: 1 },\n  storyTile: { alignItems: "center", backgroundColor: BRAND + "1A", flex: 1, justifyContent: "center" },\n  storyDone: { alignItems: "center", backgroundColor: BRAND, borderRadius: 16, height: 56, justifyContent: "center", margin: 20 },\n` : "",
    deck ? `  deck: { height: 240, marginHorizontal: 16 },\n  deckCard: { borderRadius: 24 },\n  deckEnd: { alignItems: "center", backgroundColor: "#fff", borderRadius: 24, flex: 1, gap: 12, justifyContent: "center" },\n  deckButtons: { flexDirection: "row", gap: 24, justifyContent: "center", marginBottom: 24, marginTop: 44 },\n  round: { alignItems: "center", backgroundColor: "#fff", borderRadius: 28, height: 56, justifyContent: "center", width: 56 },\n  roundText: { fontSize: 24, fontWeight: "800" },\n` : "",
    scenery ? `  sun: { backgroundColor: "#fff", borderRadius: 28, height: 56, opacity: 0.6, position: "absolute", right: "16%", top: "22%", width: 56 },\n  hillBack: { backgroundColor: "#000", borderRadius: "50%", height: "90%", left: "-15%", opacity: 0.1, position: "absolute", top: "58%", width: "85%" },\n  hillFront: { backgroundColor: "#000", borderRadius: "50%", height: "90%", left: "25%", opacity: 0.15, position: "absolute", top: "68%", width: "95%" },\n  clip: { overflow: "hidden" },\n` : "",
    edits ? `  me: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", gap: 12, marginBottom: 8, marginHorizontal: 16, padding: 16 },\n  meName: { color: "#191F28", fontSize: 17, fontWeight: "700" },\n  face: { alignItems: "center", backgroundColor: BRAND + "1F", borderRadius: 24, height: 48, justifyContent: "center", width: 48 },\n  faceHead: { backgroundColor: BRAND, borderRadius: 4, height: 8, marginBottom: 1, width: 8 },\n  faceBody: { backgroundColor: BRAND, borderTopLeftRadius: 8, borderTopRightRadius: 8, height: 8, width: 16 },\n  form: { gap: 16, padding: 20, paddingTop: 4 },\n  formInput: { backgroundColor: BACKGROUND, borderRadius: 16, color: "#191F28", fontSize: 16, height: 56, paddingHorizontal: 16 },\n` : "",
    lock ? `  lock: { ...StyleSheet.absoluteFillObject, backgroundColor: "#fff", justifyContent: "center", paddingHorizontal: 24 },\n` : "",
    zoom ? `  zoom: { borderRadius: 24, height: 220, marginBottom: 16, marginHorizontal: 16, overflow: "hidden" },\n  zoomPhoto: { height: 220 },\n` : "",
    detailTabs ? `  part: { gap: 8, paddingBottom: 8, paddingHorizontal: 16, paddingTop: 24 },\n  partTitle: { color: "#191F28", fontSize: 19, fontWeight: "800", marginBottom: 4 },\n  partLine: { backgroundColor: BACKGROUND, borderRadius: 16, gap: 4, padding: 16 },\n  partEnd: { height: 240 },\n` : "",
    picked.has("scrubbing-chart") ? `  chart: { height: 190, marginTop: 10 },\n` : "",
    picked.has("magnetic-fab") ? `  fabText: { color: "#fff", fontSize: 28, lineHeight: 32 },\n` : "",
    picked.has("parallax-card") && !picked.has("snap-carousel") && !picked.has("double-tap-like") && !deck ? `  photoText: { color: "#fff", fontSize: 18, fontWeight: "700" },\n` : "",
    picked.has("snap-carousel") || picked.has("double-tap-like") || deck
      ? `  photo: { flex: 1, justifyContent: "flex-end", padding: 20${picked.has("double-tap-like") ? ", paddingRight: 72" : ""} },\n  photoText: { color: "#fff", fontSize: 18, fontWeight: "700" },\n`
      : "",
    picked.has("snap-carousel") ? `  photos: { marginBottom: 16, marginTop: 8 },\n` : "",
    picked.has("double-tap-like") && !picked.has("snap-carousel") ? `  likeCard: { borderRadius: 24, height: 220, marginBottom: 24, marginHorizontal: 16, marginTop: 16, overflow: "hidden" },\n` : "",
    picked.has("filter-chips") ? `  filters: { paddingBottom: 8 },\n` : "",
    picked.has("fan-card-stack")
      ? `  fan: { alignItems: "center", marginTop: 6 },\n  fanAvatar: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 20, height: 40, justifyContent: "center", width: 40 },\n  fanAvatarText: { color: "#fff", fontWeight: "700" },\n  fanCard: { borderRadius: 24, flex: 1, justifyContent: "space-between", padding: 16 },\n  fanPicked: { color: "#191F28", fontSize: 15, fontWeight: "700" },\n  fanTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },\n`
      : "",
    picked.has("parallax-card") ? `  depth: { marginBottom: 24, marginTop: 0 },\n` : "",
    picked.has("wheel-picker") || picked.has("haptic-slider") ? `  valueRow: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },\n  valueText: { color: "#191F28", fontSize: 17, fontWeight: "700" },\n` : "",
    gooey ? `  gooeyBar: { flex: 1, height: 59, justifyContent: "center", paddingHorizontal: 16 },\n` : "",
    intro ? `  introArt: { alignItems: "center", borderRadius: 56, height: 180, justifyContent: "center", width: 180 },\n  introIcon: { color: "#fff", fontSize: 84, fontWeight: "800" },\n` : "",
    picked.has("expandable-tile") ? `  tileText: { color: "#6B7684", fontSize: 15, lineHeight: 23 },\n` : "",
    reorder ? `  sortRow: { paddingRight: 6 },\n` : "",
    swipe ? `  swipe: { borderRadius: 20, overflow: "hidden" },\n` : "",
    picked.has("spring-toggle") ? `  switchRow: { backgroundColor: "#fff", borderRadius: 16 },\n` : "",
    picked.has("progress-ring") ? `  ringRow: { alignItems: "center", flexDirection: "row", gap: 12 },\n  grow: { flex: 1, gap: 6 },\n  ringPct: { color: "#191F28", fontSize: 15, fontWeight: "700" },\n` : "",
    picked.has("live-tracker") ? `  trackCard: { gap: 10 },\n` : "",
    ["streaming-text", "breathing-circle", "value-flash", "drag-pin", "scan-frame", "hold-compare", "page-turn"].some((m) => picked.has(m as ShellMotion)) ? `  homeCard: { gap: 10 },\n` : "",
    picked.has("streaming-text") ? `  answer: { color: "#191F28", fontSize: 15, lineHeight: 23 },\n` : "",
    picked.has("breathing-circle") ? `  center: { alignItems: "center", gap: 8 },\n` : "",
    picked.has("value-flash") ? `  liveRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },\n  liveName: { color: "#191F28", flex: 1, fontSize: 16 },\n  liveValue: { fontSize: 16, fontWeight: "700" },\n` : "",
    picked.has("floating-hearts") ? `  heartsCard: { alignItems: "flex-end", flexDirection: "row", paddingRight: 12, paddingVertical: 12 },\n  cheers: { color: "#191F28", fontSize: 22, fontWeight: "800" },\n` : "",
    picked.has("mini-player") ? `  playerWrap: { marginBottom: 24, marginHorizontal: 16 },\n` : "",
    picked.has("hold-compare") ? `  layer: { ...StyleSheet.absoluteFillObject },\n` : "",
    picked.has("floating-hearts") && !picked.has("progress-ring") ? `  grow: { flex: 1, gap: 6 },\n` : "",
    picked.has("flip-card")
      ? `  flip: { height: 150, marginBottom: 24, marginHorizontal: 16 },\n  flipFront: { alignItems: "center", borderRadius: 24, flex: 1, gap: 4, justifyContent: "center" },\n  flipStar: { color: "#fff", fontSize: 28 },\n  flipTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },\n  flipHint: { color: "rgba(255,255,255,0.75)", fontSize: 13 },\n  flipBack: { backgroundColor: "#fff", borderRadius: 24, flex: 1, gap: 6, justifyContent: "center", padding: 20 },\n  flipLabel: { color: "#6B7684", fontSize: 13 },\n  flipValue: { color: "#191F28", fontSize: 22, fontWeight: "800", lineHeight: 29 },\n`
      : "",
    picked.has("step-wizard") ? `  summary: { backgroundColor: "rgba(0,0,0,0.04)", borderRadius: 16, color: "#191F28", fontSize: 15, fontWeight: "600", overflow: "hidden", padding: 16 },\n` : "",
  ].join("");

  // 끈적한 선택 탭을 고르면 아이콘 탭바 대신 탭 이름이 든 세그먼트가 탭바가 된다.
  // 안내 말풍선은 segmentRefs 로 칸마다 짚는다.
  /** 분야 화면이 어두우면 그 탭에서 탭바도 어둡다. 음악은 재생 막대가 어디서나 보여 늘 어둡다 */
  const darkBar = !fr?.dark ? "" : fr.kind === "music" ? "true" : "tab === 0";
  const tabColor = !darkBar
    ? `i === tab ? BRAND : "rgba(0,0,0,0.35)"`
    : darkBar === "true"
      ? `i === tab ? "#fff" : "rgba(255,255,255,0.4)"`
      : `dark ? (i === tab ? "#fff" : "rgba(255,255,255,0.4)") : i === tab ? BRAND : "rgba(0,0,0,0.35)"`;
  const tabBar = gooey
    ? `        <View style={styles.gooeyBar}>
          <GooeySegmentedControl labels={TABS.map((t) => t.label)} selected={tab} onChange={setTab} color={BRAND} spring={SPRING}${guide ? " segmentRefs={nav}" : ""} />
        </View>
`
    : `        {TABS.map((t, i) => (
          <Pressable
            key={t.label}
${guide ? "            ref={nav[i]}\n" : ""}            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: i === tab }}
            onPress={() => {
              if (i !== tab) Haptics.selectionAsync();
              setTab(i);
            }}
            style={styles.tabItem}
          >
            <LineIcon name={t.icon} color={${tabColor}} />
            <Text style={[styles.tabText, { color: ${tabColor} }]} maxFontSizeMultiplier={1.3} numberOfLines={1}>
              {t.label}
            </Text>
          </Pressable>
        ))}
`;
  let rnShell = `      {/* 화면을 언마운트하지 않아 탭을 오가도 스크롤 위치·입력이 유지된다(Flutter IndexedStack 과 같음) */}
      {TABS.map(({ Screen, label }, i) => (
        <View key={label} style={[StyleSheet.absoluteFill, { bottom: 60 + bottomInset }, i !== tab && styles.hidden]} pointerEvents={i === tab ? "auto" : "none"} accessibilityElementsHidden={i !== tab} importantForAccessibility={i === tab ? "auto" : "no-hide-descendants"}>
          <Screen topInset={topInset} />
        </View>
      ))}
      <View style={[styles.tabBar, ${darkBar === "true" ? "styles.tabBarDark, " : darkBar ? "dark && styles.tabBarDark, " : ""}{ paddingBottom: bottomInset }]} accessibilityRole="tablist">
${tabBar}      </View>
`;
  if (edits) rnShell = `      <StackedCardScope topGap={topInset + 10} spring={SPRING}>\n${indent(rnShell, 2)}      </StackedCardScope>\n`;
  if (guide) {
    const steps = s.tabs.map((t, i) => `          { target: nav[${i}], title: ${jsStr(t.label)}, text: ${jsStr(tabLine(t))} },`).join("\n");
    rnShell = `      <CoachMarkHost
        visible={guide${intro ? " && !intro" : ""}${lock ? " && !locked" : ""}}
        onDone={() => setGuide(false)}
        color={BRAND}
        spring={SPRING}
        steps={[
${steps}
        ]}
      >
${indent(rnShell, 2)}      </CoachMarkHost>
`;
  }
  if (lock) {
    rnShell = `      <View style={styles.fill} accessibilityElementsHidden={locked} importantForAccessibility={locked ? "no-hide-descendants" : "auto"}>
${indent(rnShell, 2)}      </View>
      {locked && <LockScreen onUnlock={() => setLocked(false)} />}
`;
  }
  if (intro) {
    const pages = introPages(s)
      .map((p, i) => `            { art: <IntroArt colors={[${photoColors(s.brandColor, i).map((c) => jsStr(c)).join(", ")}]} ${p.icon ? `icon=${jsStr(p.icon)}` : `letter={${jsStr(initial(p.title))}}`} />, title: ${jsStr(p.title)}, text: ${jsStr(p.text)} },`)
      .join("\n");
    rnShell = `      <View style={styles.fill} accessibilityElementsHidden={intro} importantForAccessibility={intro ? "no-hide-descendants" : "auto"}>
${indent(rnShell, 2)}      </View>
      {intro && (
        <OnboardingIntro
          pages={[
${pages}
          ]}
          onDone={() => setIntro(false)}
          color={BRAND}
${s.persona === "bouncy" ? "          squash\n" : ""}          spring={SPRING}
          topInset={topInset}
          bottomInset={bottomInset}
        />
      )}
`;
  }
  const firstRun =
    (guide || intro
      ? `  // 실제 앱: 봤는지를 기기에 저장해 두고, 처음 켰을 때만 true 로 시작한다.\n${intro ? "  const [intro, setIntro] = useState(true);\n" : ""}${guide ? "  const [guide, setGuide] = useState(true);\n  const nav = useRef(TABS.map(() => createRef<View>())).current;\n" : ""}`
      : "") + (lock ? "  const [locked, setLocked] = useState(true); // 실제 앱: 다시 켜거나 오래 자리를 비웠을 때 true 로 되돌린다.\n" : "");
  const introArt = intro
    ? `/** 소개 화면 그림이 들어갈 자리. 실제 앱에서는 <Image /> 로 바꾼다. */
function IntroArt({ icon, letter, colors }: { icon?: string; letter?: string; colors: [string, string] }) {
  return (
    <View style={[styles.introArt, gradient(colors[0], colors[1])]}>
      {icon ? <LineIcon name={icon} size={84} color="#fff" /> : <Text style={styles.introIcon}>{letter}</Text>}
    </View>
  );
}

`
    : "";
  const whenLists = picked.has("wheel-picker") ? `const DAYS = [${WHEN.days.map(jsStr).join(", ")}];\nconst TIMES = [${WHEN.times.map(jsStr).join(", ")}];\n` : "";

  // 분야 화면: 첫 탭을 그 분야 화면으로 바꾸고, 화면 코드는 파일 끝에 붙인다.
  const fan = picked.has("fan-card-stack")
    ? `/** 부채꼴 카드의 색. 실제 앱에서는 사진·금액 같은 진짜 내용으로 바꾼다. */\nconst FAN_COLORS: [string, string][] = [${Array.from({ length: FAN_COUNT }, (_, j) => `[${photoColors(s.brandColor, j).map((c) => jsStr(c)).join(", ")}]`).join(", ")}];\n\n`
    : "";
  if (frameCode) tabs[0] = `function Tab0({ topInset }: { topInset: number }) {\n  return <Frame topInset={topInset} />;\n}\n`;

  const out = `// GENERATED by Tactile App Director — ${s.appName.replace(/[\r\n]/g, " ")}
// persona: ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · brand ${s.brandColor}
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
//
// 사용법: npx tactile-ui scaffold --spec app-spec.json   (필요한 템플릿이 함께 복사된다)
//        npx expo install ${RN_SHELL_DEPENDENCIES.join(" ")}
//        export default function App() { return <TactileAppShell topInset={insets.top} bottomInset={insets.bottom} />; }
${(frameCode ? mergeJsImports([...imports, ...frameCode.imports]) : imports).join("\n")}

const BRAND = ${jsStr(s.brandColor)};${look === "photo" ? `\n/** 목록 줄 앞의 작은 사진 색. 실제 앱에서는 <Image> 로 바꾼다. */\nconst THUMBS: [string, string][] = [${thumbColors(s.brandColor).map((c) => `[${c.map((x) => jsStr(x)).join(", ")}]`).join(", ")}];` : ""}
const BACKGROUND = "#F2F4F6";
const SPRING = { stiffness: ${ph.stiffness}, damping: ${ph.damping}, mass: 1 };
const APP_NAME = ${jsStr(s.appName)};
${whenLists}
type Item = { id: string; title: string; initial: string };

const TABS: { label: string; icon: string; Screen: (p: { topInset: number }) => ReactNode }[] = [
${s.tabs.map((t, i) => `  { label: ${jsStr(t.label)}, icon: ${jsStr(t.icon)}, Screen: Tab${i} },`).join("\n")}
];

/** 탭바 + ${s.tabs.length}개 화면. 노치·홈 인디케이터 여백은 useSafeAreaInsets() 값을 넘기면 정확하다. */
export function TactileAppShell({
  topInset = Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) : 47,
  bottomInset = Platform.OS === "ios" ? 34 : 0,
}: {
  topInset?: number;
  bottomInset?: number;
}) {
  const [tab, setTab] = useState(0);
${darkBar === "tab === 0" ? "  const dark = tab === 0; // 첫 화면이 어두워 탭바도 어둡게\n" : ""}${firstRun}  return (
    <GestureHandlerRootView style={styles.app} accessibilityLabel={APP_NAME}>
${rnShell}    </GestureHandlerRootView>
  );
}

${tabs.join("\n")}
${lineIcons.length ? rnLineIcons(lineIcons) : ""}${flows ? RN_GRADIENT : ""}${fan}${helpers}${introArt}${extraParts}function ItemCard({ item, height, topInset${reorder ? ", handle" : ""}${cardActions ? ", ...card" : ""} }: { item: Item; height: number; topInset: number${reorder ? "; handle?: ReactNode" : ""}${cardActions ? ` } & Pick<HeroCardProps, "onLongPress" | "accessibilityActions">` : " }"}) {
  return (
    <HeroCard${cardActions ? " {...card}" : ""} radius={20} backgroundColor="#fff" accessibilityLabel={item.title}${rich ? " swipeToClose={false}" : ""} renderDetail={({ close }) => <${rich ? "ItemDetail" : "Detail"} item={item} onClose={close} topInset={topInset} />}>
      <View style={[styles.row, ${reorder ? "!!handle && styles.sortRow, " : ""}{ height }]}>
        <View style={${look === "photo" ? "[styles.avatar, styles.thumb, gradient(...THUMBS[item.id.charCodeAt(item.id.length - 1) % THUMBS.length])]" : look === "bold" ? "[styles.avatar, { backgroundColor: BRAND }]" : "styles.avatar"}}>
          <Text style={${look === "card" ? "styles.avatarText" : "[styles.avatarText, styles.onColor]"}}>{item.initial}</Text>
        </View>
        <Text style={[styles.itemTitle, styles.fill]} numberOfLines={1}>
          {item.title}
        </Text>
        ${reorder ? "{handle ?? <View style={styles.chevron} />}" : "<View style={styles.chevron} />"}
      </View>
    </HeroCard>
  );
}

${plainDetail ? RN_DETAIL : ""}${plainDetail || !detailTabs ? RN_FACT : ""}${picked.has("wheel-picker") || picked.has("haptic-slider") ? RN_VALUE_ROW : ""}/** 눌림 스케일 + lightImpact 가 있는 버튼 */
function Press({ children, onPress, label, style }: { children: ReactNode; onPress: () => void; label: string; style: object }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      onPress={onPress}
      style={({ pressed }) => [style, { transform: pressed ? ${s.persona === "bouncy" ? "[{ scaleY: 0.97 }, { scaleX: 1 / 0.97 }]" : "[{ scale: 0.97 }]"} : [{ scale: 1 }] }]}
    >
      {children}
    </Pressable>
  );
}

${shimmer ? RN_SHIMMER_ROWS : RN_BREATHING}const styles = StyleSheet.create({
${extraStyles}  app: { backgroundColor: BACKGROUND, flex: 1 },
  avatar: { alignItems: "center", backgroundColor: BRAND + "1F", borderRadius: 20, height: 40, justifyContent: "center", width: 40 },
  arrow: { color: "rgba(0,0,0,0.25)", fontSize: 15 },
  avatarLg: { borderRadius: 32, height: 64, width: 64 },
  avatarText: { color: "#191F28", fontSize: 18 },
  back: { alignItems: "center", height: 44, justifyContent: "center", marginLeft: 8, width: 44 },
  backIcon: { borderBottomWidth: 2.2, borderColor: "#191F28", borderLeftWidth: 2.2, height: 11, marginLeft: 5, transform: [{ rotate: "45deg" }], width: 11 },
  button: { alignItems: "center", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 10 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  card: { backgroundColor: "#fff", borderRadius: 24, gap: 6, marginBottom: 24, marginHorizontal: 16, padding: 20 },
  chevron: { borderColor: "rgba(0,0,0,0.25)", borderRightWidth: 2, borderTopWidth: 2, height: 9, marginRight: 8, transform: [{ rotate: "45deg" }], width: 9 },
  chip: { backgroundColor: "rgba(0,0,0,0.05)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: "#191F28", fontSize: 14, fontWeight: "600", lineHeight: 21 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  content: { paddingBottom: 32 },
  detail: { backgroundColor: "#fff" },
  fill: { flex: 1 },
  hero: { alignItems: "center", backgroundColor: BRAND + "14", borderRadius: 28, gap: 12, marginBottom: 24, marginHorizontal: 16, marginTop: 8, padding: 28 },
  heroTitle: { color: "#191F28", fontSize: 17, fontWeight: "600", lineHeight: 26, textAlign: "center" },
  hidden: { opacity: 0 },
  itemTitle: { color: "#191F28", fontSize: 15, fontWeight: "600" },
  kv: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 16, paddingHorizontal: 24 },
  kvLabel: { color: "rgba(0,0,0,0.5)", fontSize: 15, lineHeight: 23 },
  kvValue: { color: "#191F28", fontSize: 15, fontWeight: "500", lineHeight: 23 },
  list: { gap: 8, paddingHorizontal: 16 },
  metric: { color: "#191F28", fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 14, lineHeight: 21 },
  profileRow: { alignItems: "center", flexDirection: "row", height: 56, justifyContent: "space-between", paddingHorizontal: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 16 },
  section: { color: "#191F28", fontSize: 17, fontWeight: "700", lineHeight: 26, paddingBottom: 8, paddingHorizontal: 20 },
  sectionInCard: { color: "#191F28", fontSize: 17, fontWeight: "700", lineHeight: 26 },
  sheet: { paddingBottom: 24, paddingHorizontal: 20, paddingTop: 4 },
  sheetTitle: { color: "#191F28", fontSize: 22, fontWeight: "800", lineHeight: 33, marginBottom: 4 },
  skeletonRow: { backgroundColor: "#fff", borderRadius: 20 },
  tabBar: { backgroundColor: "#fff", borderTopColor: "rgba(0,0,0,0.05)", borderTopWidth: 1, bottom: 0, flexDirection: "row", left: 0, position: "absolute", right: 0 },
${darkBar ? '  tabBarDark: { backgroundColor: "#0D0D0D", borderTopColor: "rgba(255,255,255,0.1)" },\n' : ""}  tabItem: { alignItems: "center", flex: 1, gap: 4, height: 59, justifyContent: "center" },
  tabText: { fontSize: 11, fontWeight: "500", lineHeight: 16 },
});
${frameCode ? frameCode.code : ""}`;
  return fr ? pruneUnused(out, "ts") : out;
}

/* ───────────── RN 조각: 고른 기법이 쓰는 컴포넌트 ───────────── */

const RN_DETAIL = `function Detail({ item, onClose, topInset }: { item: Item; onClose: () => void; topInset: number }) {
  return (
    <View style={[styles.fill, styles.detail, { paddingTop: topInset + 4 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onClose} hitSlop={12} style={styles.back}>
        <View style={styles.backIcon} />
      </Pressable>
      <View style={styles.hero}>
        <View style={[styles.avatar, styles.avatarLg]}>
          <Text style={[styles.avatarText, { fontSize: 29 }]}>{item.initial}</Text>
        </View>
        <Text style={styles.heroTitle}>{item.title}</Text>
      </View>
      <Fact label="상태" value="진행 중" />
      <Fact label="메모" value="없음" />
    </View>
  );
}

`;

const RN_FACT = `/** 상세 화면의 한 줄. 실제 앱에서는 진짜 값을 넣는다. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kv}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value}</Text>
    </View>
  );
}

`;

/** 고르는 값의 이름(왼쪽)과 지금 값(오른쪽) */
const RN_VALUE_ROW = `/** 고르는 값의 이름(왼쪽)과 지금 값(오른쪽) */
function ValueRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.valueRow}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.valueText}>{value}</Text>
    </View>
  );
}

`;

const RN_GRADIENT = `/** 두 색이 흐르는 바탕. 새 구조(New Architecture)를 끈 앱에서는 뒤 색 하나로 보인다. */
const gradient = (from: string, to: string, angle = 135) =>
  ({ backgroundColor: to, [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: \`linear-gradient(\${angle}deg, \${from}, \${to})\` }) as ViewStyle;

`;

/** 선 아이콘. SVG 패키지 없이 쓰려고 그림을 코드에 담고 색만 입힌다 */
const rnLineIcons = (names: IconName[]) => `/** 선 아이콘 그림(투명 PNG). 색은 LineIcon 이 입힌다 */
const ICONS: Record<string, string> = {
${names.map((n) => `  ${n}: "data:image/png;base64,${ICON_PNGS[n]}",`).join("\n")}
};

function LineIcon({ name, color, size = 24 }: { name: string; color: string; size?: number }) {
  return <Image source={{ uri: ICONS[name] }} tintColor={color} style={{ height: size, width: size }} accessible={false} />;
}

`;

const RN_BREATHING = `function RowSkeleton({ height }: { height: number }) {
  return (
    <Breathing label="불러오는 중">
      <View style={styles.list}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.row, styles.skeletonRow, { height }]}>
            <Block circle height={40} />
            <Block width={140} height={14} />
          </View>
        ))}
      </View>
    </Breathing>
  );
}

/** 자리표시 로딩: 회색 블록이 천천히 숨 쉰다(1.2초 주기). 빈 화면·스피너 단독 대신. */
function Breathing({ children, label }: { children: ReactNode; label: string }) {
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let alive = true;
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || !alive) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: true }),
          Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      alive = false;
      loop?.stop();
    };
  }, [o]);
  return (
    <Animated.View style={{ opacity: o }} accessible accessibilityLabel={label} accessibilityRole="progressbar">
      {children}
    </Animated.View>
  );
}

function Block({ width = "100%", height = 16, circle = false }: { width?: DimensionValue; height?: number; circle?: boolean }) {
  return <View style={{ width: circle ? height : width, height, borderRadius: circle ? height / 2 : 8, backgroundColor: "#E5E8EB" }} />;
}

`;

const RN_SHIMMER_ROWS = `function RowSkeleton({ height }: { height: number }) {
  return (
    <Shimmer style={styles.list}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={[styles.row, styles.skeletonRow, { height }]}>
          <SkeletonBox circle height={40} />
          <SkeletonBox width={140} height={14} />
        </View>
      ))}
    </Shimmer>
  );
}

`;

/** 사진 자리에 그리는 풍경. 밋밋한 색만 깔면 시차나 확대가 눈에 보이지 않는다. */
const RN_SCENERY = `/** 사진이 들어갈 자리에 그리는 풍경. 실제 앱에서는 <Image source={{ uri }} style={{ flex: 1 }} /> 로 바꾼다. */
function Scenery({ colors }: { colors: [string, string] }) {
  return (
    <View style={[styles.fill, styles.clip, gradient(colors[0], colors[1], 160)]}>
      <View style={styles.sun} />
      <View style={styles.hillBack} />
      <View style={styles.hillFront} />
    </View>
  );
}

`;

const RN_SEARCH = `/** 검색창이 커져서 된 화면. 적는 대로 목록을 거른다. */
function SearchPage({ items, onBack, topInset }: { items: Item[]; onBack: () => void; topInset: number }) {
  const [text, setText] = useState("");
  const word = text.trim().toLowerCase();
  const found = items.filter((item) => item.title.toLowerCase().includes(word));
  return (
    <View style={styles.fill}>
      <View style={[styles.searchHead, { paddingTop: topInset }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onBack} hitSlop={12} style={styles.back}>
          <View style={styles.backIcon} />
        </Pressable>
        <TextInput autoFocus value={text} onChangeText={setText} placeholder={${jsStr(SEARCH.hint)}} placeholderTextColor="rgba(0,0,0,0.45)" accessibilityLabel="검색어" returnKeyType="search" style={styles.searchInput} />
      </View>
      <ScrollView contentContainerStyle={styles.searchList} keyboardShouldPersistTaps="handled">
        {found.map((item) => (
          <ItemCard key={item.id} item={item} height={56} topInset={topInset} />
        ))}
        {found.length ? null : <Text style={styles.searchEmpty}>{${jsStr(SEARCH.empty)}}</Text>}
      </ScrollView>
    </View>
  );
}

`;

const rnStory = (tabs: TabSpec[]) => `const STORY = [
${tabs.map((t) => `  { title: ${jsStr(t.label)}, body: ${jsStr(tabLine(t))}, icon: ${jsStr(t.icon)} },`).join("\n")}
];

/** 스크롤하며 보는 앱 소개. 줄을 누르면 화면으로 열린다. */
function StoryCard({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Press label=${jsStr(STORY.open)} onPress={() => setOpen(true)} style={styles.storyCard}>
        <Text style={styles.link}>{${jsStr(STORY.open)}}</Text>
        <Text style={styles.link}>›</Text>
      </Press>
      <Modal visible={open} animationType="slide" statusBarTranslucent onRequestClose={close}>
        <View style={[styles.storyPage, { paddingTop: topInset }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={close} hitSlop={12} style={styles.back}>
            <View style={styles.backIcon} />
          </Pressable>
          <ScrollytellingBento
            color={BRAND}
            backgroundColor={BACKGROUND}
            steps={STORY.map((x) => ({
              title: x.title,
              body: x.body,
              tile: (
                <View style={styles.storyTile}>
                  <LineIcon name={x.icon} size={44} color={BRAND} />
                </View>
              ),
            }))}
            footer={
              <Press label=${jsStr(STORY.done)} onPress={close} style={styles.storyDone}>
                <Text style={styles.buttonText}>{${jsStr(STORY.done)}}</Text>
              </Press>
            }
          />
        </View>
      </Modal>
    </>
  );
}

`;

const RN_NAME_FORM = `/** 카드형 창 안의 이름 고치기 */
function NameForm({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [text, setText] = useState(name);
  return (
    <View style={styles.form}>
      <Text style={styles.sheetTitle} accessibilityRole="header">
        {${jsStr(EDIT.title)}}
      </Text>
      <TextInput value={text} onChangeText={setText} accessibilityLabel=${jsStr(FIELD.label)} placeholder=${jsStr(FIELD.label)} placeholderTextColor="#8B95A1" style={styles.formInput} />
      <Press label=${jsStr(EDIT.save)} onPress={() => onSave(text)} style={[styles.button, { backgroundColor: BRAND, borderRadius: 16, height: 56, marginTop: 0 }]}>
        <Text style={styles.buttonText}>{${jsStr(EDIT.save)}}</Text>
      </Press>
    </View>
  );
}

`;

const RN_LOCK = `/**
 * 비밀번호를 맞춰야 앱이 열린다.
 * 실제 앱: 비밀번호를 코드에 적지 않는다. 서버에 물어보거나 기기의 안전한 저장소에 둔 값과 비교한다.
 */
function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const pin = useRef<PinInputHandle>(null);
  return (
    <View style={styles.lock} accessibilityViewIsModal>
      <PinInput ref={pin} length={${LOCK.pin.length}} title=${jsStr(LOCK.title)} color={BRAND} onComplete={(code) => (code === ${jsStr(LOCK.pin)} ? onUnlock() : pin.current?.shake())} />
    </View>
  );
}

`;

const rnItemDetail = (zoom: boolean, tabs: boolean, brand: string) => {
  const head = `<View style={styles.hero}>
  <View style={[styles.avatar, styles.avatarLg]}>
    <Text style={[styles.avatarText, { fontSize: 29 }]}>{item.initial}</Text>
  </View>
  <Text style={styles.heroTitle}>{item.title}</Text>
</View>
${zoom ? `{/* 두 손가락으로 벌리거나 두 번 누르면 커진다 */}
<View style={styles.zoom}>
  <PinchZoom accessibilityLabel={item.title + " 사진"} spring={SPRING}>
    <View style={styles.zoomPhoto}>
      <Scenery colors={[${photoColors(brand, 1).map((c) => jsStr(c)).join(", ")}]} />
    </View>
  </PinchZoom>
</View>
` : ""}`;
  const body = tabs
    ? `<StickyTabSync
  color={BRAND}
  spring={SPRING}
  header={
    <>
${indent(head, 6)}    </>
  }
  sections={PARTS.map((p, i) => ({
    key: p.label,
    title: p.label,
    content: (
      <View style={styles.part}>
        <Text style={styles.partTitle} accessibilityRole="header">
          {p.label}
        </Text>
        {p.lines.map((line) => (
          <View key={line} style={styles.partLine}>
            <Text style={styles.itemTitle}>{line}</Text>
            <Text style={styles.muted}>{${jsStr(DETAIL.line)}}</Text>
          </View>
        ))}
        {/* 마지막 탭도 위까지 올라올 수 있게 남기는 자리 */}
        {i === PARTS.length - 1 && <View style={styles.partEnd} />}
      </View>
    ),
  }))}
/>
`
    : `${head}<Fact label="상태" value="진행 중" />
<Fact label="메모" value="없음" />
`;
  return `${tabs ? `/** 상세 화면의 탭. 실제 앱에서는 줄마다 진짜 내용을 넣는다. */
const PARTS = [
${DETAIL.sections.map((x) => `  { label: ${jsStr(x.label)}, lines: [${x.lines.map(jsStr).join(", ")}] },`).join("\n")}
];

` : ""}/** 목록에서 연 상세 화면 */
function ItemDetail({ item, onClose, topInset }: { item: Item; onClose: () => void; topInset: number }) {
  return (
    <View style={[styles.fill, styles.detail, { paddingTop: topInset + 4 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onClose} hitSlop={12} style={styles.back}>
        <View style={styles.backIcon} />
      </Pressable>
${indent(body, 6)}    </View>
  );
}

`;
};
