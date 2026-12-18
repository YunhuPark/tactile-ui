import { normalizeSpec, type AppSpec, type ShellMotion } from "@/lib/generated/scaffold";

/**
 * 인기 앱 유형별 예시. 디자인(색·모양)은 빼고, 그 유형의 앱들이 흔히 쓰는 기법만 넣는다.
 * 실제 회사·브랜드 이름은 쓰지 않는다.
 */
export type AppType = {
  id: string;
  name: string;
  /** 이 유형이 무엇을 잘해야 하는지 한 줄 */
  line: string;
  spec: AppSpec;
  /** 넣은 기법과 그 기법이 하는 일 */
  uses: { motion: ShellMotion; where: string }[];
};

/** 디자인을 뺀 회색 */
const PLAIN = "#4E5968";

const make = (id: string, name: string, line: string, persona: AppSpec["persona"], tabs: object[], uses: AppType["uses"]): AppType => ({
  id,
  name,
  line,
  uses,
  spec: normalizeSpec({ appName: name, persona, brandColor: PLAIN, look: "card", tabs, motions: uses.map((u) => u.motion) }),
});

export const APP_TYPES: AppType[] = [
  make(
    "money", "송금·금융", "잔액이 정확히 보이고, 보내기 전에 한 번 더 확인하게 한다", "crisp",
    [
      { label: "홈", icon: "wallet", kind: "dashboard", title: "내 계좌", metricLabel: "잔액", metricValue: 1284000, metricSuffix: "원", ctaLabel: "보내기", sectionLabel: "최근 내역", items: ["커피 4,500원", "월급 2,800,000원", "관리비 182,000원", "택시 12,300원"] },
      { label: "내역", icon: "list", kind: "feed", title: "내역", sectionLabel: "이번 달", items: ["커피 4,500원", "장보기 54,000원", "구독료 9,900원", "환불 23,000원"] },
      { label: "송금", icon: "chart", kind: "action", title: "송금", sectionLabel: "받는 사람", ctaLabel: "보내기", items: ["엄마", "룸메이트", "동호회 총무"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["알림", "보안", "자동 이체", "고객센터"] },
    ],
    [
      { motion: "tactile-keypad", where: "앱을 열 때 비밀번호 키패드" },
      { motion: "skeleton-shimmer", where: "잔액을 불러오는 동안 빛이 흐르는 자리" },
      { motion: "scrubbing-chart", where: "손가락으로 훑으며 날짜별 잔액 보기" },
      { motion: "haptic-slider", where: "보낼 금액을 드르륵 맞추기" },
      { motion: "morphing-action-button", where: "보내기 버튼이 진행 중 → 완료로 바뀜" },
    ],
  ),
  make(
    "feed", "SNS 피드", "새 글을 당겨 받고, 두 번 눌러 바로 반응한다", "bouncy",
    [
      { label: "홈", icon: "home", kind: "feed", title: "피드", sectionLabel: "새 글", items: ["주말 등산 사진", "오늘 만든 파스타", "새로 산 운동화", "고양이 낮잠"] },
      { label: "탐색", icon: "explore", kind: "feed", title: "탐색", sectionLabel: "인기", items: ["노을 사진 모음", "자취 요리", "여행 브이로그", "책 추천"] },
      { label: "알림", icon: "notifications", kind: "feed", title: "알림", sectionLabel: "오늘", items: ["좋아요 12개", "새 팔로워 3명", "댓글 2개", "친구가 글을 올렸어요"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["내 글", "저장한 글", "알림", "설정"] },
    ],
    [
      { motion: "rubber-band-refresh", where: "맨 위에서 당겨 새 글 받기" },
      { motion: "double-tap-like", where: "사진을 두 번 눌러 좋아요" },
      { motion: "snap-carousel", where: "사진 여러 장 옆으로 넘기기" },
      { motion: "context-menu", where: "글을 길게 눌러 메뉴" },
      { motion: "undo-snackbar", where: "지운 글 되돌리기" },
    ],
  ),
  make(
    "market", "중고 마켓", "찾기 쉽고, 올리기 쉽고, 관심 표시가 가볍다", "bouncy",
    [
      { label: "홈", icon: "home", kind: "feed", title: "우리 동네", sectionLabel: "새로 올라온 물건", items: ["원목 책상 30,000원", "캠핑 의자 2개", "아기 옷 묶음", "자전거 헬멧"] },
      { label: "채팅", icon: "chat", kind: "feed", title: "채팅", sectionLabel: "최근 대화", items: ["책상 거래 약속", "의자 가격 문의", "헬멧 아직 있나요?"] },
      { label: "판매", icon: "shopping", kind: "action", title: "판매하기", sectionLabel: "분류", ctaLabel: "올리기", items: ["가구", "유아", "운동", "기타"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["판매 내역", "구매 내역", "관심 목록", "설정"] },
    ],
    [
      { motion: "container-transform", where: "검색창을 누르면 검색 화면으로 커짐" },
      { motion: "filter-chips", where: "분류 버튼으로 목록 거르기" },
      { motion: "rubber-band-refresh", where: "당겨서 새 물건 받기" },
      { motion: "magnetic-fab", where: "떠 있는 + 버튼으로 바로 올리기" },
      { motion: "swipe-action-row", where: "대화를 밀어서 지우기" },
    ],
  ),
  make(
    "delivery", "배달·주문", "고르고 담고 주문하기까지 손이 적게 가고, 상태가 늘 보인다", "bouncy",
    [
      { label: "홈", icon: "home", kind: "dashboard", title: "주문", metricLabel: "이번 달 주문", metricValue: 6, metricSuffix: "번", ctaLabel: "주문하기", sectionLabel: "자주 시킨 메뉴", items: ["김치찌개", "치킨 반반", "샐러드", "떡볶이"] },
      { label: "메뉴", icon: "list", kind: "feed", title: "메뉴", sectionLabel: "오늘의 추천", items: ["김치찌개", "제육볶음", "비빔밥", "된장찌개"] },
      { label: "장바구니", icon: "shopping", kind: "action", title: "장바구니", sectionLabel: "받는 방법", ctaLabel: "주문하기", items: ["배달", "포장", "매장"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["주소", "결제 수단", "주문 내역", "설정"] },
    ],
    [
      { motion: "filter-chips", where: "메뉴 분류 고르기" },
      { motion: "haptic-slider", where: "수량을 드르륵 맞추기" },
      { motion: "wheel-picker", where: "받을 시간 고르기" },
      { motion: "floating-pill", where: "주문 상태가 떠 있는 알약으로 보임" },
      { motion: "confetti-burst", where: "주문을 마치면 축하" },
    ],
  ),
  make(
    "dating", "소개팅·매칭", "한 장씩 넘기며 고르고, 내 소개는 쉽게 고친다", "bouncy",
    [
      { label: "추천", icon: "favorite", kind: "feed", title: "오늘의 추천", sectionLabel: "새 소개", items: ["산책을 좋아하는 사람", "요리하는 사람", "여행 좋아하는 사람", "책 읽는 사람"] },
      { label: "대화", icon: "chat", kind: "feed", title: "대화", sectionLabel: "연결된 사람", items: ["산책 좋아하는 사람", "주말 전시 이야기"] },
      { label: "나", icon: "person", kind: "profile", title: "내 소개", items: ["사진", "자기소개", "관심사", "알림"] },
    ],
    [
      { motion: "onboarding-intro", where: "처음 켰을 때 넘겨 보는 소개" },
      { motion: "swipe-card-deck", where: "카드를 좌우로 넘겨 고르기" },
      { motion: "double-tap-like", where: "사진을 두 번 눌러 관심" },
      { motion: "stacked-card-modal", where: "내 소개를 카드 창으로 고치기" },
    ],
  ),
  make(
    "fitness", "운동·습관", "기록이 쌓이는 게 보이고, 해냈을 때 확실히 축하한다", "fluid",
    [
      { label: "홈", icon: "home", kind: "dashboard", title: "오늘", metricLabel: "이번 주 운동", metricValue: 145, metricSuffix: "분", ctaLabel: "기록하기", sectionLabel: "오늘 루틴", items: ["스쿼트 3세트", "플랭크 1분", "가벼운 러닝"] },
      { label: "기록", icon: "chart", kind: "feed", title: "기록", sectionLabel: "지난 기록", items: ["월 · 30분", "화 · 쉼", "수 · 45분", "목 · 20분"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["알림 받기", "주간 목표", "기록 백업", "설정"] },
    ],
    [
      { motion: "scrubbing-chart", where: "훑어서 날마다 얼마나 했는지 보기" },
      { motion: "wheel-picker", where: "운동 시간 고르기" },
      { motion: "confetti-burst", where: "기록하면 축하" },
      { motion: "spring-toggle", where: "알림 켜고 끄기" },
    ],
  ),
  make(
    "todo", "할 일·메모", "빨리 적고, 밀어서 끝내고, 실수는 되돌린다", "crisp",
    [
      { label: "오늘", icon: "list", kind: "feed", title: "오늘", sectionLabel: "할 일", items: ["장보기", "보고서 마무리", "운동 30분", "책 반납"] },
      { label: "예정", icon: "calendar", kind: "feed", title: "예정", sectionLabel: "이번 주", items: ["치과 예약", "친구 생일 선물", "세금 납부"] },
      { label: "나", icon: "settings", kind: "profile", title: "설정", items: ["알림", "완료 항목 숨기기", "백업", "도움말"] },
    ],
    [
      { motion: "coach-mark", where: "처음 쓸 때 탭마다 짚어 주는 안내" },
      { motion: "magnetic-fab", where: "+ 버튼으로 바로 적기" },
      { motion: "swipe-action-row", where: "밀어서 끝내기·지우기" },
      { motion: "undo-snackbar", where: "지운 일 되돌리기" },
      { motion: "reorder-list", where: "손잡이로 순서 바꾸기" },
    ],
  ),
  make(
    "travel", "여행·숙소", "사진으로 끌리고, 자세히 보고, 날짜를 쉽게 고른다", "fluid",
    [
      { label: "홈", icon: "explore", kind: "feed", title: "어디로 갈까요", sectionLabel: "추천 숙소", items: ["바다 앞 펜션", "숲속 오두막", "도심 호텔", "한옥 스테이"] },
      { label: "예약", icon: "calendar", kind: "action", title: "예약", sectionLabel: "인원", ctaLabel: "예약하기", items: ["1명", "2명", "3명", "4명"] },
      { label: "저장", icon: "favorite", kind: "feed", title: "저장", sectionLabel: "가고 싶은 곳", items: ["바다 앞 펜션", "한옥 스테이"] },
      { label: "나", icon: "person", kind: "profile", title: "내 정보", items: ["예약 내역", "후기", "알림", "설정"] },
    ],
    [
      { motion: "container-transform", where: "검색창이 검색 화면으로 커짐" },
      { motion: "parallax-card", where: "스크롤하면 사진이 깊이 있게 움직임" },
      { motion: "pinch-zoom", where: "숙소 사진을 두 손가락으로 확대" },
      { motion: "sticky-tab-sync", where: "상세에서 소개·후기 탭으로 바로 이동" },
      { motion: "wheel-picker", where: "날짜·시간 고르기" },
    ],
  ),
];

export const typeById = (id: string) => APP_TYPES.find((t) => t.id === id);
