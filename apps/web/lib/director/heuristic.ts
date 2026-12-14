// API 키 없이 동작하는 로컬 규칙 진단. 키워드 점수로 페르소나를 고르고 도메인별 기본 탭을 만든다.
import { normalizeSpec, PERSONA_PHYSICS, type AppSpec, type IconName, type Persona, type ScreenKind } from "@/lib/generated/scaffold";
import type { StitchSummary } from "./stitch";

const KEYWORDS: Record<Persona, string[]> = {
  crisp: ["금융", "송금", "결제", "은행", "자산", "투자", "주식", "가계부", "정산", "보험", "대출", "카드", "포인트", "생산성", "업무", "할 일", "일정", "협업", "인증", "보안", "finance", "bank", "pay", "wallet", "invest", "productivity", "todo", "crm", "saas"],
  bouncy: ["소셜", "커뮤니티", "채팅", "매칭", "데이팅", "친구", "중고", "마켓", "쇼핑", "커머스", "장터", "게임", "리워드", "챌린지", "동네", "팔로우", "좋아요", "피드", "social", "chat", "shop", "market", "dating", "game", "community"],
  fluid: ["음악", "영상", "콘텐츠", "매거진", "뉴스", "독서", "책", "여행", "명상", "건강", "운동", "습관", "레시피", "사진", "팟캐스트", "라이프", "웰니스", "수면", "media", "music", "travel", "health", "fitness", "reading", "podcast", "wellness"],
};

const DOMAIN_TABS: Record<Persona, object[]> = {
  crisp: [
    { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "내 자산", metricLabel: "총 자산", metricValue: 1284500, metricSuffix: "원", ctaLabel: "송금하기", sectionLabel: "최근 내역" },
    { label: "내역", icon: "list", kind: "feed", title: "내역", sectionLabel: "이번 달" },
    { label: "전체", icon: "settings", kind: "profile", title: "전체", items: ["계좌 관리", "보안 설정", "알림", "고객센터"] },
  ],
  bouncy: [
    { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "우리 동네", metricLabel: "이번 달 활동 포인트", metricValue: 2480, metricSuffix: "P", ctaLabel: "글쓰기", sectionLabel: "새 소식" },
    { label: "채팅", icon: "chat", kind: "feed", title: "채팅", sectionLabel: "최근 대화" },
    { label: "나", icon: "person", kind: "profile", title: "나의 프로필", items: ["내 활동", "관심 목록", "알림 설정", "고객센터"] },
  ],
  fluid: [
    { label: "오늘", icon: "explore", kind: "feed", title: "오늘", subtitle: "당신을 위한 추천", sectionLabel: "추천" },
    { label: "기록", icon: "chart", kind: "dashboard", title: "기록", metricLabel: "이번 주 기록", metricValue: 186, metricSuffix: "분", ctaLabel: "기록 시작", sectionLabel: "최근 기록" },
    { label: "나", icon: "person", kind: "profile", title: "나", items: ["보관함", "목표 설정", "알림", "설정"] },
  ],
};

const KIND_HINT: [RegExp, ScreenKind][] = [
  [/홈|home|메인/i, "dashboard"],
  [/설정|마이|my|나$|^나|프로필|profile|setting|계정|전체/i, "profile"],
  [/결제|송금|주문|예약|등록|글쓰기|만들기|create|pay|send|book/i, "action"],
];

const ICON_HINT: [RegExp, IconName][] = [
  [/홈|home|메인/i, "home"],
  [/검색|search/i, "search"],
  [/채팅|메시지|chat|message|dm/i, "chat"],
  [/쇼핑|장바구니|상품|shop|cart|store/i, "shopping"],
  [/지갑|자산|송금|결제|wallet|pay/i, "wallet"],
  [/통계|분석|리포트|chart|stat|insight/i, "chart"],
  [/설정|setting/i, "settings"],
  [/탐색|발견|explore|discover/i, "explore"],
  [/재생|음악|영상|play|music|video/i, "play"],
  [/일정|캘린더|calendar|schedule/i, "calendar"],
  [/알림|notification/i, "notifications"],
  [/찜|관심|좋아요|favorite|like|saved/i, "favorite"],
  [/마이|나$|^나|프로필|my|profile|계정/i, "person"],
];

