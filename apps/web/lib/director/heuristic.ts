// API 키 없이 동작하는 로컬 규칙 진단. 키워드 점수로 페르소나를 고르고 도메인별 기본 탭을 만든다.
import { normalizeSpec, PERSONA_PHYSICS, type AppSpec, type IconName, type Persona, type ScreenKind } from "@/lib/generated/scaffold";
import type { StitchSummary } from "./stitch";

const KEYWORDS: Record<Persona, string[]> = {
  crisp: ["금융", "송금", "결제", "은행", "자산", "투자", "주식", "가계부", "정산", "보험", "대출", "카드", "포인트", "생산성", "업무", "할 일", "일정", "협업", "보안", "예약", "finance", "bank", "pay", "wallet", "invest", "productivity", "todo", "crm", "saas"],
  bouncy: ["소셜", "커뮤니티", "채팅", "매칭", "데이팅", "친구", "중고", "마켓", "쇼핑", "커머스", "장터", "게임", "리워드", "챌린지", "동네", "팔로우", "좋아요", "피드", "social", "chat", "shop", "market", "dating", "game", "community"],
  fluid: ["음악", "영상", "콘텐츠", "매거진", "뉴스", "독서", "책", "여행", "명상", "건강", "운동", "습관", "레시피", "사진", "팟캐스트", "라이프", "웰니스", "수면", "반려", "산책", "펫", "일기", "다이어리", "공부", "학습", "식단", "media", "music", "travel", "health", "fitness", "reading", "podcast", "wellness"],
};

