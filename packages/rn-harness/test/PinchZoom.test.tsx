import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import * as Haptics from "expo-haptics";
import { PinchZoom } from "../tactile/PinchZoom";
import { layout } from "./gesture";
import { flush, H } from "./util";

const light = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Light).length;

function setup() {
  const onScaleChange = jest.fn();
  render(
    <PinchZoom accessibilityLabel="상품 사진" onScaleChange={onScaleChange}>
      <Text>사진</Text>
    </PinchZoom>,
  );
  const zoom = screen.getByRole("adjustable", { name: "상품 사진" });
  layout(zoom, 300, 300);
  return { zoom, onScaleChange };
}

describe("PinchZoom", () => {
  it("최대 배율을 넘겨 벌리면 한계에서 selectionClick 한 번, 놓으면 최대 배율(4)로 돌아온다", async () => {
    const { onScaleChange } = setup();
    fireGestureHandler(getByGestureTestId("tactile-pinch"), [
      { state: State.BEGAN, scale: 1, focalX: 150, focalY: 150 },
      { state: State.ACTIVE, scale: 2, focalX: 150, focalY: 150 },
      { scale: 3.5, focalX: 150, focalY: 150 },
      { scale: 5, focalX: 150, focalY: 150 },
      { scale: 6, focalX: 150, focalY: 150 },
      { state: State.END, scale: 6, focalX: 150, focalY: 150 },
    ]);
    await flush(600);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(onScaleChange).toHaveBeenLastCalledWith(4);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("4배");
  });

  it("1배보다 오므리면 1배로 돌아온다", async () => {
    const { onScaleChange } = setup();
    fireGestureHandler(getByGestureTestId("tactile-pinch"), [
      { state: State.BEGAN, scale: 1, focalX: 150, focalY: 150 },
      { state: State.ACTIVE, scale: 0.6, focalX: 150, focalY: 150 },
      { state: State.END, scale: 0.6, focalX: 150, focalY: 150 },
    ]);
    await flush(600);
    expect(onScaleChange).toHaveBeenLastCalledWith(1);
  });

  it("두 번 탭하면 lightImpact 와 함께 2.5배 ↔ 1배", async () => {
    const { onScaleChange } = setup();
    fireGestureHandler(getByGestureTestId("tactile-double-tap"), [{ state: State.BEGAN, x: 150, y: 150 }, { state: State.END, x: 150, y: 150 }]);
    await flush(600);
    expect(onScaleChange).toHaveBeenLastCalledWith(2.5);
    fireGestureHandler(getByGestureTestId("tactile-double-tap"), [{ state: State.BEGAN, x: 150, y: 150 }, { state: State.END, x: 150, y: 150 }]);
    await flush(600);
    expect(onScaleChange).toHaveBeenLastCalledWith(1);
    expect(light()).toBe(2);
  });

  it("스크린리더 increment/decrement 로 한 배씩", async () => {
    const { zoom } = setup();
    fireEvent(zoom, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(400);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("2배");
    fireEvent(screen.getByRole("adjustable"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await flush(400);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("1배");
  });
});
