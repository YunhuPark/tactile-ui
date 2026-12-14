import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text, View } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { MagneticFab } from "../tactile/MagneticFab";
import { flush, H, light } from "./util";

function setup() {
  const onPress = jest.fn();
  const onSnap = jest.fn();
  render(
    <View style={{ flex: 1 }}>
      <MagneticFab onPress={onPress} onSnap={onSnap} accessibilityLabel="새 글">
        <Text>✎</Text>
      </MagneticFab>
    </View>,
  );
  fireEvent(screen.UNSAFE_getByProps({ pointerEvents: "box-none" }), "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 800 } } });
  return { onPress, onSnap, fab: () => screen.getByRole("button", { name: "새 글" }) };
}

const pan = (dx: number, dy: number, velocityX = 0) =>
  fireGestureHandler(getByGestureTestId("tactile-fab-pan"), [
    { state: State.BEGAN, translationX: 0, translationY: 0 },
    { state: State.ACTIVE, translationX: dx / 2, translationY: dy / 2, velocityX },
    { translationX: dx, translationY: dy, velocityX },
    { state: State.END, translationX: dx, translationY: dy, velocityX, velocityY: 0 },
  ]);

describe("MagneticFab", () => {
  it("탭하면 lightImpact + onPress", async () => {
    const { onPress, fab } = setup();
    expect(fab()).toBeTruthy();
    fireGestureHandler(getByGestureTestId("tactile-fab-tap"), [{ state: State.BEGAN }, { state: State.ACTIVE }, { state: State.END }]);
    await flush(50); // runOnJS 는 JS 스레드로 한 번 넘겨서 실행된다
    expect(light()).toBe(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("화면 가운데를 넘겨 끌어 놓으면 반대쪽 가장자리에 붙으며 selectionClick", async () => {
    const { onSnap, onPress, fab } = setup();
    pan(-250, -100);
    await flush(800);
    expect(onSnap).toHaveBeenLastCalledWith("left");
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
    expect(fab().props.accessibilityHint).toBe("왼쪽 가장자리에 있어요");
  });

  it("조금만 끌어도 빠르게 던지면 던진 쪽으로 (예측 위치 기준)", async () => {
    const { onSnap } = setup();
    pan(-60, 0, -2000);
    await flush(800);
    expect(onSnap).toHaveBeenLastCalledWith("left");
    pan(30, 0);
    await flush(800);
    expect(onSnap).toHaveBeenLastCalledWith("left"); // 가운데를 못 넘었으니 그대로
  });

  it("스크린리더: 왼쪽/오른쪽으로 옮기기, activate 로 누르기", () => {
    const { onSnap, onPress, fab } = setup();
    fireEvent(fab(), "accessibilityAction", { nativeEvent: { actionName: "moveLeft" } });
    expect(onSnap).toHaveBeenLastCalledWith("left");
    fireEvent(fab(), "accessibilityAction", { nativeEvent: { actionName: "moveRight" } });
    expect(onSnap).toHaveBeenLastCalledWith("right");
    fireEvent(fab(), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