const DOMAIN_TABS: Record<Persona, object[]> = {
  crisp: [
    { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "내 자산", metricLabel: "총 자산", metricValue: 1284500, metricSuffix: "원", ctaLabel: "송금하기", sectionLabel: "최근 내역", items: ["카페 결제", "월급 입금", "교통비", "구독료"] },
    { label: "내역", icon: "list", kind: "feed", title: "내역", sectionLabel: "이번 달", items: ["월급 입금", "카페 결제", "교통비", "적금 이체"] },
    { label: "전체", icon: "settings", kind: "profile", title: "전체", items: ["계좌 관리", "보안 설정", "알림", "고객센터"] },
  ],
  bouncy: [
    { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "우리 동네", metricLabel: "이번 달 활동 포인트", metricValue: 2480, metricSuffix: "P", ctaLabel: "글쓰기", sectionLabel: "새 소식", items: ["새 이웃 소식", "동네 모임", "나눔 글", "인기 글"] },
    { label: "채팅", icon: "chat", kind: "feed", title: "채팅", sectionLabel: "최근 대화", items: ["이웃 지민", "동네 모임", "서연", "공지 알림"] },
    { label: "나", icon: "person", kind: "profile", title: "나의 프로필", items: ["내 활동", "관심 목록", "알림 설정", "고객센터"] },
  ],
  fluid: [
    { label: "오늘", icon: "explore", kind: "feed", title: "오늘", subtitle: "당신을 위한 추천", sectionLabel: "추천", items: ["오늘의 추천", "새로 올라온 글", "인기 모음", "지난주 돌아보기"] },
    { label: "기록", icon: "chart", kind: "dashboard", title: "기록", metricLabel: "이번 주 기록", metricValue: 186, metricSuffix: "분", ctaLabel: "기록 시작", sectionLabel: "최근 기록", items: ["오늘 기록", "어제 기록", "이번 주 요약", "지난 기록"] },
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

/** 글에 나온 기능 낱말 → 그 기능의 탭. 글에 먼저 나온 기능부터 탭이 된다. */
const FEATURES: { re: RegExp; tab: Record<string, unknown>; cta: string }[] = [
  { re: /기록|일기|다이어리|습관|루틴|로그|log|habit/i, tab: { label: "기록", icon: "chart", kind: "feed", title: "기록", sectionLabel: "최근 기록", items: ["오늘 기록", "어제 기록", "이번 주 요약", "지난 기록"] }, cta: "기록 시작" },
  { re: /중고|사고파|거래|나눔|판매|trade|sell/i, tab: { label: "거래", icon: "shopping", kind: "feed", title: "거래", sectionLabel: "새로 올라온 물건", items: ["새로 올라온 물건", "내 근처 물건", "무료 나눔", "판매 내역"] }, cta: "판매하기" },
  { re: /채팅|메시지|대화|chat|message/i, tab: { label: "채팅", icon: "chat", kind: "feed", title: "채팅", sectionLabel: "최근 대화", items: ["지민", "서연", "도윤", "하은"] }, cta: "채팅하기" },
  { re: /지도|경로|위치|주변|map/i, tab: { label: "지도", icon: "explore", kind: "feed", title: "지도", sectionLabel: "내 주변", items: ["가까운 곳", "자주 가는 곳", "새로 생긴 곳", "저장한 장소"] }, cta: "길찾기" },
  { re: /공유|인증|커뮤니티|피드|게시|후기|리뷰|share|feed|review/i, tab: { label: "피드", icon: "explore", kind: "feed", title: "피드", sectionLabel: "새 소식", items: ["친구의 새 글", "인기 글", "오늘의 인증", "추천 글"] }, cta: "올리기" },
  { re: /예약|일정|캘린더|스케줄|book|calendar|schedule/i, tab: { label: "예약", icon: "calendar", kind: "action", title: "예약", sectionLabel: "시간 고르기", items: ["오전 10시", "오후 1시", "오후 3시", "오후 7시"] }, cta: "예약하기" },
  { re: /주문|장바구니|쇼핑|상품|구매|배달|shop|order|cart/i, tab: { label: "쇼핑", icon: "shopping", kind: "feed", title: "쇼핑", sectionLabel: "추천 상품", items: ["오늘의 특가", "새로 들어온 상품", "많이 찾는 상품", "다시 사기"] }, cta: "주문하기" },
  { re: /송금|결제|자산|지갑|계좌|가계부|지출|pay|wallet|budget/i, tab: { label: "자산", icon: "wallet", kind: "feed", title: "자산", sectionLabel: "최근 내역", items: ["입금", "카드 결제", "이체", "자동 결제"] }, cta: "송금하기" },
  { re: /공부|학습|강의|단어|퀴즈|study|learn|quiz/i, tab: { label: "학습", icon: "play", kind: "feed", title: "학습", sectionLabel: "오늘의 학습", items: ["오늘의 단어", "듣기 연습", "복습하기", "퀴즈 풀기"] }, cta: "학습 시작" },
  { re: /검색|찾기|탐색|search|discover/i, tab: { label: "검색", icon: "search", kind: "feed", title: "검색", sectionLabel: "많이 찾는", items: ["인기 검색어", "최근 본 것", "추천", "새로 나온 것"] }, cta: "찾아보기" },
  { re: /찜|관심|즐겨찾기|좋아요|favorite|like/i, tab: { label: "관심", icon: "favorite", kind: "feed", title: "관심 목록", sectionLabel: "저장한 것", items: ["최근 저장", "자주 보는 것", "가격 내려간 것", "오래된 것"] }, cta: "저장하기" },
  { re: /통계|분석|리포트|목표|stat|report/i, tab: { label: "통계", icon: "chart", kind: "feed", title: "통계", sectionLabel: "이번 주", items: ["주간 리포트", "목표 달성률", "지난달 비교", "최고 기록"] }, cta: "목표 정하기" },
];

// 이름 끝 낱말로 쓰면 어색한 꾸밈말(…는, …한, …을 등)
const MODIFIER = /(는|은|한|할|던|을|를|의|와|과|에|로|이|가|고|며|끼리|에서)$/;
const NAME_MAX = 10;

/** 낱말 열의 뒤쪽에서 꾸밈말이 나오기 전까지(최대 NAME_MAX자) → 이름. "가족끼리 쓰는 공동 가계부" → "공동 가계부" */
function tailNoun(phrase: string): string | undefined {
  const words = phrase.split(/\s+/).filter(Boolean);
  const picked: string[] = [];
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i];
    if (MODIFIER.test(w) || [...picked, w].join(" ").length > NAME_MAX) break;
    picked.unshift(w);
  }
  return picked.join(" ") || undefined;
}

/** "반려견 산책 기록 앱. …" → "반려견 산책 기록". 앱·서비스 앞의 명사구에서 꾸밈말 뒤쪽만 쓴다. */
function nameFromSentence(text: string): string | undefined {
  const first = text.split(/[.!?\n]/).map((l) => l.trim()).find(Boolean) ?? "";
  const m = first.match(/^(.*?)\s*(앱|어플|애플리케이션|서비스|플랫폼|app)(?=$|[\s.,!])/i);
  return m ? tailNoun(m[1]) : undefined;
}

