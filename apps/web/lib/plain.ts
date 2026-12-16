import type { ItemId } from "./catalog";

/** 코딩을 모르는 사람에게 보이는 이름과 한 줄 설명. 영어 이름·기술 설명은 개발자용 자리에 둔다. */
export const PLAIN: Record<ItemId, { title: string; line: string; color?: string }> = {
  "fintech-wallet": { title: "송금·잔액 앱", line: "잔액이 굴러가듯 바뀌고, 밀어서 송금해요.", color: "#3182F6" },
  "secure-onboarding": { title: "회원가입·인증", line: "약관 동의부터 비밀번호 만들기까지 가입 흐름 전체.", color: "#4E5968" },
  "social-discovery": { title: "소개·매칭 앱", line: "카드를 던져 좋아요, 서로 맞으면 축하 효과가 터져요.", color: "#F04452" },
  "delivery-status": { title: "배달 현황", line: "주문하면 라이더가 지도 위를 움직이고 도착을 알려요.", color: "#00A661" },
  "local-market": { title: "동네 중고거래", line: "상품을 밀어 찜하고, 사진을 두 손가락으로 확대해요.", color: "#FF7A1A" },
  "health-habit": { title: "건강·습관 기록", line: "습관을 켤 때마다 완료 링이 차오르고, 다 채우면 축하.", color: "#12B886" },
  "media-reader": { title: "음악 플레이어", line: "앨범을 누르면 그대로 커지고, 미니 플레이어가 떠올라요.", color: "#7C3AED" },
  "ai-assistant": { title: "AI 채팅 비서", line: "기다리는 동안 답 모양의 자리가 빛나고, 길게 눌러 복사.", color: "#191F28" },

  "rolling-counter": { title: "굴러가는 숫자", line: "금액이 바뀔 때 숫자가 한 자리씩 굴러가서 얼마나 변했는지 눈에 보여요." },
  "slide-to-act": { title: "밀어서 실행", line: "송금·결제처럼 중요한 버튼은 끝까지 밀어야 실행돼 실수를 막아요." },
  "snapping-sheet": { title: "끌어 올리는 시트", line: "아래에서 올라온 창을 손으로 끌면 알맞은 높이에 착 붙어요." },
  "collapsing-sliver-header": { title: "줄어드는 머리말", line: "목록을 올리면 큰 제목이 자연스럽게 작아지며 위에 붙어요." },
  "hero-card": { title: "커지며 열리는 카드", line: "카드를 누르면 그 자리에서 커져 상세 화면이 돼요. 어디서 왔는지 잃지 않아요." },
  "swipe-action-row": { title: "밀어서 지우기", line: "목록 한 줄을 옆으로 밀면 삭제·보관 버튼이 나와요." },
  "morphing-action-button": { title: "모양이 바뀌는 버튼", line: "누르면 버튼이 동그랗게 줄며 로딩, 끝나면 체크로 바뀌어요." },
  "spring-toggle": { title: "튕기는 스위치", line: "켜고 끌 때 스위치가 살짝 튕기며 딸깍 하는 느낌을 줘요." },
  "rubber-band-refresh": { title: "당겨서 새로고침", line: "목록을 끌어 내리면 고무줄처럼 늘어났다가 새로고침돼요." },
  "tactile-keypad": { title: "비밀번호 키패드", line: "숫자를 누를 때마다 톡, 틀리면 좌우로 흔들려요." },
  "haptic-slider": { title: "눈금 슬라이더", line: "값을 옮길 때 눈금마다 진동이 와서 손으로 세며 고를 수 있어요." },
  "scrubbing-chart": { title: "손가락으로 훑는 차트", line: "차트를 훑으면 그날의 값이 크게 떠요." },
  "confetti-burst": { title: "축하 효과", line: "목표를 달성하면 색종이가 터지며 크게 축하해요." },
  "swipe-card-deck": { title: "넘기는 카드 더미", line: "카드를 좌우로 던져 좋아요·패스를 골라요." },
  "context-menu": { title: "길게 눌러 메뉴", line: "길게 누르면 뒤가 흐려지며 메뉴가 떠올라요." },
  "floating-pill": { title: "떠 있는 알림 알약", line: "화면 위 작은 알약이 진행 상황을 보여 주고, 누르면 펼쳐져요." },
  "magnetic-fab": { title: "옮길 수 있는 둥근 버튼", line: "떠 있는 버튼을 끌어 놓으면 가까운 모서리에 자석처럼 붙어요." },
  "skeleton-shimmer": { title: "내용 모양 로딩", line: "불러오는 동안 빙글빙글 대신 내용 모양의 자리가 은은하게 빛나요." },
  "container-transform": { title: "그대로 커지는 화면", line: "검색창을 누르면 그 자리에서 커져 검색 화면이 돼요." },
  "sticky-tab-sync": { title: "따라오는 분류 탭", line: "목록을 내리면 위 탭이 지금 보는 분류로 저절로 바뀌어요." },
  "pinch-zoom": { title: "두 손가락 확대", line: "사진을 벌려 확대하고, 놓으면 부드럽게 제자리로 와요." },
  "scrollytelling-bento": { title: "스크롤 이야기 격자", line: "내릴수록 크기가 다른 칸이 차례로 나타나며 중요한 것이 먼저 보여요." },
  "parallax-card": { title: "깊이감 있는 카드", line: "스크롤하면 카드 속 그림이 다른 속도로 움직여 깊어 보여요." },
  "stacked-card-modal": { title: "겹쳐 열리는 창", line: "새 창이 올라오면 뒤 화면이 살짝 작아지며 뒤로 물러나요." },
};

export const plainName = (id: ItemId) => PLAIN[id]?.title || id;
