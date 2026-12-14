// PanResponder 는 이벤트의 touchHistory 로 제스처를 계산한다. 테스트에서 손가락 하나의 끌기를 흉내 낸다.
import { act, fireEvent } from "@testing-library/react-native";
import type { ReactTestInstance } from "react-test-renderer";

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

/** el 을 (dx, dy) 만큼 steps 번에 나눠 ms 동안 끈 뒤 손을 뗀다. release=false 면 손을 떼지 않는다. */
export function drag(el: ReactTestInstance, dx: number, dy: number, opts: { steps?: number; ms?: number; release?: boolean } = {}) {
  const { steps = 10, ms = 200, release = true } = opts;
  const t: Touch = {
    touchActive: true,
    startPageX: 100, startPageY: 400, startTimeStamp: 1000,
    currentPageX: 100, currentPageY: 400, currentTimeStamp: 1000,
    previousPageX: 100, previousPageY: 400, previousTimeStamp: 1000,
  };
  act(() => {
    fireEvent(el, "responderGrant", evt(t, 1));
  });
  for (let i = 1; i <= steps; i++) {
    t.previousPageX = t.currentPageX; t.previousPageY = t.currentPageY; t.previousTimeStamp = t.currentTimeStamp;
    t.currentPageX = 100 + (dx * i) / steps; t.currentPageY = 400 + (dy * i) / steps; t.currentTimeStamp = 1000 + (ms * i) / steps;
    act(() => {
      fireEvent(el, "responderMove", evt(t, 1));
    });
  }
  if (release) {
    t.touchActive = false;
    act(() => {
      fireEvent(el, "responderRelease", evt(t, 0));
    });
  }
}

export function layout(el: ReactTestInstance, width: number, height: number) {
  act(() => {
    fireEvent(el, "layout", { nativeEvent: { layout: { x: 0, y: 0, width, height } } });
  });
}
