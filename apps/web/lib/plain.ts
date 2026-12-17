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
  "morphing-action-button": { title: "변하는 버튼", line: "누르면 버튼이 동그랗게 줄며 로딩, 끝나면 체크로 바뀌어요." },
  "spring-toggle": { title: "튕기는 스위치", line: "켜고 끌 때 스위치가 살짝 튕기며 딸깍 하는 느낌을 줘요." },
  "rubber-band-refresh": { title: "당겨서 새로고침", line: "목록을 끌어 내리면 고무줄처럼 늘어났다가 새로고침돼요." },
  "tactile-keypad": { title: "비밀번호 키패드", line: "숫자를 누를 때마다 톡, 틀리면 좌우로 흔들려요." },
  "haptic-slider": { title: "눈금 슬라이더", line: "값을 옮길 때 눈금마다 진동이 와서 손으로 세며 고를 수 있어요." },
  "scrubbing-chart": { title: "훑는 차트", line: "차트를 훑으면 그날의 값이 크게 떠요." },
  "confetti-burst": { title: "축하 효과", line: "목표를 달성하면 색종이가 터지며 크게 축하해요." },
  "swipe-card-deck": { title: "넘기는 카드 더미", line: "카드를 좌우로 던져 좋아요·패스를 골라요." },
  "context-menu": { title: "길게 눌러 메뉴", line: "길게 누르면 뒤가 흐려지며 메뉴가 떠올라요." },
  "floating-pill": { title: "알림 알약", line: "화면 위 작은 알약이 진행 상황을 보여 주고, 누르면 펼쳐져요." },
  "magnetic-fab": { title: "떠다니는 버튼", line: "떠 있는 버튼을 끌어 놓으면 가까운 모서리에 자석처럼 붙어요." },
  "skeleton-shimmer": { title: "내용 모양 로딩", line: "불러오는 동안 빙글빙글 대신 내용 모양의 자리가 은은하게 빛나요." },
  "container-transform": { title: "그대로 커지는 화면", line: "검색창을 누르면 그 자리에서 커져 검색 화면이 돼요." },
  "sticky-tab-sync": { title: "따라오는 분류 탭", line: "목록을 내리면 위 탭이 지금 보는 분류로 저절로 바뀌어요." },
  "pinch-zoom": { title: "두 손가락 확대", line: "사진을 벌려 확대하고, 놓으면 부드럽게 제자리로 와요." },
  "scrollytelling-bento": { title: "스크롤 이야기 격자", line: "내릴수록 크기가 다른 칸이 차례로 나타나며 중요한 것이 먼저 보여요." },
  "parallax-card": { title: "깊이감 있는 카드", line: "스크롤하면 카드 속 그림이 다른 속도로 움직여 깊어 보여요." },
  "stacked-card-modal": { title: "겹쳐 열리는 창", line: "새 창이 올라오면 뒤 화면이 살짝 작아지며 뒤로 물러나요." },
  "reorder-list": { title: "순서 바꾸기", line: "줄 오른쪽 손잡이를 잡고 끌면 다른 줄이 비켜서고, 놓으면 그 자리에 들어가요." },
  "undo-snackbar": { title: "되돌리기", line: "실수로 지워도 괜찮아요. 잠깐 뜨는 알림에서 되돌리기를 누르면 제자리로 와요." },
  "expandable-tile": { title: "펼치고 접기", line: "누르면 그 자리에서 내용이 펼쳐지고, 다시 누르면 접혀요." },
  "shake-field": { title: "빈칸 알림", line: "빠뜨리거나 잘못 적으면 칸이 흔들리며 무엇을 고칠지 알려 줘요." },
  "snap-carousel": { title: "넘기는 사진", line: "사진을 옆으로 밀면 한 장씩 착착 넘어가고, 다음 장이 살짝 보여요." },
  "filter-chips": { title: "필터 버튼", line: "보고 싶은 것만 눌러 켜면 목록이 바로 추려져요. 여러 개를 함께 켤 수도 있어요." },
  "wheel-picker": { title: "날짜·시간 바퀴", line: "바퀴를 위아래로 돌려 골라요. 휙 던지면 돌다가 한 칸에 딱 멈춰요." },
  "double-tap-like": { title: "두 번 눌러 좋아요", line: "사진을 톡톡 두 번 누르면 누른 자리에서 하트가 튀어 올라요." },
  "coach-mark": { title: "안내 말풍선", line: "처음 켠 사람에게 어디를 누르면 되는지 한 곳씩 비추며 알려 줘요." },
  "onboarding-intro": { title: "소개 화면", line: "앱을 처음 켜면 무엇을 하는 앱인지 몇 장으로 보여 주고 시작해요." },
  "gooey-segmented": { title: "끈적한 선택 탭", line: "탭을 바꾸면 선택 표시가 젤리처럼 늘어나며 따라와요." },
  "fan-card-stack": { title: "부채꼴 카드 고르기", line: "겹쳐 쌓인 카드를 누르면 부채꼴로 펼쳐져 하나를 골라요." },
};

export const plainName = (id: ItemId) => PLAIN[id]?.title || id;

/** 예시 앱을 보다가 '이런 앱으로 시작하기'를 누르면 AI 디렉터에 채워 줄 아이디어 */
export const KIT_IDEA: Partial<Record<ItemId, string>> = {
  "fintech-wallet": "잔액과 최근 내역을 보고, 친구에게 돈을 보내는 송금 지갑 앱.\n브랜드 컬러는 파란색 #3182F6",
  "secure-onboarding": "가입부터 본인 확인까지 쉽게 안내하는 계정 관리 앱. 보안 설정과 알림을 한곳에서 바꿔요.\n브랜드 컬러는 진한 회색 #4E5968",
  "social-discovery": "취향이 맞는 사람과 채팅하는 소개 매칭 앱. 마음에 들면 좋아요를 눌러요.\n브랜드 컬러는 빨간색 #F04452",
  "delivery-status": "동네 맛집 음식을 주문하고, 배달이 어디쯤 왔는지 확인하는 배달 앱.\n브랜드 컬러는 초록색 #00A661",
  "local-market": "동네 이웃끼리 안 쓰는 물건을 사고파는 중고거래 앱. 채팅으로 거래를 약속해요.\n브랜드 컬러는 주황색 #FF7A1A",
  "health-habit": "물 마시기, 운동 같은 습관을 매일 체크하는 건강 기록 앱.\n브랜드 컬러는 초록색 #12B886",
  "media-reader": "좋아하는 음악을 듣고, 재생 목록을 저장하는 음악 플레이어 앱.\n브랜드 컬러는 보라색 #7C3AED",
  "ai-assistant": "궁금한 것을 물어보면 답해 주고, 지난 대화를 모아 보는 AI 채팅 비서 앱.\n브랜드 컬러는 검은색 #191F28",
};
