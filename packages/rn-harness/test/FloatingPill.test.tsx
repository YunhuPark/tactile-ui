import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { AccessibilityInfo, Text } from "react-native";
import { FloatingPillHost, type FloatingPillHandle } from "../tactile/FloatingPill";
import { flush, heavy, light } from "./util";

function setup() {
  const ref = createRef<FloatingPillHandle>();
  const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  render(
    <FloatingPillHost ref={ref}>
      <Text>홈</Text>
    </FloatingPillHost>,
  );
  return { ref, announce };
}

describe("FloatingPill", () => {
  it("show → 작은 알약 + 상태 낭독, 탭하면 lightImpact 와 함께 펼쳐져 상세가 보인다", async () => {
    const { ref, announce } = setup();
    expect(screen.queryByRole("button")).toBeNull();
    act(() => ref.current!.show({ title: "배달 중", detail: "12분 후 도착", progress: 0.4 }));
    await flush(400);
    const pill = screen.getByRole("button", { name: "배달 중, 12분 후 도착" });
    expect(announce).toHaveBeenLastCalledWith("배달 중, 12분 후 도착");
    expect(pill.props.accessibilityState.expanded).toBe(false);
    expect(screen.queryByText("12분 후 도착")).toBeNull();
    fireEvent.press(pill);
    await flush(400);
    expect(light()).toBe(1);
    expect(screen.getByRole("button").props.accessibilityState.expanded).toBe(true);
    expect(screen.getByText("12분 후 도착")).toBeTruthy();
    fireEvent.press(screen.getByRole("button"));
    expect(light()).toBe(1); // 접을 때는 조용히
  });

  it("update 는 내용만 바꾸고, complete 는 heavyImpact + 펼침 후 저절로 사라진다", async () => {
    const { ref, announce } = setup();
    act(() => ref.current!.show({ title: "업로드 중", progress: 0.1 }));
    act(() => ref.current!.update({ detail: "3/10" }));
    expect(screen.getByRole("button", { name: "업로드 중, 3/10" })).toBeTruthy();
    expect(announce).toHaveBeenLastCalledWith("업로드 중, 3/10");
    act(() => ref.current!.complete("업로드 완료", "10장"));
    expect(heavy()).toBe(1);
    expect(screen.getByRole("button", { name: "업로드 완료, 10장" }).props.accessibilityState.expanded).toBe(true);
    await flush(2000);
    expect(screen.getByRole("button")).toBeTruthy();
    await flush(1000);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
