import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { TactileContextMenu } from "../tactile/ContextMenu";
import { stubWindowRect } from "./gesture";
import { flush, H, medium } from "./util";

function setup() {
  const reply = jest.fn();
  const remove = jest.fn();
  render(
    <TactileContextMenu
      actions={[
        { label: "답장", onPress: reply },
        { label: "삭제", onPress: remove, destructive: true },
      ]}
    >
      <Text>내일 3시 어때요?</Text>
    </TactileContextMenu>,
  );
  const target = screen.getByHintText("길게 눌러 메뉴 열기");
  stubWindowRect(target, 16, 300, 260, 56);
  return { reply, remove, target };
}

describe("TactileContextMenu", () => {
  it("짧게 누르면 아무 일 없고, 길게 누르면 mediumImpact 와 함께 메뉴가 뜬다", async () => {
    const { target } = setup();
    fireEvent(target, "pressIn");
    fireEvent(target, "pressOut");
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
    fireEvent(target, "pressIn");
    fireEvent(target, "longPress");
    await flush(400);
    expect(medium()).toBe(1);
    expect(screen.getAllByRole("menuitem").map((m) => m.props.accessibilityLabel)).toEqual(["답장", "삭제"]);
    // 떠오른 복제본은 스크린리더에서 숨긴다
    expect(screen.getAllByText("내일 3시 어때요?")).toHaveLength(1);
  });

  it("항목을 고르면 selectionClick → 메뉴가 닫힌 뒤 동작 실행", async () => {
    const { target, remove } = setup();
    fireEvent(target, "longPress");
    await flush(400);
    fireEvent.press(screen.getByRole("menuitem", { name: "삭제" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
    await flush(400);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
  });

  it("바깥(배경)을 누르면 아무 동작 없이 닫힌다", async () => {
    const { target, reply, remove } = setup();
    fireEvent(target, "longPress");
    await flush(400);
    fireEvent.press(screen.getByRole("button", { name: "메뉴 닫기" }));
    await flush(400);
    expect(screen.queryAllByRole("menuitem")).toHaveLength(0);
    expect(reply).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("스크린리더는 같은 항목을 사용자 지정 동작으로 바로 쓴다", () => {
    const { target, reply } = setup();
    expect(target.props.accessibilityActions.map((a: { label: string }) => a.label)).toEqual(["답장", "삭제"]);
    fireEvent(target, "accessibilityAction", { nativeEvent: { actionName: "답장" } });
    expect(reply).toHaveBeenCalledTimes(1);
  });
});
