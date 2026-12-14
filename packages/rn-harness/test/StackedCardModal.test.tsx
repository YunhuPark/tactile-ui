import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { StackedCardScope, useStackedCardModal } from "../tactile/StackedCardModal";
import { flush, light, medium } from "./util";

function Home() {
  const modal = useStackedCardModal();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="프로필 편집" onPress={() => modal.open((close) => <Text onPress={close}>편집 화면</Text>)}>
      <Text>홈</Text>
    </Pressable>
  );
}

function setup() {
  const onClose = jest.fn();
  render(
    <StackedCardScope onClose={onClose}>
      <Home />
    </StackedCardScope>,
  );
  fireEvent.press(screen.getByRole("button", { name: "프로필 편집" }));
  return { onClose };
}

// 테스트 창 높이 1334 - topGap 56 = 시트 1278 → 30% ≈ 383px 이상 내리면 닫힘
const drag = (dy: number, velocityY = 0) =>
  fireGestureHandler(getByGestureTestId("tactile-sheet-dismiss"), [
    { state: State.BEGAN, translationY: 0 },
    { state: State.ACTIVE, translationY: dy / 2, velocityY },
    { translationY: dy, velocityY },
    { state: State.END, translationY: dy, velocityY },
  ]);

describe("StackedCardModal", () => {
  it("열면 lightImpact, 손잡이 '닫기' 버튼으로 닫힌다", async () => {
    const { onClose } = setup();
    await flush(600);
    expect(light()).toBe(1);
    expect(screen.getByText("편집 화면")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "닫기" }));
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("편집 화면")).toBeNull();
  });

  it("조금 끌다 놓으면 제자리, 임계점을 넘기면 mediumImpact 후 닫힘", async () => {
    const { onClose } = setup();
    await flush(600);
    drag(200);
    await flush(600);
    expect(medium()).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
    drag(500);
    await flush(600);
    expect(medium()).toBe(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("짧아도 빠르게 내리면 닫힌다, Android 뒤로가기도", async () => {
    const { onClose } = setup();
    await flush(600);
    drag(80, 1600);
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("button", { name: "프로필 편집" }));
    await flush(600);
    screen.UNSAFE_getByProps({ statusBarTranslucent: true }).props.onRequestClose();
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
