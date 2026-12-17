import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text, View } from "react-native";
import { FanCardStack } from "../tactile/FanCardStack";
import { flush, H } from "./util";

const CARDS = [
  { id: "blue", label: "파랑 카드" },
  { id: "mint", label: "민트 카드" },
  { id: "coral", label: "코랄 카드" },
  { id: "violet", label: "보라 카드" },
  { id: "amber", label: "노랑 카드" },
];

function App() {
  const [picked, setPicked] = useState(2);
  return (
    <>
      <FanCardStack
        items={CARDS}
        keyOf={(c) => c.id}
        labelOf={(c) => c.label}
        selected={picked}
        onSelect={setPicked}
        renderCard={(card) => (
          <View>
            <Text>{card.label}</Text>
          </View>
        )}
      />
      <Text>선택 {picked}</Text>
    </>
  );
}

describe("FanCardStack", () => {
  it("접힌 상태는 하나의 버튼으로 읽히고 누르면 펼쳐진다", async () => {
    render(<App />);
    const stack = screen.getByLabelText("카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기");
    fireEvent.press(stack);
    await flush(1500);
    expect(screen.getByLabelText("접기")).toBeTruthy();
    expect(screen.getByText("선택 2")).toBeTruthy();
    expect(H.impactAsync).toHaveBeenCalledTimes(1);
    expect(H.selectionAsync).not.toHaveBeenCalled();
  });

  it("펼친 뒤 다른 카드를 고르면 선택이 옮겨 가고 selection 햅틱이 한 번만 온다", async () => {
    render(<App />);
    fireEvent.press(screen.getByLabelText("카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기"));
    await flush(1500);
    fireEvent.press(screen.getByLabelText("파랑 카드"));
    await flush(1500);
    expect(screen.getByText("선택 0")).toBeTruthy();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    // 다시 접혀 스택 전체가 하나의 버튼으로 읽힌다.
    expect(screen.getByLabelText("카드 5장, 현재 파랑 카드 선택됨. 눌러서 펼치기")).toBeTruthy();
  });

  it("바깥(접기)을 누르면 선택 없이 접힌다", async () => {
    render(<App />);
    fireEvent.press(screen.getByLabelText("카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기"));
    await flush(1500);
    fireEvent.press(screen.getByLabelText("접기"));
    await flush(1500);
    expect(screen.getByText("선택 2")).toBeTruthy();
    expect(H.selectionAsync).not.toHaveBeenCalled();
    expect(screen.getByLabelText("카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기")).toBeTruthy();
  });
});