/** 불릿이 없을 때 문장에서 기능 구절을 뽑는다: "산책 경로와 시간 기록" → ["산책 경로", "시간 기록"] */
function phrasesFromSentences(text: string, appName: string): string[] {
  return text
    .replace(/#[0-9a-fA-F]{6}\b/g, "")
    .split(/[.,\n·;]|\s(?:및|그리고)\s|(?<=[가-힣])(?:와|과)\s/)
    .map((x) => x.trim().replace(/^(?:[-*•]|\d+\.)\s*/, ""))
    .filter((x) => x.length >= 3 && x.length <= 16 && !/브랜드|컬러|색|^#/.test(x) && !x.includes(appName) && !/(앱|서비스)$/.test(x));
}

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
  // 짧은 첫 줄도 "미용실 예약 앱"처럼 설명일 수 있어 끝의 앱·서비스를 떼고 명사구만 쓴다.
  const shortFirst =
    firstLine && firstLine.length <= 14 ? tailNoun(firstLine.replace(/\s*(앱|어플|서비스|플랫폼|app)[.!]?$/i, "")) : undefined;
  let appName = (stitch?.title || heading || shortFirst || nameFromSentence(text) || "새 앱")
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .split(/[—\-|:·]/)[0]
    .trim();

  // 브랜드 컬러: Stitch primary → 많이 쓰인 색 → 본문의 hex → 페르소나 기본
  const textHex = text.match(/#[0-9a-fA-F]{6}\b/)?.[0];
  const brandColor = stitch?.primary ?? stitch?.colors[0] ?? textHex ?? PERSONA_PHYSICS[persona].color;

  // 목록 항목 후보: 마크다운 불릿 / Stitch 제목들
  const bullets = [...text.matchAll(/^\s*(?:[-*•]|\d+\.)\s+(.+)$/gm)]
    .map((m) => m[1].replace(/\*\*|`/g, "").split(/[：(—]|:(?!\d)/)[0].trim())
    .filter((s) => s.length >= 2 && s.length <= 24);
  const phrases = bullets.length ? [] : phrasesFromSentences(text, appName);
  const candidates = [...new Set([...(stitch?.headings ?? []), ...bullets, ...phrases])]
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
    // 글에 나온 기능 순서대로 탭 두 개까지 → 홈 + 기능 탭 + 나
    const found = FEATURES.map((f) => ({ f, at: corpus.search(f.re) }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at)
      .slice(0, 2)
      .map((x) => x.f);
    const domain = DOMAIN_TABS[persona] as Record<string, unknown>[];
    if (found.length) {
      const dash = domain.find((t) => t.kind === "dashboard")!;
      const me = { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["내 활동", "알림 설정", "고객센터", "설정"] };
      tabs = [
        { ...dash, label: "홈", icon: "home", title: appName, subtitle: "", ctaLabel: found[0].cta, items: candidates.length ? candidates : found[0].tab.items },
        ...found.map((f) => ({ ...f.tab, ctaLabel: f.cta })),
        me,
      ];
    } else {
      tabs = domain.map((t, i) => (i < 2 && candidates.length ? { ...t, items: candidates } : t));
    }
  }

  // 이름을 못 찾았으면 글에 먼저 나온 도메인 낱말 + 첫 기능으로 짓는다("동네" + "채팅" → "동네 채팅").
  if (appName === "새 앱") {
    // 목적어("식단을")가 있으면 그 명사, 없으면 글에 먼저 나온 도메인 낱말
    const object = text.split(/[.!?\n]/)[0].match(/([가-힣]{2,6})(?:을|를)\s/)?.[1];
    const word = object ?? hits[persona].map((k) => ({ k, at: corpus.indexOf(k.toLowerCase()) })).sort((a, b) => a.at - b.at)[0]?.k;
    const feature = (tabs as Record<string, unknown>[]).find((t) => t.kind !== "dashboard" && t.kind !== "profile")?.label as string | undefined;
    const name = [word, feature && feature !== word ? feature : undefined].filter(Boolean).join(" ");
    if (name) appName = name;
  }

  return {
    spec: normalizeSpec({ appName, tagline: "", persona, personaReason, brandColor, tabs }),
    scores,
    matched,
  };
}
