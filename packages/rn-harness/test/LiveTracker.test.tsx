import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { AccessibilityInfo, Pressable, Text } from "react-native";
import { LiveTracker } from "../tactile/LiveTracker";
import { H, flush, heavy } from "./util";

const STEPS = ["주문 접수", "준비 중", "가는 중", "도착"];

function Host() {
  const [at, setAt] = useState(0);
  return (
    <>
      <LiveTracker steps={STEPS} current={at} eta="약 8분 남음" />
      <Pressable onPress={() => setAt((v) => v + 1)}>
        <Text>다음 단계</Text>
      </Pressable>
    </>
  );
}

describe("LiveTracker", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("지금 단계와 남은 시간을 보여 준다", async () => {
    render(<Host />);
    await flush(100);
    expect(screen.getByLabelText("지금 단계 주문 접수, 1/4")).toBeTruthy();
    expect(screen.getByText("약 8분 남음")).toBeTruthy();
  });

  it("단계가 넘어가면 selection, 마지막엔 Heavy 이고 남은 시간을 숨긴다", async () => {
    render(<Host />);
    await flush(100);
    fireEvent.press(screen.getByText("다음 단계"));
    await flush(600);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith("지금 단계 준비 중");
    fireEvent.press(screen.getByText("다음 단계"));
    await flush(600);
    fireEvent.press(screen.getByText("다음 단계"));
    await flush(600);
    expect(H.selectionAsync).toHaveBeenCalledTimes(2);
    expect(heavy()).toBe(1);
    expect(screen.getByLabelText("지금 단계 도착, 4/4")).toBeTruthy();
    expect(screen.queryByText("약 8분 남음")).toBeNull();
  });
});
