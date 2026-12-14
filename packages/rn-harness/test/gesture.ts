// PanResponder 는 이벤트의 touchHistory 로 제스처를 계산한다. 테스트에서 손가락 하나의 끌기를 흉내 낸다.
// fireEvent 는 onStartShouldSetResponder 가 false 인 요소(움직일 때만 응답을 가져오는 행·시트)를
// 비활성으로 보고 건너뛰므로, 응답자 핸들러를 직접 부른다(응답자가 이미 정해졌다고 가정).
import { act, fireEvent } from "@testing-library/react-native";
import type { ReactTestInstance } from "react-test-renderer";

function call(el: ReactTestInstance, handler: string, e: unknown) {
  let n: ReactTestInstance | null = el;
  while (n && typeof n.props[handler] !== "function") n = n.parent;
  if (!n) throw new Error(`${handler} 를 가진 요소가 없습니다`);
  n.props[handler](e);
}

type Touch = {
  touchActive: boolean;
  startPageX: number; startPageY: number; startTimeStamp: number;
  currentPageX: number; currentPageY: number; currentTimeStamp: number;
  previousPageX: number; previousPageY: number; previousTimeStamp: number;
};

function evt(t: Touch, active: number) {
  return {
    nativeEvent: { pageX: t.currentPageX, pageY: t.currentPageY, timestamp: t.currentTimeStamp, touches: [], changedTouches: [] },
    touchHistory: { numberActiveTouches: active, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: t.currentTimeStamp, touchBank: [t] },
  };
}

/** 한 손가락으로 points(시작점 기준 [dx, dy]) 를 차례로 지나며 ms 동안 끈다. release=false 면 손을 떼지 않는다. */
export function dragPath(el: ReactTestInstance, points: [number, number][], opts: { ms?: number; release?: boolean } = {}) {
  const { ms = 200, release = true } = opts;
  const t: Touch = {
    touchActive: true,
    startPageX: 100, startPageY: 400, startTimeStamp: 1000,
    currentPageX: 100, currentPageY: 400, currentTimeStamp: 1000,
    previousPageX: 100, previousPageY: 400, previousTimeStamp: 1000,
  };
  act(() => {
    call(el, "onResponderGrant", evt(t, 1));
  });
  points.forEach(([dx, dy], i) => {
    t.previousPageX = t.currentPageX; t.previousPageY = t.currentPageY; t.previousTimeStamp = t.currentTimeStamp;
    t.currentPageX = 100 + dx; t.currentPageY = 400 + dy; t.currentTimeStamp = 1000 + (ms * (i + 1)) / points.length;
    act(() => {
      call(el, "onResponderMove", evt(t, 1));
    });
  });
  if (release) {
    t.touchActive = false;
    act(() => {
      call(el, "onResponderRelease", evt(t, 0));
    });
  }
}

/** el 을 (dx, dy) 만큼 steps 번에 나눠 ms 동안 끈 뒤 손을 뗀다. */
export function drag(el: ReactTestInstance, dx: number, dy: number, opts: { steps?: number; ms?: number; release?: boolean } = {}) {
  const { steps = 10, ...rest } = opts;
  dragPath(el, Array.from({ length: steps }, (_, i) => [(dx * (i + 1)) / steps, (dy * (i + 1)) / steps] as [number, number]), rest);
}

export function layout(el: ReactTestInstance, width: number, height: number) {
  act(() => {
    fireEvent(el, "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height } } });
  });
}

/**
 * Reanimated 의 useAnimatedScrollHandler 는 onScroll 에 함수 대신 worklet 핸들러 객체를 넣는다.
 * fireEvent.scroll 로는 닿지 않으므로 그 worklet 을 직접 부른다.
 */
export function scrollTo(el: ReactTestInstance, y: number) {
  const h = el.props.onScroll as { workletEventHandler?: { worklet: (e: unknown) => void } } | undefined;
  if (!h?.workletEventHandler) throw new Error("onScroll 에 Reanimated 스크롤 핸들러가 없습니다");
  act(() => {
    h.workletEventHandler!.worklet({
      eventName: "onScroll",
      contentOffset: { x: 0, y },
      contentSize: { width: 375, height: 4000 },
      layoutMeasurement: { width: 375, height: 800 },
      contentInset: { top: 0, left: 0, bottom: 0, right: 0 },
      zoomScale: 1,
    });
  });
}
