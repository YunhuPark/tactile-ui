import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";
import { createRef } from "react";
import { ConfettiBurst, type ConfettiBurstHandle } from "../tactile/ConfettiBurst";
import { flush, heavy } from "./util";

describe("ConfettiBurst", () => {
  it("burst() 는 heavy 한 번과 함께 조각을 띄우고, 시간이 지나면 모두 치운다", async () => {
    const ref = createRef<ConfettiBurstHandle>();
    render(
      <ConfettiBurst ref={ref} count={40} duration={1200}>
        <Text>송금 완료</Text>
      </ConfettiBurst>,
    );
    await flush(50); // 동작 줄이기 설정 조회
    act(() => ref.current!.burst());
    expect(heavy()).toBe(1);
    expect(ref.current!.activeParticles()).toBe(40);
    expect(screen.getByText("송금 완료")).toBeTruthy(); // 아래 내용은 그대로
    await flush(1500);
    expect(ref.current!.activeParticles()).toBe(0);
  });

  it("연속으로 터뜨리면 새 묶음으로 바꾼다 (조각이 끝없이 쌓이지 않음)", async () => {
    const ref = createRef<ConfettiBurstHandle>();
    render(<ConfettiBurst ref={ref} count={30}><Text>x</Text></ConfettiBurst>);
    await flush(50);
    act(() => ref.current!.burst());
    act(() => ref.current!.burst({ x: 10, y: 10 }));
    expect(ref.current!.activeParticles()).toBe(30);
    expect(heavy()).toBe(2);
  });

  it("'동작 줄이기' 설정이면 조각 없이 햅틱만", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const ref = createRef<ConfettiBurstHandle>();
    render(<ConfettiBurst ref={ref}><Text>x</Text></ConfettiBurst>);
    await flush(50);
    act(() => ref.current!.burst());
    expect(heavy()).toBe(1);
    expect(ref.current!.activeParticles()).toBe(0);
  });
});
