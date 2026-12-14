import { fireEvent, render, screen } from "@testing-library/react-native";
import { Modal, Pressable, Text } from "react-native";
import { ContainerTransform } from "../tactile/ContainerTransform";
import { stubWindowRect } from "./gesture";
import { flush, light } from "./util";

function setup() {
  const onOpen = jest.fn();
  const onClose = jest.fn();
  render(
    <ContainerTransform
      onOpen={onOpen}
      onClose={onClose}
      renderClosed={(open) => (
        <Pressable accessibilityRole="search" accessibilityLabel="검색" onPress={open}>
          <Text>검색어를 입력하세요</Text>
        </Pressable>
      )}
      renderOpen={(close) => (
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={close}>
          <Text>최근 검색</Text>
        </Pressable>
      )}
    />,
  );
  const bar = screen.getByRole("search", { name: "검색" });
  stubWindowRect(bar, 16, 60, 343, 48);
  return { onOpen, onClose, bar };
}

describe("ContainerTransform", () => {
  it("누르면 lightImpact 와 함께 그 자리에서 전체 화면이 되고, 뒤로 누르면 돌아온다", async () => {
    const { onOpen, onClose, bar } = setup();
    expect(screen.queryByText("최근 검색")).toBeNull();
    fireEvent.press(bar);
    await flush(600);
    expect(light()).toBe(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByText("최근 검색")).toBeTruthy();
    // 변신 중 겹쳐 그린 닫힌 모습은 스크린리더에서 숨긴다 → 검색창은 접근성 트리에 하나뿐
    expect(screen.getAllByRole("search")).toHaveLength(1);
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("최근 검색")).toBeNull();
  });

  it("Android 뒤로가기(onRequestClose)로도 닫히고, 여는 중 연타는 무시한다", async () => {
    const { onOpen, onClose, bar } = setup();
    fireEvent.press(bar);
    fireEvent.press(bar);
    await flush(600);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(light()).toBe(1);
    screen.UNSAFE_getByType(Modal).props.onRequestClose();
    await flush(600);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
