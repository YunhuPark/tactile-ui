import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { Pressable, Text } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { HeroCard } from "../tactile/HeroCard";
import { flush, H } from "./util";

const light = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Light).length;

function setup() {
  const onOpen = jest.fn();
  const onClose = jest.fn();
  render(
    <HeroCard
      accessibilityLabel="모퉁이카페 4,500원"
      onOpen={onOpen}
      onClose={onClose}
      renderDetail={({ close }) => (
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={close}>
          <Text>결제 상세</Text>
        </Pressable>
      )}
    >
      <Text>모퉁이카페</Text>
    </HeroCard>,
  );
  const card = screen.getByRole("button", { name: "모퉁이카페 4,500원" });
  // RN 의 jest 설정은 View 를 measureInWindow 가 빈 jest.fn 인 가짜 클래스로 바꾼다.
  // 그 인스턴스를 찾아, 카드가 화면 (16, 200) 에 있다고 알려 준다.
  type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };
  let n: typeof card | null = card;
  while (n && !(n.instance as Measurable | null)?.measureInWindow) n = n.parent;
  (n!.instance as Measurable).measureInWindow = (cb) => cb(16, 200, 343, 72);
  return { onOpen, onClose, card };
}

describe("HeroCard", () => {
  it("누르면 lightImpact 후 상세가 열리고, 닫으면 카드로 돌아온다", async () => {
    const { onOpen, onClose, card } = setup();
    expect(screen.queryByText("결제 상세")).toBeNull();
    fireEvent(card, "pressIn");
    fireEvent.press(card);
    await flush(600);
    expect(light()).toBe(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByText("결제 상세")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "닫기" }));
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("결제 상세")).toBeNull();
  });

  it("상세를 조금 끌다 놓으면 그대로, 충분히 끌어 내리면 닫힌다", async () => {
    const { onClose, card } = setup();
    fireEvent.press(card);
    await flush(600);
    const drag = (dy: number) =>
      fireGestureHandler(getByGestureTestId("tactile-hero-dismiss"), [
        { state: State.BEGAN, translationY: 0, velocityY: 0 },
        { state: State.ACTIVE, translationY: dy / 2, velocityY: 0 },
        { state: State.END, translationY: dy, velocityY: 0 },
      ]);
    drag(60);
    await flush(600);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText("결제 상세")).toBeTruthy();
    drag(200);
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("결제 상세")).toBeNull();
  });
});
