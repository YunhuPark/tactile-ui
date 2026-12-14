import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SnappingSheet } from "../tactile/SnappingSheet";
import { drag, layout } from "./gesture";
import { H, flush } from "./util";

describe("SnappingSheet", () => {
  function setup(props: Partial<React.ComponentProps<typeof SnappingSheet>> = {}) {
    const onDetentChange = jest.fn();
    const utils = render(
      <SnappingSheet onDetentChange={onDetentChange} {...props}>
        <Text>주문 목록</Text>
      </SnappingSheet>,
    );
    const handle = screen.getByRole("adjustable", { name: "시트 높이" });
    // 루트(absoluteFill) 높이를 알려 준다.
    layout(handle.parent!.parent!.parent!, 375, 800);
    return { ...utils, handle, onDetentChange };
  }

  it("위로 천천히 끌면 가까운 스냅(60%)에 멈추고 selectionClick", async () => {
    const { handle, onDetentChange } = setup();
    drag(handle, 0, -250, { ms: 1000 }); // 30% → 약 61%
    await flush();
    expect(onDetentChange).toHaveBeenLastCalledWith(1);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("60%");
  });

  it("빠르게 위로 던지면 거리가 짧아도 다음 스냅으로", async () => {
    const { handle, onDetentChange } = setup();
    drag(handle, 0, -60, { ms: 60 });
    await flush();
    expect(onDetentChange).toHaveBeenLastCalledWith(1);
  });

  it("같은 스냅으로 돌아오면 햅틱이 없다", async () => {
    const { handle, onDetentChange } = setup();
    drag(handle, 0, -40, { ms: 1000 });
    await flush();
    expect(onDetentChange).not.toHaveBeenCalled();
    expect(H.selectionAsync).not.toHaveBeenCalled();
  });

  it("스크린리더 increment 로 한 칸 올라간다", async () => {
    const { handle, onDetentChange } = setup();
    fireEvent(handle, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush();
    expect(onDetentChange).toHaveBeenLastCalledWith(1);
  });

  it("모달: 가장 낮은 스냅에서 아래로 던지면 닫힌다", async () => {
    const onDismiss = jest.fn();
    const { handle } = setup({ onDismiss });
    drag(handle, 0, 80, { ms: 60 });
    await flush();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
