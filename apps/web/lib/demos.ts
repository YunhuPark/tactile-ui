import type { Demo, Driver } from "@/lib/demo";
import { FRAMES } from "@/lib/frames";
import { motionTabs, type AppSpec, type ShellMotion } from "@/lib/generated/scaffold";

/**
 * 기법마다 하나씩 있는 시연 대본. 폰 화면을 처음 상태로 다시 켠 다음 돌린다.
 * FRAME: 분야 고유 화면(첫 탭) — 화면 종류 → 기법 이름(lib/frames.ts 의 uses 와 같은 이름)
 * SHELL: 나머지 화면 — 고른 움직임
 */
type At = [number, number];

const pull = (part: string) => (d: Driver) => d.drag(part, 0, 210, { at: [0.5, 0.12], ms: 900, rest: 400 }, 1700);
const slide = (d: Driver) => d.drag("@SlideToAct", 330, 0, { at: [0.08, 0.5], ms: 800, rest: 200 }, 1500);
const steer = (d: Driver) =>
  d.trace(
    "css:[data-part=HapticSlider] [role=slider]",
    [
      [0.2, 0.5],
      [0.85, 0.5],
      [0.5, 0.5],
    ],
    1900,
  );
const flingLeft =
  (sel: string, dx = -230, n = 2, at: At = [0.75, 0.4]) =>
  async (d: Driver) => {
    for (let i = 0; i < n; i++) await d.drag(sel, dx, 0, { at, ms: 420, rest: 0 }, 900);
  };
const toss = async (d: Driver) => {
  await d.drag("@SwipeCardDeck", 240, -20, { at: [0.45, 0.4], ms: 520, rest: 0 }, 1000);
  await d.drag("@SwipeCardDeck", -240, -20, { at: [0.55, 0.4], ms: 520, rest: 0 }, 900);
};
const reorder = (dy: number) => (d: Driver) => d.drag("순서 바꾸기#0", 0, dy, { hold: 380, ms: 900, rest: 300 }, 1000);
const compare = async (d: Driver) => {
  await d.hold("@HoldCompare", 1300, [0.35, 0.45], 600);
  await d.hold("@HoldCompare", 1000, [0.35, 0.45], 500);
};
const zoomBy = async (d: Driver) => {
  await d.pinch("@PinchZoom", 2.4, 500);
  // 누르고 있으면 원본이 보이는 사진에서는 한 손가락으로 끌지 않는다
  if (!d.find("@HoldCompare")) await d.drag("@PinchZoom", -110, -70, { at: [0.6, 0.6], ms: 600 }, 500);
  await d.pinch("@PinchZoom", 0.4, 700);
};
/** 손잡이를 잡고 시트를 올렸다 내리기 */
const sheet =
  (...steps: number[]) =>
  async (d: Driver) => {
    for (const dy of steps) await d.drag("css:[role=region] > div:first-child", 0, dy, { at: [0.5, 0.2], ms: 700 }, 850);
  };
const wheel = (d: Driver) => d.drag("@WheelPicker", 0, -90, { ms: 500, rest: 0 }, 1300);
/** 다이얼 돌리기: 가운데를 도는 점들(각도, 0 = 오른쪽) */
const arc = (from: number, sweep: number): At[] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = ((from + (sweep * i) / 12) * Math.PI) / 180;
    return [0.5 + 0.36 * Math.cos(a), 0.5 + 0.36 * Math.sin(a)];
  });
const keys = async (d: Driver, song: string) => {
  for (const k of song) await d.tap(`css:button[aria-label="${k}"]`, [0.5, 0.75], 220);
  await d.wait(500);
};
const scribble = async (d: Driver) => {
  await d.trace(
    "그림판",
    [
      [0.25, 0.4],
      [0.4, 0.25],
      [0.55, 0.42],
      [0.75, 0.3],
    ],
    900,
    350,
  );
  await d.tap("색 2", undefined, 250);
  await d.trace(
    "그림판",
    [
      [0.3, 0.6],
      [0.5, 0.7],
      [0.7, 0.58],
    ],
    700,
    450,
  );
};
const vote = async (d: Driver) => {
  await d.need("@StepWizard");
  for (let i = 0; i < 6 && !d.find("@ProgressRing"); i++) await d.tap("css:[data-part=StepWizard] button#1", undefined, 900);
  await d.wait(1400);
};
const jot = async (d: Driver) => {
  await d.tap('css:button[aria-label="아주 좋음"]', undefined, 700);
  await d.type("css:textarea, input", "공원에서 산책했다", 300);
  await d.tap("저장하기", undefined, 900);
};
/** 예약: 하나 고르고, 날짜와 시간까지 */
const book = async (d: Driver) => {
  await d.tap("css:.overflow-y-auto button", undefined, 800);
  await d.tap("css:[data-part=DateChips] button#1", undefined, 700);
  await d.tap("css:[data-part=TimeChips] button:not(:disabled)#1", undefined, 900);
};
const optionPick = async (d: Driver) => {
  await d.tap("구매하기", undefined, 1100);
  await d.tap("css:[role=dialog] button#1", undefined, 800);
};
const waitInLine = (ms: number) => async (d: Driver) => {
  await d.tap("줄 서기", undefined, 900);
  await d.show("@ValueFlash", ms);
};
const cookTimer = async (d: Driver) => {
  await d.need("@StepCards");
  for (let i = 0; i < 3 && !d.find("@ProgressRing"); i++) await d.drag("@StepCards", -270, 0, { at: [0.85, 0.5] }, 900);
  await d.tap("시작", undefined, 400);
  await d.show("@ProgressRing", 3200);
};