export type Diagnosis = { spec: AppSpec; scores: Record<Persona, number>; matched: string[] };

export function diagnoseLocally(text: string, stitch?: StitchSummary): Diagnosis {
  const corpus = [text, stitch?.title, stitch?.headings.join(" "), stitch?.navItems.join(" "), stitch?.buttons.join(" ")]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const scores = { crisp: 0, bouncy: 0, fluid: 0 } as Record<Persona, number>;
  const hits: Record<Persona, string[]> = { crisp: [], bouncy: [], fluid: [] };
  for (const p of Object.keys(KEYWORDS) as Persona[]) {
    for (const k of KEYWORDS[p]) {
      const n = corpus.split(k.toLowerCase()).length - 1;
      if (n) {
        scores[p] += n;
        hits[p].push(k);
      }
    }
  }
  const persona = (Object.keys(scores) as Persona[]).reduce((a, b) => (scores[b] > scores[a] ? b : a), "crisp");
  const matched = hits[persona].slice(0, 4);
  const label = PERSONA_PHYSICS[persona].label;
  const personaReason = matched.length
    ? `'${matched.join("', '")}' 같은 단서가 가장 많아 ${label}로 진단했습니다.`
    : `뚜렷한 도메인 단서가 없어 기본값인 ${label}로 진단했습니다. 기획서를 더 자세히 넣거나 AI 엔진을 쓰면 정확해집니다.`;

  // 앱 이름: Stitch 제목 → 마크다운 첫 제목 → 첫 줄
  const heading = text.match(/^#\s+(.+)$/m)?.[1];
  // 제목이 없으면 첫 줄을 쓰되, 문장(14자 초과)이면 이름이 아니므로 쓰지 않는다.
  const firstLine = text.split("\n").map((l) => l.trim()).find(Boolean);
  const shortFirst = firstLine && firstLine.length <= 14 ? firstLine : undefined;
  const appName = (stitch?.title || heading || shortFirst || "새 앱")
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .split(/[—\-|:·]/)[0]
    .trim();

  // 브랜드 컬러: Stitch primary → 많이 쓰인 색 → 본문의 hex → 페르소나 기본
  const textHex = text.match(/#[0-9a-fA-F]{6}\b/)?.[0];
  const brandColor = stitch?.primary ?? stitch?.colors[0] ?? textHex ?? PERSONA_PHYSICS[persona].color;

  // 목록 항목 후보: 마크다운 불릿 / Stitch 제목들
  const bullets = [...text.matchAll(/^\s*(?:[-*•]|\d+\.)\s+(.+)$/gm)]
    .map((m) => m[1].replace(/\*\*|`/g, "").split(/[:：(—]/)[0].trim())
    .filter((s) => s.length >= 2 && s.length <= 24);
  const candidates = [...new Set([...(stitch?.headings ?? []), ...bullets])]
    .filter((c) => c !== stitch?.title && c !== appName)
    .slice(0, 6);

  let tabs: object[];
  if (stitch && stitch.navItems.length >= 2) {
    tabs = stitch.navItems.slice(0, 4).map((label, i) => ({
      label,
      title: label,
      icon: ICON_HINT.find(([re]) => re.test(label))?.[1],
      kind: KIND_HINT.find(([re]) => re.test(label))?.[1] ?? (i === 0 ? "dashboard" : "feed"),
      ctaLabel: stitch.buttons[0],
      items: candidates.length ? candidates : undefined,
    }));
  } else {
    tabs = DOMAIN_TABS[persona].map((t, i) => (i < 2 && candidates.length ? { ...t, items: candidates } : t));
  }

  return {
    spec: normalizeSpec({ appName, tagline: "", persona, personaReason, brandColor, tabs }),
    scores,
    matched,
  };
}
