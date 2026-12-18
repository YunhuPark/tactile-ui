import { fireEvent, render, screen } from "@testing-library/react-native";
import { createRef, useState } from "react";
import { AccessibilityInfo, Text, type View } from "react-native";
import { GooeySegmentedControl } from "../tactile/GooeySegmented";
import { layout } from "./gesture";
import { flush, H } from "./util";

function App() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <GooeySegmentedControl labels={["오늘", "이번 주", "이번 달"]} selected={tab} onChange={setTab} />
      <Text>선택 {tab}</Text>
    </>
  );
}

const cell = (name: string) => screen.getByRole("tab", { name });
const lit = () => ["오늘", "이번 주", "이번 달"].filter((n) => cell(n).props.accessibilityState.selected);
const indicatorWidth = () => {
  const w = screen.getByTestId("tactile-gooey-indicator").props.style.width;
  return typeof w === "number" ? w : w.__getValue();
};
// 트랙 335 - 양끝 여백 8 = 327, 한 칸 109
const SEG = 109;

function renderApp() {
  render(<App />);
  layout(screen.getByTestId("tactile-gooey-track"), 335, 48);
}

describe("GooeySegmentedControl", () => {
  it("탭을 바꾸면 선택이 옮겨 가고 selection 햅틱이 한 번만 온다", async () => {
    renderApp();
    expect(lit()).toEqual(["오늘"]);
    fireEvent.press(cell("이번 달"));
    await flush(1500);
    expect(lit()).toEqual(["이번 달"]);
    expect(screen.getByText("선택 2")).toBeTruthy();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(indicatorWidth()).toBeCloseTo(SEG, 0);
  });

  it("같은 탭 다시 누르면 콜백도 햅틱도 중복되지 않는다", async () => {
    renderApp();
    fireEvent.press(cell("오늘"));
    await flush(300);
    expect(lit()).toEqual(["오늘"]);
    expect(H.selectionAsync).not.toHaveBeenCalled();
  });

  it("이동 중에는 인디케이터가 한 칸보다 넓게 늘어난다", async () => {
    renderApp();
    fireEvent.press(cell("이번 달"));
    await flush(120);
    expect(indicatorWidth()).toBeGreaterThan(SEG * 1.15);
    await flush(1500);
    expect(indicatorWidth()).toBeCloseTo(SEG, 0);
  });

  it("segmentRefs 로 칸마다 ref 가 붙는다", () => {
    const refs = [createRef<View>(), createRef<View>(), createRef<View>()];
    render(<GooeySegmentedControl labels={["오늘", "이번 주", "이번 달"]} selected={0} onChange={() => {}} segmentRefs={refs} />);
    for (const r of refs) expect(r.current).not.toBeNull();
    expect(new Set(refs.map((r) => r.current)).size).toBe(3);
  });

  it("동작 줄이기면 늘어나지 않고 바로 최종 위치다", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    renderApp();
    await flush(100);
    fireEvent.press(cell("이번 주"));
    await flush(100);
    expect(lit()).toEqual(["이번 주"]);
    expect(indicatorWidth()).toBeCloseTo(SEG, 0);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });
});