const FRAME: Record<string, Record<string, Demo>> = {
  /* ── 이동·집·장소 ── */
  places: {
    "snapping-sheet": sheet(-230, -330, 560),
    "filter-chips": async (d) => {
      await d.tap("css:[data-part=FilterChips] button#1", undefined, 1200);
      await d.tap("css:[data-part=FilterChips] button#0", undefined, 1200);
      await d.tap("css:[data-part=FilterChips] button#1", undefined, 900);
    },
    "pinch-zoom": async (d) => {
      await d.tap("확대", undefined, 800);
      await d.tap("확대", undefined, 900);
      await d.drag("css:[aria-label=지도]", -120, 60, { at: [0.6, 0.35] }, 600);
      await d.tap("축소", undefined, 900);
    },
  },
  homes: {
    "묶음 핀 펼치기": (d) => d.tap("css:[data-part=Clustering] .rounded-full", undefined, 2200),
    "filter-chips": async (d) => {
      await d.tap("css:[data-part=FilterChips] button#0", undefined, 1300);
      await d.tap("css:[data-part=FilterChips] button#1", undefined, 1300);
    },
    "snapping-sheet": sheet(-240, -300, 540),
  },
  trip: {
    "핀과 카드가 함께": async (d) => {
      await d.drag("@SnapCarousel", -240, 0, { at: [0.75, 0.4] }, 1400);
      await d.drag("@SnapCarousel", -240, 0, { at: [0.75, 0.4] }, 1400);
    },
    "snap-carousel": flingLeft("@SnapCarousel", -240, 3),
    "sticky-tab-sync": async (d) => {
      await d.tap("css:[data-part=StickyTabSync] button#1", undefined, 1300);
      await d.tap("css:[data-part=StickyTabSync] button#2", undefined, 1300);
    },
  },
  ride: {
    "drag-pin": async (d) => {
      await d.drag("css:[aria-label=지도]", -120, 90, { at: [0.65, 0.3], ms: 900, rest: 300 }, 1300);
      await d.drag("css:[aria-label=지도]", 100, -60, { at: [0.35, 0.4], ms: 800, rest: 300 }, 1000);
    },
    "rolling-counter": async (d) => {
      await d.drag("css:[aria-label=지도]", -140, 120, { at: [0.7, 0.3], ms: 800 }, 300);
      await d.show("일반3분", 1100);
      await d.drag("css:[aria-label=지도]", 160, -90, { at: [0.3, 0.42], ms: 800 }, 900);
    },
    "live-tracker": async (d) => {
      await d.tap("일반 부르기", undefined, 1900);
      await d.show("@LiveTracker", 5200);
    },
  },
  transit: {
    "gooey-segmented": async (d) => {
      await d.tap("최소 환승", undefined, 1200);
      await d.tap("덜 걷기", undefined, 1200);
      await d.tap("최단 시간", undefined, 900);
    },
    "길 선 그리기": async (d) => {
      await d.tap("최소 환승", undefined, 1800);
      await d.tap("덜 걷기", undefined, 1800);
    },
    "snapping-sheet": sheet(-260, 420),
  },
  weather: {
    "시간 따라 바뀌는 하늘": (d) =>
      d.trace(
        "css:[role=slider][aria-label=시간]",
        [
          [0.15, 0.5],
          [0.95, 0.5],
          [0.4, 0.5],
        ],
        3600,
        900,
      ),
    "scrubbing-chart": (d) =>
      d.trace(
        "css:[role=slider][aria-label=시간]",
        [
          [0.3, 0.5],
          [0.7, 0.5],
          [0.2, 0.5],
        ],
        2600,
        900,
      ),
    "rubber-band-refresh": pull("css:.overflow-y-auto"),
  },
  scan: {
    "scan-frame": async (d) => {
      await d.show("@ScanFrame", 1000);
      await d.tap("찍기", undefined, 2600);
    },
    "찾은 뒤 카드로": (d) => d.tap("찍기", undefined, 2800),
    "expandable-tile": async (d) => {
      await d.tap("찍기", undefined, 2500);
      await d.tap("정비 기록", undefined, 1600);
    },
    "찾은 뒤 도감 카드": (d) => d.tap("찍기", undefined, 2800),
    "container-transform": async (d) => {
      await d.tap("찍기", undefined, 2500);
      await d.tap("css:[data-part=ContainerTransform] button", undefined, 2000);
    },
    "streaming-text": async (d) => {
      await d.tap("찍기", undefined, 1900);
      await d.show("@StreamingText", 2600);
    },
    "찾은 글자 위에 번역": (d) => d.tap("찍기", undefined, 3000),
  },
  booking: {
    "날짜 칩 고르기": async (d) => {
      await d.tap("css:.overflow-y-auto button", undefined, 900);
      await d.tap("css:[data-part=DateChips] button#2", undefined, 1200);
      await d.tap("css:[data-part=DateChips] button#3", undefined, 1200);
    },
    "step-wizard": book,
    "live-tracker": async (d) => {
      await book(d);
      await d.tap("예약하기", undefined, 900);
      await d.show("@LiveTracker", 3800);
    },
    "wheel-picker": async (d) => {
      await d.tap("css:.overflow-y-auto button", undefined, 900);
      await wheel(d);
      await wheel(d);
    },
    "시간 칩": async (d) => {
      await book(d);
      await d.tap("css:[data-part=TimeChips] button:not(:disabled)#2", undefined, 900);
      await d.show("예약하기", 1200);
    },
  },
  hotspot: {
    "사진 속 + 표시": (d) => d.tap("모듈 소파", undefined, 2200),
    "hold-compare": compare,
    "pinch-zoom": zoomBy,
  },

  /* ── 쇼핑·거래 ── */
  grocery: {
    "떠 있는 장바구니": async (d) => {
      await d.tap("유기농 바나나 담기", undefined, 700);
      await d.tap("더하기", undefined, 500);
      await d.tap("더하기", undefined, 700);
      await d.tap("무항생제 달걀 담기", undefined, 700);
      await d.show("@FloatingCart", 1300);
    },
    "haptic-slider": steer,
    "마감 시간": async (d) => {
      await d.tap("유기농 바나나 담기", undefined, 900);
      await d.show("@FloatingCart", 3400);
    },
  },
  shop: {
    "snap-carousel": flingLeft("@SnapCarousel"),
    "옵션 시트": async (d) => {
      await optionPick(d);
      await d.tap("css:[role=dialog] button#2", undefined, 1000);
    },
    "slide-to-act": async (d) => {
      await optionPick(d);
      await slide(d);
    },
  },
  market: {
    "물건을 위에 둔 대화": (d) => d.show("@PinnedItem", 2600),
    "slide-to-act": slide,
    "context-menu": async (d) => {
      await d.hold("받은 말#0", 800, [0.3, 0.5], 900);
      await d.tap("css:button[aria-label$=' 반응']#1", undefined, 1400);
    },
  },
  fashion: {
    "코디 사진에서 상품으로": (d) => d.tap("오버핏 셔츠 보기", undefined, 2100),
    "크기 비교": async (d) => {
      await d.tap("와이드 슬랙스 보기", undefined, 1200);
      await d.tap("css:[data-part=SizeCompare] button#0", undefined, 1000);
      await d.tap("css:[data-part=SizeCompare] button#last", undefined, 1300);
    },
    "snap-carousel": flingLeft("@SnapCarousel", -200, 2),
  },
  beauty: {
    "hold-compare": compare,
    "색 바꿔 보기": async (d) => {
      await d.tap("체리", undefined, 1000);
      await d.tap("플럼", undefined, 1000);
      await d.tap("코랄", undefined, 1000);
    },
    "filter-chips": async (d) => {
      await d.tap("블러셔", undefined, 1200);
      await d.tap("섀도", undefined, 1200);
      await d.tap("css:[data-part=FilterChips] button#0", undefined, 900);
    },
  },
  gift: {
    "flip-card": async (d) => {
      await d.tap("css:[data-part=FlipCard] [aria-label*=뒤집기]", [0.5, 0.35], 1500);
      await d.tap("css:[data-part=FlipCard] [aria-label*=뒤집기]", [0.5, 0.94], 1200);
    },
    "메시지 카드 고르기": async (d) => {
      await d.tap("🌻", undefined, 1000);
      await d.tap("🎉", undefined, 1000);
      await d.tap("css:[data-part=FlipCard] [aria-label*=뒤집기]", [0.5, 0.35], 1500);
    },
    "confetti-burst": (d) => d.tap("선물하기", undefined, 2600),
  },

  /* ── 먹기 ── */
  order: {
    "sticky-tab-sync": async (d) => {
      await d.scroll("css:.overflow-y-auto", 420, 1700, 900);
      await d.tap("css:[data-part=StickyTabSync] button#last", undefined, 1300);
      await d.tap("css:[data-part=StickyTabSync] button#0", undefined, 1200);
    },
    "옵션 시트": async (d) => {
      await d.tap("바삭 치킨 반반", undefined, 1100);
      await d.tap("더하기", undefined, 600);
      await d.tap("css:[role=dialog] button#last", undefined, 1500);
    },
    "live-tracker": async (d) => {
      await d.tap("바삭 치킨 반반", undefined, 900);
      await d.tap("css:[role=dialog] button#last", undefined, 1200);
      await d.tap("주문하기", undefined, 900);
      await d.show("@LiveTracker", 5400);
    },
  },
  cooking: {
    "단계 카드 넘기기": async (d) => {
      await d.drag("@StepCards", -270, 0, { at: [0.85, 0.5] }, 1100);
      await d.drag("@StepCards", -270, 0, { at: [0.85, 0.5] }, 1100);
    },
    "progress-ring": cookTimer,
    "단계별 타이머": cookTimer,
  },
  waitlist: {
    "wheel-picker": async (d) => {
      await wheel(d);
      await d.drag("@WheelPicker", 0, 60, { ms: 500, rest: 0 }, 1000);
    },
    "value-flash": waitInLine(5000),
    "줄어드는 대기 번호": waitInLine(6500),
  },
  diet: {
    "progress-ring": async (d) => {
      await d.tap("현미밥", undefined, 900);
      await d.tap("닭가슴살", undefined, 900);
      await d.tap("바나나", undefined, 1100);
    },
    "한 번에 기록": async (d) => {
      await d.tap("현미밥", undefined, 1100);
      await d.tap("샐러드", undefined, 1200);
    },
    "undo-snackbar": async (d) => {
      await d.tap("라떼", undefined, 1200);
      await d.tap("되돌리기", undefined, 1400);
    },
  },

  /* ── 건강·운동 ── */
  health: {
    "progress-ring": (d) => d.show("@ProgressRing", 2400),
    "scrubbing-chart": (d) =>
      d.trace(
        "이번 주 걸음",
        [
          [0.08, 0.5],
          [0.92, 0.5],
          [0.4, 0.5],
        ],
        2800,
      ),
    "rolling-counter": (d) =>
      d.trace(
        "이번 주 걸음",
        [
          [0.1, 0.5],
          [0.5, 0.5],
          [0.9, 0.5],
        ],
        2400,
        1000,
      ),
  },
  pills: {
    "눌러서 먹었어요": async (d) => {
      await d.tap("비타민 D", undefined, 1000);
      await d.tap("유산균", undefined, 1000);
    },
    "undo-snackbar": async (d) => {
      await d.tap("비타민 D", undefined, 1200);
      await d.tap("되돌리기", undefined, 1300);
    },
    "progress-ring": async (d) => {
      await d.tap("비타민 D", undefined, 700);
      await d.tap("유산균", undefined, 700);
      await d.show("@ProgressRing", 1300);
    },
  },
  workout: {
    "큰 타이머": async (d) => {
      await d.drag("2세트", 290, 0, { at: [0.12, 0.5], ms: 600 }, 700);
      await d.show("@BigTimer", 3200);
    },
    "밀어서 세트 끝": async (d) => {
      await d.drag("2세트", 290, 0, { at: [0.12, 0.5], ms: 600 }, 1100);
      await d.drag("3세트", 290, 0, { at: [0.12, 0.5], ms: 600 }, 1000);
    },
    "haptic-slider": steer,
  },
  golf: {
    "큰 다이얼": (d) => d.trace("css:[aria-label^=타수]", arc(-90, 250), 2600),
    "snap-carousel": async (d) => {
      await d.drag("@SnapCarousel", -190, 0, { at: [0.8, 0.5] }, 900);
      await d.tap("css:[data-part=SnapCarousel] button#5", undefined, 1100);
      await d.tap("css:[data-part=SnapCarousel] button#6", undefined, 900);
    },
    "rolling-counter": (d) => d.trace("css:[aria-label^=타수]", arc(-90, 200), 2200, 1200),
  },
  sleep: {
    "breathing-circle": async (d) => {
      await d.tap("분 시작", undefined, 400);
      await d.show("@BreathingCircle", 6200);
    },
    "천천히 바뀌는 하늘": (d) => d.tap("분 시작", undefined, 7000),
    "haptic-slider": steer,
  },
  trail: {
    "그래프와 지도 함께": (d) =>
      d.trace(
        "높이 그래프",
        [
          [0.05, 0.5],
          [0.95, 0.5],
          [0.35, 0.5],
        ],
        3200,
      ),
    "scrubbing-chart": (d) =>
      d.trace(
        "높이 그래프",
        [
          [0.1, 0.5],
          [0.8, 0.5],
        ],
        2400,
      ),
    "slide-to-act": async (d) => {
      await slide(d);
      await d.wait(1200);
    },
  },

  /* ── 콘텐츠·취미 ── */
  book: {
    "표지에서 커지며 열기": async (d) => {
      await d.tap("달빛 정원", undefined, 1500);
      await d.tap("닫기", undefined, 1200);
    },
    "page-turn": async (d) => {
      await d.tap("달빛 정원", undefined, 1300);
      await d.drag("@PageTurn", -250, 0, { at: [0.6, 0.7], ms: 700 }, 1000);
      await d.tap("다음 장", undefined, 1100);
      await d.tap("앞 장", undefined, 1000);
    },
  },
  news: {
    "swipe-card-deck": toss,
    "이모지 반응": async (d) => {
      await d.need("@SwipeCardDeck");
      await d.tap("👍", undefined, 400);
      await d.tap("👍", undefined, 400);
      await d.tap("😮", undefined, 1000);
    },
    "skeleton-shimmer": (d) => d.wait(1400),
  },
  game: {
    "보상 상자": (d) => d.tap("보상 상자 열기", undefined, 3000),
    "통통 튀는 버튼": async (d) => {
      await d.tap("상점", undefined, 1100);
      await d.tap("가방", undefined, 1100);
      await d.tap("친구", undefined, 1100);
    },
    "confetti-burst": (d) => d.tap("보상 상자 열기", undefined, 3000),
  },
  match: {
    "value-flash": (d) => d.show("@ValueFlash", 7000),
    "골 들어간 순간": (d) => d.show("@ValueFlash", 7000),
    "confetti-burst": async (d) => {
      await d.tap("푸른 늑대 승", undefined, 900);
      await d.show("@ValueFlash", 14500);
      await d.wait(2200);
    },
  },
  fandom: {
    "floating-hearts": async (d) => {
      for (let i = 0; i < 7; i++) await d.tap("하트 보내기", undefined, 60);
      await d.wait(1300);
    },
    "gooey-segmented": async (d) => {
      await d.tap("css:[data-part=GooeySegmented] button#2", undefined, 1100);
      await d.tap("css:[data-part=GooeySegmented] button#0", undefined, 1100);
      await d.tap("css:[data-part=GooeySegmented] button#1", undefined, 900);
    },
    "double-tap-like": async (d) => {
      await d.tap("css:[data-part=GooeySegmented] button#0", undefined, 900);
      await d.double("css:.touch-manipulation", undefined, 1400);
    },
  },
  music: {
    "mini-player": async (d) => {
      const bar = "css:[data-part=MiniPlayer] [role=group]";
      await d.tap(bar, [0.3, 0.5], 1700);
      await d.drag(bar, 0, 420, { at: [0.5, 0.05], ms: 700 }, 1200);
    },
    "double-tap-like": async (d) => {
      await d.tap("css:[data-part=MiniPlayer] [role=group]", [0.3, 0.5], 1300);
      await d.double("css:[data-part=MiniPlayer] .touch-manipulation", undefined, 1600);
    },
    "reorder-list": async (d) => {
      await d.tap("css:[data-part=MiniPlayer] [role=group]", [0.3, 0.5], 1300);
      await reorder(110)(d);
    },
  },
  video: {
    "mini-player": async (d) => {
      await d.tap("우리 동네 요리왕", undefined, 1200);
      await d.drag("재생 중", 0, 520, { at: [0.5, 0.15], ms: 800 }, 900);
      await d.show("재생 중", 1500);
      await d.tap("재생 중", [0.25, 0.5], 1200);
    },
    "끌어서 작게": async (d) => {
      await d.tap("우리 동네 요리왕", undefined, 1200);
      await d.drag("재생 중", 0, 520, { at: [0.5, 0.15], ms: 1100 }, 900);
      await d.scroll("@SkeletonShimmer", 260, 1000, 600);
    },
    "skeleton-shimmer": (d) => d.wait(1400),
  },
  toon: {
    "세로로 내려 보기": async (d) => {
      await d.scroll("@VerticalScroll", 620, 1700, 500);
      await d.scroll("@VerticalScroll", -260, 900, 800);
    },
    "다음 화로 이어지기": (d) => d.drag("13화 보기", 0, -190, { ms: 1100, rest: 500 }, 1700),
    "double-tap-like": (d) => d.double("css:[data-part=VerticalScroll] .touch-manipulation", undefined, 1500),
  },
  seats: {
    "pinch-zoom": async (d) => {
      await d.need("@PinchZoom", 9000);
      await zoomBy(d);
    },
    "남은 자리 색": async (d) => {
      await d.need("@FilterChips", 9000);
      await d.tap("css:[data-part=FilterChips] button#0", undefined, 1300);
      await d.tap("css:[data-part=FilterChips] button#1", undefined, 1300);
    },
    "대기 순서": async (d) => {
      await d.show("@QueueGauge", 2200);
      await d.need("@FilterChips", 9000);
      await d.wait(900);
    },
  },
  photo: {
    "hold-compare": async (d) => {
      await d.tap("흑백", undefined, 800);
      await compare(d);
    },
    "필터 줄": async (d) => {
      await d.tap("따뜻하게", undefined, 1000);
      await d.tap("흑백", undefined, 1000);
      await d.tap("필름", undefined, 1100);
    },
    "pinch-zoom": zoomBy,
  },
  piano: {
    "치는 대로 색": (d) => keys(d, "도도솔솔라라미"),
    "건반 진동": (d) => keys(d, "도레미파솔"),
    "progress-ring": async (d) => {
      await keys(d, "도도솔솔라라솔");
      await d.show("@ProgressRing", 1100);
    },
  },
  draw: {
    "두 손가락으로 되돌리기": async (d) => {
      await scribble(d);
      await d.pinch("그림판", 1, 1500);
    },
    "pinch-zoom": async (d) => {
      await scribble(d);
      await d.pinch("그림판", 2, 900);
      await d.pinch("그림판", 0.5, 900);
    },
    "undo-snackbar": async (d) => {
      await scribble(d);
      await d.tap("css:button[aria-label=되돌리기]", undefined, 1500);
    },
  },
  tarot: {
    "fan-card-stack": async (d) => {
      await d.tap("눌러서 펼치기", undefined, 1300);
      await d.tap("css:button[aria-label=태양]", [0.5, 0.15], 1400);
    },
    "flip-card": async (d) => {
      await d.tap("이 카드 뽑기", undefined, 1200);
      await d.tap("눌러서 뒤집기", undefined, 1600);
    },
    "한 장씩 풀이": async (d) => {
      await d.tap("이 카드 뽑기", undefined, 1200);
      await d.tap("눌러서 뒤집기", undefined, 900);
      await d.show("@StreamingText", 2600);
    },
  },

  /* ── 사람·소통 ── */
  chat: {
    "밀어서 답장": async (d) => {
      await d.drag("받은 말#1", 110, 0, { at: [0.3, 0.5], hold: 20, ms: 420, rest: 250 }, 900);
      await d.type("css:input", "좋아, 그때 봐!");
      await d.tap("css:button[aria-label=보내기]", undefined, 1500);
    },
    "길게 눌러 반응": async (d) => {
      await d.hold("받은 말#1", 800, [0.3, 0.5], 900);
      await d.tap("css:button[aria-label$=' 반응']#1", undefined, 1500);
    },
    "rubber-band-refresh": pull("css:.overflow-y-auto"),
  },
  club: {
    "snap-carousel": flingLeft("@SnapCarousel", -230, 2, [0.75, 0.25]),
    "가입하면 바로 대화방": (d) => d.tap("가입하기", undefined, 3000),
    "morphing-action-button": (d) => d.tap("가입하기", undefined, 2000),
  },
  survey: {
    "step-wizard": async (d) => {
      await d.tap("샐러드", undefined, 1200);
      await d.tap("css:[data-part=StepWizard] button#1", undefined, 1200);
    },
    "결과 막대": vote,
    "progress-ring": async (d) => {
      await vote(d);
      await d.show("@ProgressRing", 1600);
    },
  },
  dating: {
    "swipe-card-deck": toss,
    "서로 좋아요 축하": async (d) => {
      for (let i = 0; i < 4 && !d.find("메시지 보내기"); i++) await d.tap("css:button[aria-label=좋아요]", undefined, 1300);
      await d.wait(1200);
    },
    "expandable-tile": (d) => d.tap("소개 더 보기", undefined, 1700),
  },
  donate: {
    "눌러서 채우기": async (d) => {
      for (let i = 0; i < 5; i++) await d.tap("눌러서 100원", undefined, 260);
      await d.wait(700);
    },
    "rolling-counter": async (d) => {
      for (let i = 0; i < 5; i++) await d.tap("눌러서 100원", undefined, 420);
      await d.wait(600);
    },
    "confetti-burst": async (d) => {
      for (let i = 0; i < 10; i++) await d.tap("눌러서 100원", undefined, 60);
      await d.wait(2200);
    },
  },

  /* ── 일·공부 ── */
  todo: {
    "튀는 체크": async (d) => {
      await d.tap("장보기 목록 정리 끝내기", undefined, 1100);
      await d.tap("엄마한테 전화 끝내기", undefined, 1100);
    },
    "swipe-action-row": async (d) => {
      await d.drag('css:[role=group][aria-label="보고서 초안 보내기"]', -150, 0, { at: [0.75, 0.5] }, 1300);
      await d.drag('css:[role=group][aria-label="보고서 초안 보내기"]', 150, 0, { at: [0.3, 0.5] }, 900);
    },
    "undo-snackbar": async (d) => {
      await d.drag('css:[role=group][aria-label="택배 반품 접수"]', -310, 0, { at: [0.92, 0.5], ms: 700 }, 1200);
      await d.tap("되돌리기", undefined, 1300);
    },
  },
  calendar: {
    "끌어서 시간 옮기기": (d) => d.drag("팀 회의", 0, 110, { at: [0.4, 0.4], ms: 1300, rest: 250 }, 1200),
    "달 ↔ 주 보기": async (d) => {
      await d.tap("css:[data-part=MonthWeekMorph] button#1", undefined, 1500);
      await d.tap("css:[data-part=MonthWeekMorph] button#0", undefined, 1300);
    },
    "context-menu": (d) => d.hold("점심 약속", 900, [0.4, 0.5], 1500),
  },
  clock: {
    "slide-to-act": slide,
    "바로 바뀌는 상태": async (d) => {
      await slide(d);
      await d.show("@StatusMorph", 2000);
    },
    "progress-ring": async (d) => {
      await slide(d);
      await d.show("@StatusMorph", 3200);
    },
  },
  jobs: {
    "swipe-card-deck": toss,
    "한 번에 지원": (d) => d.tap("이력서로 바로 지원", undefined, 3000),
    "live-tracker": async (d) => {
      await d.tap("이력서로 바로 지원", undefined, 1800);
      await d.show("@LiveTracker", 3000);
    },
  },
  school: {
    "눌러서 확인": async (d) => {
      await d.tap("확인했어요#0", undefined, 1200);
      await d.tap("확인했어요#last", undefined, 1200);
    },
    "expandable-tile": (d) => d.tap("오늘 시간표", undefined, 1800),
  },
  ai: {
    "streaming-text": async (d) => {
      await d.tap("주말 나들이", undefined, 1500);
      await d.show("@StreamingText", 3400);
    },
    "길게 눌러 다시 쓰기": async (d) => {
      await d.tap("주말 나들이", undefined, 4200);
      await d.hold("@ContextMenu", 900, [0.4, 0.4], 1100);
      await d.tap("다시 쓰기", undefined, 2600);
    },
    "skeleton-shimmer": async (d) => {
      await d.tap("냉장고 재료", undefined, 150);
      await d.show("@SkeletonShimmer", 700);
      await d.wait(1600);
    },
  },
  lesson: {
    "연속 학습 불꽃": async (d) => {
      await d.tap("apple", undefined, 1300);
      await d.tap("css:[data-part=ShakeWrong] button#1", undefined, 1300);
      await d.show("@StreakFlame", 1800);
    },
    "틀리면 흔들림": async (d) => {
      await d.tap("grape", undefined, 1200);
      await d.tap("orange", undefined, 1200);
    },
    "연속 정답 진동": (d) => d.tap("apple", undefined, 1500),
  },

  /* ── 생활·가족 ── */
  baby: {
    "큰 기록 버튼": async (d) => {
      await d.tap("🍼", undefined, 1200);
      await d.tap("😴", undefined, 1600);
    },
    "progress-ring": async (d) => {
      await d.tap("🍼", undefined, 900);
      await d.tap("🍼", undefined, 900);
      await d.show("@ProgressRing", 1100);
    },
    "undo-snackbar": async (d) => {
      await d.tap("🧷", undefined, 1300);
      await d.tap("되돌리기", undefined, 1300);
    },
  },
  care: {
    "live-tracker": (d) => d.show("@LiveTracker", 4500),
    "오늘 돌봄 일지": (d) => d.show("@CareTimeline", 4500),
    "double-tap-like": (d) => d.double("css:[data-part=CareTimeline] .touch-manipulation", undefined, 1500),
  },
  diary: {
    "기분 고르기": async (d) => {
      await d.tap('css:button[aria-label="아주 좋음"]', undefined, 1100);
      await d.tap("css:button[aria-label=슬픔]", undefined, 1100);
      await d.tap("css:button[aria-label=좋음]", undefined, 1100);
    },
    "달력에 남는 기분": async (d) => {
      await jot(d);
      await d.show("@MoodCalendar", 2000);
    },
    "streaming-text": async (d) => {
      await jot(d);
      await d.show("@StreamingText", 2800);
    },
  },
  pet: {
    "아이 사진 머리": async (d) => {
      await d.scroll("@CollapsingHeader", 220, 1200, 800);
      await d.scroll("@CollapsingHeader", -220, 1000, 800);
    },
    "progress-ring": async (d) => {
      await d.tap("+5분 기록", undefined, 800);
      await d.tap("+5분 기록", undefined, 800);
      await d.tap("+5분 기록", undefined, 1100);
    },
    "reorder-list": reorder(120),
  },
};

