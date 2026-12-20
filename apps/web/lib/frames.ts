import type { ItemId } from "@/lib/catalog";

/**
 * 분야별 고유 화면 틀. 첫 탭이 이 화면으로 바뀐다. 없는 분야(돈)는 숫자 카드 + 목록 틀을 그대로 쓴다.
 * uses 는 오른쪽 목록에 보이는 기법: 모음에 있는 기법은 그 id, 이 화면에만 있는 기법은 [이름, 한 줄].
 */
export type Use = ItemId | [string, string];
export type Frame = { kind: string; dark?: boolean; top?: string; uses: Use[] };

const f = (kind: string, uses: Use[], o: { dark?: boolean; top?: string } = {}): Frame => ({ kind, uses, ...o });

export const FRAMES: Record<string, Frame> = {
  /* 이동·집·장소 */
  지도: f("places", ["snapping-sheet", "filter-chips", "pinch-zoom"]),
  "집 구하기": f("homes", [["묶음 핀 펼치기", "동네를 누르면 묶여 있던 숫자가 매물 가격 핀으로 흩어져요."], "filter-chips", "snapping-sheet"]),
  여행: f("trip", [["핀과 카드가 함께", "카드를 넘기면 지도가 그 장소로 가고, 핀을 누르면 카드가 따라와요."], "snap-carousel", "sticky-tab-sync"]),
  이동: f("ride", ["drag-pin", "rolling-counter", "live-tracker"]),
  대중교통: f("transit", ["gooey-segmented", ["길 선 그리기", "길을 바꾸면 지도 위 선이 처음부터 다시 그려져요."], "snapping-sheet"]),
  날씨: f("weather", [["시간 따라 바뀌는 하늘", "시간대 곡선을 훑으면 배경 하늘색이 그 시간으로 바뀌어요."], "scrubbing-chart", "rubber-band-refresh"], { top: "#4A90D9" }),
  자동차: f("scan", ["scan-frame", ["찾은 뒤 카드로", "번호판을 찾으면 그 자리에서 정보 카드가 올라와요."], "expandable-tile"], { dark: true, top: "#000" }),
  집안일: f("booking", [["날짜 칩 고르기", "날짜 칩을 누르면 그날 비는 시간만 남아요."], "step-wizard", "live-tracker"]),
  인테리어: f("hotspot", [["사진 속 + 표시", "사진의 + 를 누르면 그 물건 정보가 아래에서 올라와요."], "hold-compare", "pinch-zoom"]),

  /* 쇼핑·거래 */
  장보기: f("grocery", [["떠 있는 장바구니", "담을 때마다 아래 막대의 개수와 금액이 통통 바뀌어요."], "haptic-slider", ["마감 시간", "주문 마감까지 남은 시간이 막대 위에서 줄어들어요."]]),
  쇼핑: f("shop", ["snap-carousel", ["옵션 시트", "사이즈를 고르는 창이 아래에서 올라와요."], "slide-to-act"]),
  중고거래: f("market", [["물건을 위에 둔 대화", "대화방 맨 위에 물건 카드가 붙어 있어요."], "slide-to-act", "context-menu"]),
  패션: f("fashion", [["코디 사진에서 상품으로", "사진 속 옷의 점을 누르면 그 상품이 바로 떠요."], ["크기 비교", "내 옷과 겹쳐 보며 사이즈를 비교해요."], "snap-carousel"]),
  뷰티: f("beauty", ["hold-compare", ["색 바꿔 보기", "색 동그라미를 누르면 사진 속 색이 바로 바뀌어요."], "filter-chips"]),
  선물: f("gift", ["flip-card", ["메시지 카드 고르기", "카드를 넘겨 고르고, 뒤집어 메시지를 써요."], "confetti-burst"]),

  /* 먹기 */
  주문: f("order", ["sticky-tab-sync", ["옵션 시트", "메뉴를 누르면 옵션 창이 올라오고 담은 수가 아래 막대에 쌓여요."], "live-tracker"]),
  요리: f("cooking", [["단계 카드 넘기기", "조리 단계를 한 장씩 넘기며 봐요."], "progress-ring", ["단계별 타이머", "타이머가 끝나면 진동으로 알려요."]]),
  맛집: f("waitlist", ["value-flash", ["줄어드는 대기 번호", "내 앞 대기 팀 수가 실시간으로 줄어들어요."], "wheel-picker"]),
  식단: f("diet", ["progress-ring", ["한 번에 기록", "음식을 누르면 영양 게이지가 바로 차올라요."], "undo-snackbar"]),

  /* 건강·운동 */
  건강: f("health", ["progress-ring", "scrubbing-chart", "rolling-counter"]),
  "약 챙기기": f("pills", [["눌러서 먹었어요", "약을 누르면 체크가 튀어 오르고 진동해요."], "undo-snackbar", "progress-ring"]),
  운동: f("workout", [["큰 타이머", "쉬는 시간이 큰 숫자와 링으로 줄어들어요."], ["밀어서 세트 끝", "세트 줄을 밀면 끝난 표시가 되고 쉬는 시간이 시작돼요."], "haptic-slider"]),
  골프: f("golf", [["큰 다이얼", "한 손으로 다이얼을 돌려 타수를 적어요. 눈금마다 진동해요."], "snap-carousel", "rolling-counter"]),
  "명상·수면": f("sleep", ["breathing-circle", ["천천히 바뀌는 하늘", "숨쉬는 동안 배경 색이 아주 천천히 바뀌어요."], "haptic-slider"], { dark: true, top: "#0B1026" }),
  아웃도어: f("trail", [["그래프와 지도 함께", "높이 그래프를 훑으면 지도 위 표시가 길을 따라 움직여요."], "scrubbing-chart", "slide-to-act"]),

  /* 콘텐츠·취미 */
  독서: f("book", [["표지에서 커지며 열기", "책 표지를 누르면 그 자리에서 커지며 읽는 화면이 돼요."], "page-turn", "reorder-list"]),
  뉴스: f("news", ["swipe-card-deck", ["이모지 반응", "기사에 이모지를 누르면 위로 떠오르며 수가 올라가요."], "skeleton-shimmer"]),
  게임: f("game", [["보상 상자", "상자를 누르면 흔들리다 열리며 조각이 터져요."], ["통통 튀는 버튼", "누르면 눌렸다가 튀어 오르는 버튼이에요."], "confetti-burst"], { dark: true, top: "#1E1B4B" }),
  "승부 예측": f("match", ["value-flash", ["골 들어간 순간", "점수가 바뀌면 그 칸이 번쩍이고 진동해요."], "confetti-burst"], { dark: true, top: "#0B1F14" }),
  팬덤: f("fandom", ["floating-hearts", "gooey-segmented", "double-tap-like"], { dark: true, top: "#000" }),
  음악: f("music", ["mini-player", "double-tap-like", "reorder-list"], { dark: true, top: "#121212" }),
  영상: f("video", ["mini-player", ["끌어서 작게", "보던 영상을 아래로 끌면 작은 창이 되어 둘러보는 동안 계속 나와요."], "skeleton-shimmer"], { dark: true, top: "#0F0F0F" }),
  웹툰: f("toon", [["세로로 내려 보기", "컷을 세로로 내려 보면 위 막대가 숨었다 나타나요."], ["다음 화로 이어지기", "마지막 컷에서 더 당기면 다음 화가 열려요."], "double-tap-like"]),
  공연: f("seats", ["pinch-zoom", ["남은 자리 색", "등급 칩을 누르면 그 등급의 빈자리만 색으로 남아요."], ["대기 순서", "대기 순서 게이지가 줄어들다 내 차례에 진동해요."]], { dark: true, top: "#111" }),
  사진: f("photo", ["hold-compare", ["필터 줄", "필터를 옆으로 넘기면 사진이 바로 바뀌어요."], "pinch-zoom"], { dark: true, top: "#000" }),
  악기: f("piano", [["치는 대로 색", "건반을 맞게 누르면 음표가 초록, 틀리면 빨강으로 바뀌어요."], ["건반 진동", "누를 때마다 짧게 진동해요."], "progress-ring"], { dark: true, top: "#111827" }),
  "그림·글쓰기": f("draw", [["두 손가락으로 되돌리기", "두 손가락으로 톡 치면 마지막 획이 사라져요."], "pinch-zoom", "undo-snackbar"]),
  식물: f("scan", ["scan-frame", ["찾은 뒤 도감 카드", "식물을 찾으면 도감 카드가 아래에서 올라와요."], "container-transform"], { dark: true, top: "#000" }),
  운세: f("tarot", ["fan-card-stack", "flip-card", ["한 장씩 풀이", "고른 카드를 뒤집으면 풀이가 한 글자씩 나와요."]], { dark: true, top: "#1A1033" }),

  /* 사람·소통 */
  채팅: f("chat", [["밀어서 답장", "말풍선을 옆으로 밀면 그 말에 답장을 달 수 있어요."], ["길게 눌러 반응", "말풍선을 꾹 누르면 반응 이모지가 떠요."], "rubber-band-refresh"]),
  모임: f("club", ["snap-carousel", ["가입하면 바로 대화방", "가입 버튼을 누르면 카드가 커지며 대화방으로 들어가요."], "morphing-action-button"]),
  "설문·투표": f("survey", ["step-wizard", ["결과 막대", "투표하면 막대가 차오르며 결과가 보여요."], "progress-ring"]),
  데이팅: f("dating", ["swipe-card-deck", ["서로 좋아요 축하", "서로 좋아하면 화면 가득 축하가 터져요."], "expandable-tile"]),
  기부: f("donate", [["눌러서 채우기", "누를 때마다 게이지가 조금씩 차고, 다 차면 축하해요."], "rolling-counter", "confetti-burst"]),

  /* 일·공부 */
  "할 일": f("todo", [["튀는 체크", "체크를 누르면 동그라미가 튀며 줄이 그어져요."], "swipe-action-row", "undo-snackbar"]),
  일정: f("calendar", [["끌어서 시간 옮기기", "일정 블록을 위아래로 끌면 15분 단위로 붙으며 진동해요."], ["달 ↔ 주 보기", "달력을 접으면 한 주 보기로 부드럽게 바뀌어요."], "context-menu"]),
  근태: f("clock", ["slide-to-act", ["바로 바뀌는 상태", "출근하면 시계 링과 상태가 그 자리에서 바뀌어요."], "progress-ring"]),
  취업: f("jobs", ["swipe-card-deck", ["한 번에 지원", "지원 버튼이 변하며 지원 완료로 바뀌어요."], "live-tracker"]),
  "학교·학원": f("school", [["눌러서 확인", "알림장을 누르면 확인 도장이 찍혀요."], "snap-carousel", "expandable-tile"]),
  "AI 비서": f("ai", ["streaming-text", ["길게 눌러 다시 쓰기", "답을 꾹 누르면 다시 쓰기·복사 메뉴가 떠요."], "skeleton-shimmer"]),
  번역: f("scan", ["scan-frame", "streaming-text", ["찾은 글자 위에 번역", "틀 안 글을 찾으면 그 자리에 번역이 덮여요."]], { dark: true, top: "#000" }),
  공부: f("lesson", [["연속 학습 불꽃", "매일 하면 불꽃이 커지고, 오늘 끝내면 불이 붙어요."], ["틀리면 흔들림", "틀린 답을 고르면 문제 카드가 좌우로 흔들리고 진동해요."], ["연속 정답 진동", "연속으로 맞히면 콤보 수와 진동이 점점 세져요."]]),

  /* 생활·가족 */
  예약: f("booking", ["wheel-picker", ["시간 칩", "시간 칩을 누르면 확정 버튼이 바로 살아나요."], "step-wizard"]),
  육아: f("baby", [["큰 기록 버튼", "수유·잠·기저귀를 한 번 눌러 기록하고 시간이 바로 흘러요."], "progress-ring", "undo-snackbar"]),
  돌봄: f("care", ["live-tracker", ["오늘 돌봄 일지", "돌봄 선생님이 남긴 기록이 시간 순으로 쌓여요."], "double-tap-like"]),
  일기: f("diary", [["기분 고르기", "얼굴을 누르면 오늘 배경색이 그 기분으로 바뀌어요."], ["달력에 남는 기분", "쓴 날은 달력에 그날 기분 색이 칠해져요."], "streaming-text"]),
  반려동물: f("pet", [["아이 사진 머리", "아이 사진이 위에 크게 있고 내리면 작아져요."], "progress-ring", "reorder-list"]),
};
