import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable, Text } from "react-native";
import { ProgressRing } from "../tactile/ProgressRing";
import { flush, heavy } from "./util";

function Host({ start = 0.5 }: { start?: number }) {
  const [p, setP] = useState(start);
  return (
    <>
      <ProgressRing progress={p} label="걸음 목표" size={120} />
      <Pressable onPress={() => setP((v) => Math.round((v + 0.3) * 10) / 10)}>
        <Text>올리기</Text>
      </Pressable>
      <Pressable onPress={() => setP(0.4)}>
        <Text>내리기</Text>
      </Pressable>
    </>
  );
}

describe("ProgressRing", () => {
  it("이름과 퍼센트를 함께 읽히고 가운데에 퍼센트를 보여 준다", async () => {
    render(<Host />);
    await flush(1000);
    const ring = screen.getByRole("progressbar", { name: "걸음 목표" });
    expect(ring.props.accessibilityValue.now).toBe(50);
    expect(screen.getByText("50%", { includeHiddenElements: true })).toBeTruthy(); // 링 이름·값으로 읽히므로 가운데 글자는 숨겨 둔다
  });

  it("목표를 처음 넘을 때만 Heavy 한 번, 내려갔다 다시 넘으면 또 한 번", async () => {
    render(<Host start={0.5} />);
    await flush(500);
    fireEvent.press(screen.getByText("올리기")); // 0.8
    await flush(500);
    expect(heavy()).toBe(0);
    fireEvent.press(screen.getByText("올리기")); // 1.1
    await flush(500);
    expect(heavy()).toBe(1);
    expect(screen.getByRole("progressbar").props.accessibilityValue.now).toBe(100);
    fireEvent.press(screen.getByText("올리기")); // 1.4
    await flush(500);
    expect(heavy()).toBe(1);
    fireEvent.press(screen.getByText("내리기"));
    await flush(500);
    fireEvent.press(screen.getByText("올리기")); // 0.7
    fireEvent.press(screen.getByText("올리기")); // 1.0
    await flush(500);
    expect(heavy()).toBe(2);
  });
});
