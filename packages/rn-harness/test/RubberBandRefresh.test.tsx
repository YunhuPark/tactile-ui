import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { RubberBandScrollView } from "../tactile/RubberBandRefresh";
import { scrollTo } from "./gesture";
import { flush, light, medium } from "./util";

function setup(screenReader = false) {
  jest.spyOn(AccessibilityInfo, "isScreenReaderEnabled").mockResolvedValue(screenReader);
  jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  let resolve!: () => void;
  const onRefresh = jest.fn(() => new Promise<void>((r) => (resolve = r)));
  render(
    <RubberBandScrollView onRefresh={onRefresh}>
      <Text>목록</Text>
    </RubberBandScrollView>,
  );
  return { onRefresh, done: () =>
      act(async () => {
        resolve();
      }) };
}

const pull = (ys: number[]) =>
  fireGestureHandler(getByGestureTestId("tactile-refresh-pan"), [
    { state: State.BEGAN, translationY: 0 },
    { state: State.ACTIVE, translationY: 0 },
    ...ys.map((translationY) => ({ translationY })),
    { state: State.END, translationY: ys[ys.length - 1] },
  ]);

describe("RubberBandRefresh", () => {
  it("맨 위에서 임계점 넘게 당기면 mediumImpact 한 번, 놓으면 새로고침, 끝나면 lightImpact", async () => {
    const { onRefresh, done } = setup();
    await flush(50);
    pull([40, 120, 250, 300]); // 고무줄 적용: 300 → 약 76 (임계 72 넘음)
    await flush(100);
    expect(medium()).toBe(1);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(light()).toBe(0);
    await done();
    await flush(100);
    expect(light()).toBe(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith("새로고침 완료");
  });

  it("덜 당기면 아무 일 없이 돌아간다", async () => {
    const { onRefresh } = setup();
    pull([40, 120]);
    await flush(100);
    expect(medium()).toBe(0);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("목록이 맨 위가 아니면 당겨도 새로고침되지 않는다", async () => {
    const { onRefresh } = setup();
    scrollTo(screen.UNSAFE_getByProps({ scrollEventThrottle: 16 }), 300);
    pull([100, 300, 500]);
    await flush(100);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("스크린리더가 켜져 있으면 맨 위에 새로고침 버튼", async () => {
    const { onRefresh, done } = setup(true);
    await flush(50);
    fireEvent.press(screen.getByRole("button", { name: "새로고침" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button").props.accessibilityState.busy).toBe(true);
    await done();
    await flush(100);
    expect(light()).toBe(1);
  });
});