/* ───────────── 고른 움직임(나머지 화면) ───────────── */

type Ctx = { spec: AppSpec; cta: string; kind: string };

const ROW = "css:[data-row]";
/** 목록이 다 불러와질 때까지 */
const rows = async (d: Driver) => {
  await d.need(ROW, 6000);
  await d.wait(500);
};
const openCta = async (d: Driver, c: Ctx) => {
  if (c.kind === "dashboard") await d.tap(c.cta, undefined, 1000);
};
const nextSteps = async (d: Driver) => {
  await d.wait(200);
  for (let i = 0; i < 3 && d.find("@StepWizard") && d.find("다음"); i++) await d.tap("다음", undefined, 800);
};
/** 주요 버튼까지 눌러 그 탭의 일을 끝낸다 */
const finish = async (d: Driver, c: Ctx, name = true) => {
  await nextSteps(d);
  if (name && d.find("@ShakeField")) await d.type("css:[data-part=ShakeField] input", "김하늘", 300);
  if (d.find("@MorphingActionButton")) await d.tap("css:[data-part=MorphingActionButton] button", undefined, 1300);
  else await slide(d);
};
const done =
  (then?: Demo) =>
  (c: Ctx): Demo =>
  async (d) => {
    await openCta(d, c);
    await finish(d, c);
    await d.wait(500);
    await then?.(d);
  };
