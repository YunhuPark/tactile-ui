// API 키 없이 동작하는 로컬 규칙 진단. 키워드 점수로 페르소나를 고르고 도메인별 기본 탭을 만든다.
import { normalizeSpec, PERSONA_PHYSICS, type AppSpec, type IconName, type Persona, type ScreenKind } from "@/lib/generated/scaffold";
import type { StitchSummary } from "./stitch";
import { findDomain } from "./domains";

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

// 어떤 앱인지 알 말이 하나도 없을 때(캡처만 넣은 경우 등). 엉뚱하게 송금 앱이 나오지 않게 어느 앱에나 맞는 말만 쓴다.
const NEUTRAL_TABS: object[] = [
  { label: "홈", icon: "home", kind: "dashboard", title: "홈", metricLabel: "오늘 할 일", metricValue: 3, metricSuffix: "개", ctaLabel: "시작하기", sectionLabel: "최근 활동", items: ["새로 추가한 항목", "어제 본 항목", "자주 여는 항목", "저장한 항목"] },
  { label: "목록", icon: "list", kind: "feed", title: "목록", sectionLabel: "전체", items: ["새로 추가한 항목", "자주 여는 항목", "저장한 항목", "지난 항목"] },
  { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["내 활동", "알림 설정", "고객센터", "설정"] },
];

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
const FEATURES: { re: RegExp; tab: Record<string, unknown>; cta: string; home: Record<string, unknown> }[] = [
  { re: /기록|일기|다이어리|습관|루틴|로그|log|habit/i, tab: { label: "기록", icon: "chart", kind: "feed", title: "기록", sectionLabel: "최근 기록", items: ["오늘 기록", "어제 기록", "이번 주 요약", "지난 기록"] }, cta: "기록 시작", home: { metricLabel: "이번 주 기록", metricValue: 5, metricSuffix: "회", sectionLabel: "오늘의 요약", items: ["오늘 기록", "어제 기록", "이번 주 최고 기록", "목표까지 2회"] } },
  { re: /중고|사고파|거래|나눔|판매|trade|sell/i, tab: { label: "거래", icon: "shopping", kind: "feed", title: "거래", sectionLabel: "새로 올라온 물건", items: ["새로 올라온 물건", "내 근처 물건", "무료 나눔", "판매 내역"] }, cta: "판매하기", home: { metricLabel: "이번 달 거래", metricValue: 3, metricSuffix: "건", sectionLabel: "내 근처 새 물건", items: ["자전거 팝니다", "유아 의자 나눔", "캠핑 의자 2개", "전자레인지"] } },
  { re: /채팅|메시지|대화|chat|message/i, tab: { label: "채팅", icon: "chat", kind: "feed", title: "채팅", sectionLabel: "최근 대화", items: ["지민", "서연", "도윤", "하은"] }, cta: "채팅하기", home: { metricLabel: "읽지 않은 대화", metricValue: 4, metricSuffix: "개", sectionLabel: "최근 대화", items: ["지민 · 방금", "동네 모임 · 10분 전", "서연 · 1시간 전", "공지 · 어제"] } },
  { re: /지도|경로|위치|주변|map/i, tab: { label: "지도", icon: "explore", kind: "feed", title: "지도", sectionLabel: "내 주변", items: ["가까운 곳", "자주 가는 곳", "새로 생긴 곳", "저장한 장소"] }, cta: "길찾기", home: { metricLabel: "이번 주 이동", metricValue: 12, metricSuffix: "km", sectionLabel: "가까운 곳", items: ["집 앞 공원", "강변 산책로", "동네 카페 거리", "새로 생긴 곳"] } },
  { re: /공유|인증|커뮤니티|피드|게시|후기|리뷰|share|feed|review/i, tab: { label: "피드", icon: "explore", kind: "feed", title: "피드", sectionLabel: "새 소식", items: ["친구의 새 글", "인기 글", "오늘의 인증", "추천 글"] }, cta: "올리기", home: { metricLabel: "새 소식", metricValue: 8, metricSuffix: "개", sectionLabel: "오늘의 인기", items: ["친구의 새 인증", "이번 주 인기 글", "새로 온 이웃", "추천 모음"] } },
  { re: /예약|일정|캘린더|스케줄|book|calendar|schedule/i, tab: { label: "예약", icon: "calendar", kind: "action", title: "예약", sectionLabel: "시간 고르기", items: ["오전 10시", "오후 1시", "오후 3시", "오후 7시"] }, cta: "예약하기", home: { metricLabel: "이번 달 예약", metricValue: 3, metricSuffix: "건", sectionLabel: "다가오는 예약", items: ["12월 18일 오후 3시", "12월 24일 오전 11시", "지난 예약 보기", "단골 매장"] } },
  { re: /카페|커피|메뉴|맛집|음식|식당|배달/i, tab: { label: "메뉴", icon: "shopping", kind: "feed", title: "메뉴", sectionLabel: "많이 찾는 메뉴", items: ["오늘의 추천 메뉴", "새로 나온 메뉴", "자주 시킨 메뉴", "세트 메뉴"] }, cta: "주문하기", home: { metricLabel: "이번 달 주문", metricValue: 4, metricSuffix: "번", sectionLabel: "오늘의 추천", items: ["오늘의 추천 메뉴", "자주 시킨 메뉴", "새로 나온 메뉴", "지난 주문 다시 하기"] } },
  { re: /주문|장바구니|쇼핑|상품|구매|배달|shop|order|cart/i, tab: { label: "쇼핑", icon: "shopping", kind: "feed", title: "쇼핑", sectionLabel: "추천 상품", items: ["오늘의 특가", "새로 들어온 상품", "많이 찾는 상품", "다시 사기"] }, cta: "주문하기", home: { metricLabel: "장바구니", metricValue: 2, metricSuffix: "개", sectionLabel: "오늘의 추천", items: ["오늘의 특가", "다시 사기 추천", "새로 들어온 상품", "많이 찾는 상품"] } },
  { re: /송금|이체|잔액/i, tab: { label: "내역", icon: "wallet", kind: "feed", title: "내역", sectionLabel: "최근 내역", items: ["월급 입금", "카페 결제", "친구에게 송금", "자동이체"] }, cta: "송금하기", home: { metricLabel: "내 잔액", metricValue: 1284500, metricSuffix: "원", sectionLabel: "최근 내역", items: ["카페 결제 6,500원", "월급 입금", "친구에게 송금", "장보기 42,800원"] } },
  { re: /음악|노래|플레이리스트|팟캐스트|music|podcast/i, tab: { label: "목록", icon: "play", kind: "feed", title: "재생 목록", sectionLabel: "내 재생 목록", items: ["출근길에 듣는 노래", "집중할 때", "자기 전에", "최근 저장한 곡"] }, cta: "이어 듣기", home: { metricLabel: "이번 주 들은 시간", metricValue: 186, metricSuffix: "분", sectionLabel: "오늘의 추천", items: ["오늘의 추천 곡", "새로 나온 앨범", "자주 듣는 곡", "지난주에 들은 곡"] } },
  { re: /송금|결제|자산|지갑|계좌|가계부|지출|pay|wallet|budget/i, tab: { label: "자산", icon: "wallet", kind: "feed", title: "자산", sectionLabel: "최근 내역", items: ["입금", "카드 결제", "이체", "자동 결제"] }, cta: "내역 추가", home: { metricLabel: "이번 달 지출", metricValue: 842000, metricSuffix: "원", sectionLabel: "최근 지출", items: ["장보기 54,000원", "관리비 182,000원", "외식 38,000원", "통신비 65,000원"] } },
  { re: /공부|학습|강의|단어|퀴즈|study|learn|quiz/i, tab: { label: "학습", icon: "play", kind: "feed", title: "학습", sectionLabel: "오늘의 학습", items: ["오늘의 단어", "듣기 연습", "복습하기", "퀴즈 풀기"] }, cta: "학습 시작", home: { metricLabel: "연속 학습", metricValue: 7, metricSuffix: "일째", sectionLabel: "오늘 할 일", items: ["단어 20개", "듣기 10분", "어제 틀린 문제", "주간 퀴즈"] } },
  { re: /검색|찾기|탐색|search|discover/i, tab: { label: "검색", icon: "search", kind: "feed", title: "검색", sectionLabel: "많이 찾는", items: ["인기 검색어", "최근 본 것", "추천", "새로 나온 것"] }, cta: "찾아보기", home: { metricLabel: "최근 본 것", metricValue: 6, metricSuffix: "개", sectionLabel: "많이 찾는", items: ["인기 검색어", "최근 검색", "추천 키워드", "새로 나온 것"] } },
  { re: /찜|관심|즐겨찾기|좋아요|favorite|like/i, tab: { label: "관심", icon: "favorite", kind: "feed", title: "관심 목록", sectionLabel: "저장한 것", items: ["최근 저장", "자주 보는 것", "가격 내려간 것", "오래된 것"] }, cta: "저장하기", home: { metricLabel: "저장한 것", metricValue: 14, metricSuffix: "개", sectionLabel: "최근 저장", items: ["최근 저장", "가격 내려간 것", "자주 보는 것", "오래된 저장"] } },
  { re: /통계|분석|리포트|목표|stat|report/i, tab: { label: "통계", icon: "chart", kind: "feed", title: "통계", sectionLabel: "이번 주", items: ["주간 리포트", "목표 달성률", "지난달 비교", "최고 기록"] }, cta: "목표 정하기", home: { metricLabel: "목표 달성률", metricValue: 76, metricSuffix: "%", sectionLabel: "이번 주", items: ["주간 리포트", "지난주 대비", "최고 기록", "목표 다시 정하기"] } },
];

