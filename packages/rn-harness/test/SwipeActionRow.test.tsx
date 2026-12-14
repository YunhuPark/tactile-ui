import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SwipeActionRow } from "../tactile/SwipeActionRow";
import { drag, dragPath, layout } from "./gesture";
import { flush, heavy, medium } from "./util";

function setup() {
  const remove = jest.fn();
  const archive = jest.fn();
  render(
    <SwipeActionRow
      actions={[
        { label: "삭제", color: "#F04452", onPress: remove },
        { label: "보관", color: "#8B95A1", onPress: archive },
      ]}
    >
      <Text>메시지 행</Text>
    </SwipeActionRow>,
  );
  const content = screen.getByText("메시지 행").parent!.parent!;
  layout(content.parent!, 375, 64);
  return { remove, archive, content };
}

describe("SwipeActionRow", () => {
  it("조금 밀고 놓으면 액션이 열린 채로 걸리고, 실행·햅틱은 없다", async () => {
    const { remove, content } = setup();
    drag(content, -120, 0, { ms: 600 });
    await flush(1000);
    expect(remove).not.toHaveBeenCalled();
    expect(medium()).toBe(0);
    expect(heavy()).toBe(0);
  });

  it("끝까지 밀면 임계점 medium → 첫 액션 실행 heavy", async () => {
    const { remove, archive, content } = setup();
    drag(content, -300, 0, { ms: 400 });
    await flush(1000);
    expect(medium()).toBe(1);
    expect(heavy()).toBe(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(archive).not.toHaveBeenCalled();
  });

  it("임계점을 넘었다 돌아와서 놓으면 실행하지 않는다 (medium 은 넘을 때 한 번)", async () => {
    const { remove, content } = setup();
    dragPath(content, [[-100, 0], [-200, 0], [-300, 0], [-200, 0], [-120, 0]], { ms: 1500 });
    await flush(1000);
    expect(medium()).toBe(1);
    expect(remove).not.toHaveBeenCalled();
    expect(heavy()).toBe(0);
  });

  it("액션 버튼과 스크린리더 사용자 지정 동작으로도 실행된다", async () => {
    const { archive, content } = setup();
    fireEvent.press(screen.getByRole("button", { name: "보관" }));
    expect(archive).toHaveBeenCalledTimes(1);
    fireEvent(content.parent!, "accessibilityAction", { nativeEvent: { actionName: "보관" } });
    expect(archive).toHaveBeenCalledTimes(2);
    expect(heavy()).toBe(2);
  });
});