/** 확정하기 전에 고르는 것 */
const inForm =
  (then: Demo) =>
  (c: Ctx): Demo =>
  async (d) => {
    await openCta(d, c);
    if (c.kind === "action" && d.find("@StepWizard")) await d.tap("다음", undefined, 800);
    await then(d);
  };
const plain = (f: Demo) => () => f;
const openRow = async (d: Driver) => {
  await rows(d);
  await d.tap(ROW, [0.4, 0.5], 1300);
};

const SHELL: Record<ShellMotion, (c: Ctx) => Demo> = {
  "swipe-action-row": plain(async (d) => {
    await rows(d);
    await d.drag(ROW, -90, 0, { at: [0.8, 0.5] }, 1000);
    await d.drag(ROW, -300, 0, { at: [0.8, 0.5], ms: 700 }, 1300); // 오른쪽 끝에는 순서 바꾸기 손잡이가 있을 수 있다
  }),
  "undo-snackbar": (c) => async (d) => {
    await rows(d);
    if (c.spec.motions.includes("swipe-action-row")) await d.drag(ROW, -330, 0, { at: [0.8, 0.5], ms: 700 }, 1100);
    else {
      await d.hold(ROW, 900, [0.4, 0.5], 700);
      await d.tap("삭제", undefined, 1100);
    }
    await d.tap("되돌리기", undefined, 1300);
  },
  "context-menu": plain(async (d) => {
    await rows(d);
    await d.hold(ROW, 950, [0.4, 0.5], 1100);
    await d.tap("css:[role=menuitem]", undefined, 1000);
  }),
  "reorder-list": plain(async (d) => {
    await rows(d);
    await reorder(150)(d);
  }),
  "rubber-band-refresh": plain(pull("@CollapsingSliverHeader")),
  "magnetic-fab": plain(async (d) => {
    await d.tap("새로 만들기", undefined, 1200);
    await d.drag("새로 만들기", -240, -160, { ms: 800 }, 1200);
  }),
  "scrubbing-chart": plain((d) =>
    d.trace(
      "css:[data-part=ScrubbingChart] [role=slider]",
      [
        [0.1, 0.5],
        [0.9, 0.5],
        [0.4, 0.5],
      ],
      2600,
    ),
  ),
  "morphing-action-button": done(),
  "confetti-burst": done((d) => d.wait(1500)),
  "floating-pill": done((d) => d.wait(1900)),
  "haptic-slider": inForm(steer),
  "wheel-picker": inForm(async (d) => {
    await d.drag("@WheelPicker", 0, -80, { at: [0.28, 0.6], ms: 500, rest: 0 }, 1100);
    await d.drag("@WheelPicker", 0, -80, { at: [0.75, 0.6], ms: 500, rest: 0 }, 1100);
  }),
  "fan-card-stack": (c) => async (d) => {
    await openCta(d, c);
    await d.tap("눌러서 펼치기", undefined, 1200);
    await d.tap("css:[data-part=FanCardStack] button[aria-label]#0", [0.3, 0.2], 1200);
  },
  "shake-field": (c) => async (d) => {
    await openCta(d, c);
    await finish(d, c, false);
    await d.show("@ShakeField", 1300);
  },
  "step-wizard": plain(async (d) => {
    await d.need("@StepWizard");
    await nextSteps(d);
    await d.wait(500);
  }),
  "spring-toggle": plain(async (d) => {
    await d.tap("css:[role=switch]", undefined, 900);
    await d.tap("css:[role=switch]", undefined, 900);
  }),
  "expandable-tile": plain(async (d) => {
    await d.tap("css:[data-part=ExpandableTile] button", [0.4, 0.5], 1600);
    await d.tap("css:[data-part=ExpandableTile] button", undefined, 900);
  }),
  "stacked-card-modal": plain(async (d) => {
    await d.tap("수정", undefined, 2000);
    await d.tap("css:[role=dialog] button[aria-label=닫기]", undefined, 1000);
  }),
  "snap-carousel": plain(flingLeft("@SnapCarousel", -220, 2)),
  "filter-chips": plain(async (d) => {
    await rows(d);
    await d.tap("css:[data-part=FilterChips] button#0", undefined, 1200);
    await d.tap("css:[data-part=FilterChips] button#1", undefined, 1200);
    await d.tap("css:[data-part=FilterChips] button#0", undefined, 900);
  }),
  "double-tap-like": plain((d) => d.double("css:.touch-manipulation", undefined, 1500)),
  "gooey-segmented": plain(async (d) => {
    await d.tap("css:[data-part=GooeySegmentedControl] button#1", undefined, 1100);
    await d.tap("css:[data-part=GooeySegmentedControl] button#last", undefined, 1100);
    await d.tap("css:[data-part=GooeySegmentedControl] button#0", undefined, 900);
  }),
  "coach-mark": plain(async (d) => {
    await d.tap("다음", undefined, 1200);
    if (d.find("다음")) await d.tap("다음", undefined, 1200);
  }),
  "onboarding-intro": plain(async (d) => {
    await d.drag("앱 소개", -240, 0, { at: [0.8, 0.4], ms: 500 }, 1100);
    if (d.find("다음")) await d.tap("다음", undefined, 1100);
  }),
  "tactile-keypad": plain(async (d) => {
    for (const k of "1235") await d.tap(k, undefined, 160);
    await d.wait(1100);
    for (const k of "1234") await d.tap(k, undefined, 160);
    await d.wait(1200);
  }),
  "skeleton-shimmer": plain((d) => d.wait(2200)),
  "container-transform": plain(async (d) => {
    await d.tap("css:[data-part=ContainerTransform] [aria-label]", undefined, 1600);
    await d.tap("css:[role=dialog] button[aria-label=뒤로]", undefined, 1000);
  }),
  "swipe-card-deck": plain(toss),
  "parallax-card": plain(async (d) => {
    await d.show("@ParallaxCard", 700);
    await d.scroll("@ParallaxCard", 170, 1300);
    await d.scroll("@ParallaxCard", -170, 1300);
  }),
  "scrollytelling-bento": plain(async (d) => {
    await d.tap("css:[data-part=ScrollytellingBento] button", undefined, 1400);
    await d.scroll('css:[role=dialog][aria-label="앱 둘러보기"]', 900, 2600, 700);
  }),
  "pinch-zoom": plain(async (d) => {
    await openRow(d);
    await d.double("@PinchZoom", [0.6, 0.4], 1200);
    await d.drag("@PinchZoom", -90, -40, {}, 800);
  }),
  "sticky-tab-sync": plain(async (d) => {
    await openRow(d);
    await d.tap("css:[role=tab]#1", undefined, 1300);
    await d.tap("css:[role=tab]#last", undefined, 1300);
  }),
  "progress-ring": (c) => async (d) => {
    await d.show("@ProgressRing", 900);
    await done()(c)(d);
    await d.show("@ProgressRing", 1300);
  },
  "live-tracker": done((d) => d.show("@LiveTracker", 4200)),
  "streaming-text": done((d) => d.show("@StreamingText", 2800)),
  "flip-card": plain(async (d) => {
    await d.tap("눌러서 뒤집기", undefined, 1500);
    await d.tap("눌러서 뒤집기", undefined, 1100);
  }),
  "value-flash": plain((d) => d.show("@ValueFlash", 5200)),
  "breathing-circle": plain(async (d) => {
    await d.tap("css:[data-part=BreathingCircle] button", undefined, 300);
    await d.show("@BreathingCircle", 5600);
  }),
  "floating-hearts": plain(async (d) => {
    for (let i = 0; i < 6; i++) await d.tap("응원하기", undefined, 70);
    await d.wait(1300);
  }),
  "mini-player": plain(async (d) => {
    await d.tap("css:[data-part=MiniPlayer] button[aria-label=재생]", undefined, 900);
    await d.tap("눌러서 펼치기", [0.35, 0.5], 1800);
  }),
  "drag-pin": plain((d) => d.drag("css:[data-part=DragPin] [role=slider]", -90, 50, { at: [0.6, 0.6], ms: 900, rest: 300 }, 1400)),
  "scan-frame": plain((d) => d.tap("찍기", undefined, 3000)),
  "hold-compare": plain(compare),
  "page-turn": plain(async (d) => {
    await d.drag("@PageTurn", -200, 0, { at: [0.6, 0.6], ms: 700 }, 1000);
    await d.tap("다음 장", undefined, 1200);
  }),
};