const COVERED_BY: Record<string, string[]> = { 쇼핑: ["메뉴"], 자산: ["메뉴", "쇼핑", "내역"] };

// 이름 끝 낱말로 쓰면 어색한 꾸밈말(…는, …한, …을 등)
const MODIFIER = /(는|은|한|할|던|을|를|의|와|과|에|로|이|가|고|며|끼리|에서)$/;
/** 끝 글자가 조사처럼 보여도 그 자체가 낱말인 것 (타로·고양이·요가…) */
const NOUN = /^(타로|미로|도로|경로|고양이|아이|어린이|오이|요가|휴가|여가|화가|사진가|레고|광고|창고|최고|결과|효과|사과|학과|성과|외과|치과|안과)$/;
const NAME_MAX = 10;

/** 낱말 열의 뒤쪽에서 꾸밈말이 나오기 전까지(최대 NAME_MAX자) → 이름. "가족끼리 쓰는 공동 가계부" → "공동 가계부" */
function tailNoun(phrase: string): string | undefined {
  const words = phrase.replace(/할 일/g, "할_일").split(/\s+/).filter(Boolean); // "할 일"은 한 낱말로 본다
  const picked: string[] = [];
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i];
    if ((MODIFIER.test(w) && !NOUN.test(w)) || [...picked, w].join(" ").length > NAME_MAX) break;
    picked.unshift(w);
  }
  return picked.join(" ").replace("할_일", "할 일") || undefined;
}

