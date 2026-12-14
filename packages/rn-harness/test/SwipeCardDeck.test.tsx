import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { Text } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { SwipeCardDeck, type SwipeCardDeckHandle } from "../tactile/SwipeCardDeck";
import { flush, heavy, medium } from "./util";

const people = ["민지", "서준", "하은"];

function setup() {
  const onSwipe = jest.fn();
  const ref = createRef<SwipeCardDeckHandle>();
  render(
    <SwipeCardDeck ref={ref} items={people} keyOf={(p) => p} renderCard={(p) => <Text>{p} 카드</Text>} onSwipe={onSwipe} empty={<Text>끝</Text>} />,
  );
  // 폭 360 → 임계점 126px
  fireEvent(screen.getByText("민지 카드").parent!.parent!.parent!.parent!, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 520 } } });
  return { onSwipe, ref };
}

const pan = (xs: number[], velocityX = 0) =>
  fireGestureHandler(getByGestureTestId("tactile-card-pan"), [
    { state: State.BEGAN, translationX: 0, translationY: 0 },
    ...xs.map((x, i) => ({ ...(i === 0 ? { state: State.ACTIVE } : {}), translationX: x, translationY: 0, velocityX })),
    { state: State.END, translationX: xs[xs.length - 1], translationY: 0, velocityX },
  ]);

describe("SwipeCardDeck", () => {
  it("임계점을 넘겨 놓으면 medium → 날아간 뒤 heavy, onSwipe(오른쪽), 다음 카드", async () => {
    const { onSwipe } = setup();
    pan([40, 100, 160]);
    await flush(1500);
    expect(medium()).toBe(1);
    expect(heavy()).toBe(1);
    expect(onSwipe).toHaveBeenCalledWith("민지", "right");
    expect(screen.queryByText("민지 카드")).toBeNull();
    expect(screen.getByText("서준 카드")).toBeTruthy();
  });

  it("임계점 전에 놓으면 제자리로, 햅틱·콜백 없음", async () => {
    const { onSwipe } = setup();
    pan([30, 60]);
    await flush(800);
    expect(onSwipe).not.toHaveBeenCalled();
    expect(medium()).toBe(0);
    expect(screen.getByText("민지 카드")).toBeTruthy();
  });

  it("짧아도 빠르게 던지면 넘어간다 (왼쪽)", async () => {
    const { onSwipe } = setup();
    pan([-30, -60], -1500);
    await flush(1500);
    expect(onSwipe).toHaveBeenCalledWith("민지", "left");
  });

  it("버튼(ref.swipe)과 스크린리더 동작으로 끝까지 넘기면 빈 화면", async () => {
    const { onSwipe, ref } = setup();
    act(() => ref.current!.swipe("left"));
    await flush(1500);
    fireEvent(screen.getByText("서준 카드").parent!.parent!, "accessibilityAction", { nativeEvent: { actionName: "like" } });
    await flush(1500);
    act(() => ref.current!.swipe("right"));
    await flush(1500);
    expect(onSwipe.mock.calls).toEqual([["민지", "left"], ["서준", "right"], ["하은", "right"]]);
    expect(screen.getByText("끝")).toBeTruthy();
    expect(heavy()).toBe(3);
  });
});