/* ───────────── 바깥에서 쓰는 것 ───────────── */

/** 화면에서 시연할 것 하나 */
export type Show = {
  /** 어느 탭에서 */
  tab: number;
  /** 고른 움직임(처음 켤 때 나오는 화면 가운데 이것만 보여 준다) */
  motion?: ShellMotion;
  demo?: Demo;
};

/** 분야 고유 화면의 기법 */
export function frameShow(frame: string, use: string): Show {
  return { tab: 0, demo: FRAME[FRAMES[frame]?.kind]?.[use] };
}

/** 고른 움직임. 보고 있던 탭에도 있으면 그 탭에서 보여 준다. 들어갈 자리가 없으면 null */
export function motionShow(spec: AppSpec, m: ShellMotion, now = 0): Show | null {
  const tabs = motionTabs(spec, m);
  if (!tabs.length) return null;
  const tab = tabs.includes(now) ? now : tabs[0];
  const t = spec.tabs[tab];
  return { tab, motion: m, demo: SHELL[m]?.({ spec, cta: t.ctaLabel, kind: t.kind }) };
}

/** 모양(흰 카드·큰 사진·진한 색)이 드러나는 탭. 분야 고유 화면에는 모양이 들지 않는다 */
export function lookShow(spec: AppSpec, now = 0): Show | null {
  const first = spec.frame && FRAMES[spec.frame] ? 1 : 0;
  const at = (kind: string) => spec.tabs.flatMap((t, i) => (i >= first && t.kind === kind ? [i] : []));
  const tabs = [...at("dashboard"), ...at("feed")];
  if (!tabs.length) return null;
  const tab = tabs.includes(now) ? now : tabs[0];
  return {
    tab,
    demo: async (d) => {
      if (spec.tabs[tab].kind === "dashboard") await d.show("css:[data-look]", 1300);
      await d.need(ROW, 6000);
      await d.show(ROW, 1500);
    },
  };
}

/** 느낌(또렷하게·통통 튀게·부드럽게)이 드러나는 곳: 분야 화면의 첫 기법, 없으면 주요 버튼이 여는 창 */
export function feelShow(spec: AppSpec): Show | null {
  const f = spec.frame ? FRAMES[spec.frame] : undefined;
  if (f) return frameShow(spec.frame!, typeof f.uses[0] === "string" ? f.uses[0] : f.uses[0][0]);
  const tab = spec.tabs.findIndex((t) => t.kind === "dashboard");
  if (tab < 0) return null;
  return {
    tab,
    demo: async (d) => {
      await d.tap(spec.tabs[tab].ctaLabel, undefined, 1300);
      await d.drag("css:[data-part=SnappingSheet] .touch-none", 0, -260, { at: [0.5, 0.03] }, 1000);
    },
  };
}