/** "반려견 산책 기록 앱. …" → "반려견 산책 기록". 앱·서비스 앞의 명사구에서 꾸밈말 뒤쪽만 쓴다. */
function nameFromSentence(text: string): string | undefined {
  const first = text.split(/[.!?\n]/).map((l) => l.trim()).find(Boolean) ?? "";
  const m = first.match(/^(.*?)\s*(앱|어플|애플리케이션|서비스|플랫폼|app)(?=$|[\s.,!])/i);
  return m ? tailNoun(m[1]) : undefined;
}

/** 글에 직접 적은 이름: 구독 앱 "반찬고리" · 앱 이름: 반찬고리 · 앱 이름은 반찬고리 */
function statedName(text: string): string | undefined {
  const quoted = text.match(/(?:앱|어플|서비스|플랫폼|이름[은:]?)\s*["“'‘「『]([^"”'’」』\n]{2,14})["”'’」』]/)?.[1];
  const labeled = text.match(/(?:앱|서비스|제품)\s*(?:이름|명)\s*(?:은|는|:|：)\s*["“'‘]?([가-힣A-Za-z0-9]{2,14}?)["”'’]?(?=\s|$|[.,!]|입니다|이에요|예요|이다)/m)?.[1];
  return (quoted ?? labeled)?.trim();
}

/** 불릿이 없을 때 문장에서 기능 구절을 뽑는다: "산책 경로와 시간 기록" → ["산책 경로", "시간 기록"] */
function phrasesFromSentences(text: string, appName: string): string[] {
  return text
    .replace(/#[0-9a-fA-F]{6}\b/g, "")
    .split(/[.,\n·;]|\s(?:및|그리고)\s|(?<=[가-힣])(?:와|과)\s/)
    .map((x) => x.trim().replace(/^(?:[-*•]|\d+\.)\s*/, ""))
    .filter((x) => x.length >= 3 && x.length <= 16 && !/브랜드|컬러|색|^#/.test(x) && !x.includes(appName) && !/(앱|서비스)$/.test(x) && !/[을를]\s.*(고|요|다|며)$/.test(x)); // "음악을 듣고" 같은 서술은 목록 제목이 못 된다
}

/** domain: 알아챈 분야 이름. 없으면 어느 앱에나 맞는 기본 화면이다. */
export type Diagnosis = { spec: AppSpec; scores: Record<Persona, number>; matched: string[]; domain?: string };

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
  // 분야를 알아채면 그 분야의 화면·말투·색·움직임을 쓴다(캡처에서 읽은 탭이 있으면 그쪽이 먼저).
  const domain = stitch && stitch.navItems.length >= 2 ? undefined : findDomain(corpus);
  const persona = domain?.persona ?? (Object.keys(scores) as Persona[]).reduce((a, b) => (scores[b] > scores[a] ? b : a), "crisp");
  const matched = hits[persona].slice(0, 4);
  const feel = { crisp: "또렷하고 믿음직한 느낌", bouncy: "통통 튀는 경쾌한 느낌", fluid: "부드럽고 차분한 느낌" }[persona];
  const personaReason = domain
    ? `${domain.name} 앱으로 보고 ${feel}으로 만들었어요.`
    : matched.length
      ? `'${matched.join("', '")}' 같은 말이 있어서 ${feel}으로 만들었어요.`
      : `어떤 분야인지 알 수 있는 말이 적어 기본값인 ${feel}으로 만들었어요. 조금 더 자세히 적으면 더 잘 맞아요.`;

  // 앱 이름: Stitch 제목 → 글에 직접 밝힌 이름 → 마크다운 첫 제목 → 첫 줄
  const heading = text
    .match(/^#\s+(.+)$/m)?.[1]
    .replace(/\s*(PRD|기획서|기획안|제안서|요구사항(?:\s*정의서)?)\s*$/i, "")
    .replace(/(?<=\S)\s+(앱|어플|서비스|플랫폼)$/, "");
  // 제목이 없으면 첫 줄을 쓰되, 문장(14자 초과)이면 이름이 아니므로 쓰지 않는다.
  const firstLine = text.split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
  // 짧은 첫 줄도 "미용실 예약 앱"처럼 설명일 수 있어 끝의 앱·서비스를 떼고 명사구만 쓴다.
  const shortFirst =
    firstLine && firstLine.length <= 14 ? tailNoun(firstLine.replace(/\s*(앱|어플|서비스|플랫폼|app)[.!]?$/i, "")) : undefined;
  let appName = (stitch?.title || statedName(text) || heading || shortFirst || nameFromSentence(text) || "새 앱")
    .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
    .split(/[—\-|:·]/)[0]
    .trim();

  // 브랜드 컬러: Stitch primary → 많이 쓰인 색 → 본문의 hex → 페르소나 기본
  const textHex = text.match(/#[0-9a-fA-F]{6}\b/)?.[0];
  const brandColor = stitch?.primary ?? stitch?.colors[0] ?? textHex ?? domain?.color ?? PERSONA_PHYSICS[persona].color;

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
  } else if (domain) {
    // 첫 화면 제목은 앱 이름. 글에 적은 목록이 있으면 첫 화면 목록으로 쓴다.
    tabs = domain.tabs.map((t, i) => (i === 0 ? { ...t, title: appName, ...(candidates.length >= 2 ? { items: candidates } : {}) } : t));
  } else {
    // 글에 나온 기능 순서대로 탭 두 개까지 → 홈 + 기능 탭 + 나
    const found = FEATURES.map((f) => ({ f, at: corpus.search(f.re) }))
      // 더 꼭 맞는 기능이 있으면 비슷한 탭을 겹쳐 넣지 않는다(카페 주문 앱에 '쇼핑'·'자산').
      .filter((x, _, all) => x.at >= 0 && !(COVERED_BY[x.f.tab.label as string] ?? []).some((l) => all.some((y) => y.at >= 0 && y.f.tab.label === l)))
      .sort((a, b) => a.at - b.at)
      .slice(0, 2)
      .map((x) => x.f);
    const domain = DOMAIN_TABS[persona] as Record<string, unknown>[];
    if (found.length) {
      const dash = domain.find((t) => t.kind === "dashboard")!;
      const me = { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["내 활동", "알림 설정", "고객센터", "설정"] };
      tabs = [
        // 홈 숫자·목록은 첫 기능에 맞춘다(예약 앱이 '총 자산'을 보이지 않게). 글에서 뽑은 구절이 있으면 목록은 그걸 쓴다.
        { ...dash, ...found[0].home, label: "홈", icon: "home", title: appName, subtitle: "", ctaLabel: found[0].cta, ...(candidates.length >= 2 ? { items: candidates } : {}) },
        ...found.map((f) => ({ ...f.tab, ctaLabel: f.cta })),
        me,
      ];
    } else {
      // crisp 기본 탭은 송금 앱이라, 돈 이야기가 있을 때만 쓴다(할 일 앱에 '총 자산'이 나오지 않게).
      const fits = matched.length && (persona !== "crisp" || /금융|은행|투자|주식|정산|보험|대출|카드|포인트|finance|bank|invest/i.test(corpus));
      const base = fits ? domain : (NEUTRAL_TABS as Record<string, unknown>[]);
      tabs = base.map((t, i) => ({
        ...t,
        ...(!fits && i === 0 ? { title: appName } : {}), // 무슨 앱인지 홈 제목으로라도 알게
        ...(i < 2 && candidates.length >= 2 ? { items: candidates } : {}),
      }));
    }
  }

  // 이름을 못 찾았으면 글에 먼저 나온 도메인 낱말 + 첫 기능으로 짓는다("동네" + "채팅" → "동네 채팅").
  if (appName === "새 앱" && domain) {
    appName = domain.name;
    tabs = (tabs as Record<string, unknown>[]).map((t, i) => (i === 0 ? { ...t, title: appName } : t));
  } else if (appName === "새 앱") {
    // 목적어("식단을")가 있으면 그 명사, 없으면 글에 먼저 나온 도메인 낱말
    // "꿈을 해석해 주는 앱" → "꿈 해석"
    const doing = text.split(/[.!?\n]/)[0].match(/([가-힣]{1,6})(?:을|를)\s*([가-힣]{2,4}?)(?:해|하|해서)/);
    const object = doing ? `${doing[1]} ${doing[2]}` : text.split(/[.!?\n]/)[0].match(/([가-힣]{2,6})(?:을|를)\s/)?.[1];
    const word = object ?? hits[persona].map((k) => ({ k, at: corpus.indexOf(k.toLowerCase()) })).sort((a, b) => a.at - b.at)[0]?.k;
    const feature = (tabs as Record<string, unknown>[]).find((t) => t.kind !== "dashboard" && t.kind !== "profile")?.label as string | undefined;
    // 분야를 짐작할 낱말이 없으면 "내역"·"목록" 같은 탭 이름이 앱 이름이 되지 않게 그대로 둔다.
    const name = word ? [word, feature && feature !== word && feature !== "목록" ? feature : undefined].filter(Boolean).join(" ") : "";
    if (name) {
      appName = name;
      tabs = (tabs as Record<string, unknown>[]).map((t) => (t.title === "새 앱" ? { ...t, title: name } : t)); // 홈 제목에도 같은 이름
    }
  }

  return {
    spec: normalizeSpec({ appName, tagline: "", persona, personaReason, brandColor, tabs, motions: domain?.motions ?? [], look: domain?.look, frame: domain?.name }),
    scores,
    matched,
    domain: domain?.name,
  };
}
