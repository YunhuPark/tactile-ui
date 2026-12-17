import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { AccessibilityInfo, Text } from "react-native";
import { UndoSnackbarHost, type UndoSnackbarHandle } from "../tactile/UndoSnackbar";
import { drag } from "./gesture";
import { flush, medium } from "./util";

const ref = createRef<UndoSnackbarHandle>();
const undo = jest.fn();

function setup() {
  render(
    <UndoSnackbarHost ref={ref}>
      <Text>목록</Text>
    </UndoSnackbarHost>,
  );
}
const show = (message = "한 줄을 지웠어요", onUndo: () => void = undo) => act(() => ref.current!.show(message, onUndo));

describe("UndoSnackbar", () => {
  it("되돌리기를 누르면 되돌리고 사라진다", async () => {
    setup();
    expect(screen.queryByText("되돌리기")).toBeNull();
    show();
    await flush(500);
    fireEvent.press(screen.getByRole("button", { name: "되돌리기" }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(medium()).toBe(1);
    await flush(1200);
    expect(screen.queryByText("한 줄을 지웠어요")).toBeNull();
  });

  it("4초가 지나면 그냥 사라진다", async () => {
    setup();
    show();
    await flush(3500);
    expect(screen.getByText("한 줄을 지웠어요")).toBeTruthy();
    await flush(1700);
    expect(screen.queryByText("한 줄을 지웠어요")).toBeNull();
    expect(undo).not.toHaveBeenCalled();
  });

  it("떠 있을 때 또 지우면 새 내용으로 바뀌고 시간을 다시 잰다", async () => {
    setup();
    const second = jest.fn();
    show("첫째를 지웠어요");
    await flush(3000);
    show("둘째를 지웠어요", second);
    await flush(3000);
    fireEvent.press(screen.getByRole("button", { name: "되돌리기" }));
    expect(second).toHaveBeenCalledTimes(1);
    expect(undo).not.toHaveBeenCalled();
  });

  it("아래로 쓸어내리면 바로 닫힌다", async () => {
    setup();
    show();
    await flush(500);
    drag(screen.getByText("한 줄을 지웠어요"), 0, 60);
    await flush(1200);
    expect(screen.queryByText("한 줄을 지웠어요")).toBeNull();
    expect(undo).not.toHaveBeenCalled();
  });

  it("조금만 내리면 제자리로 돌아온다", async () => {
    setup();
    show();
    await flush(500);
    drag(screen.getByText("한 줄을 지웠어요"), 0, 12, { ms: 600 });
    await flush(800);
    expect(screen.getByText("한 줄을 지웠어요")).toBeTruthy();
  });

  it("스크린리더에 소리 내어 알린다", () => {
    const say = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    setup();
    show();
    expect(say).toHaveBeenCalledWith("한 줄을 지웠어요. 되돌리기 버튼이 있어요");
  });
});
