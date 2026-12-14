import { fireEvent, render, screen } from "@testing-library/react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { ScrubbingChart } from "../tactile/ScrubbingChart";
import { flush, H, light } from "./util";

// 폭 332 → 점 간격 50 (PAD 16): x = 16, 66, 116, 166, 216, 266, 316
const week = [
  { label: "월", value: 4200 },
  { label: "화", value: 6100 },
  { label: "수", value: 3000 }, // 최저
  { label: "목", value: 5000 },
  { label: "금", value: 9800 }, // 최고
  { label: "토", value: 7000 },
  { label: "일", value: 5500 },
];

function setup() {
  const onScrub = jest.fn();
  render(<ScrubbingChart points={week} onScrub={onScrub} format={(v) => `${v.toLocaleString()}보`} accessibilityLabel="이번 주 걸음 수" />);
  const chart = screen.getByRole("adjustable", { name: "이번 주 걸음 수" });
  const plot = chart.findAll((n) => typeof n.type === "string" && !!n.props.onLayout)[0];
  fireEvent(plot, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 332, height: 200 } } });
  return { onScrub, chart };
}

const scrub = (xs: number[]) =>
  fireGestureHandler(getByGestureTestId("tactile-scrub"), [
    { state: State.BEGAN, x: xs[0], y: 100 },
    { state: State.ACTIVE, x: xs[0], y: 100 },
    ...xs.slice(1).map((x) => ({ x, y: 100 })),
    { state: State.END, x: xs[xs.length - 1], y: 100 },
  ]);

describe("ScrubbingChart", () => {
  it("문지르면 점마다 selectionClick, 최고·최저점은 lightImpact, 같은 점 안에선 다시 울리지 않는다", async () => {
    const { onScrub } = setup();
    scrub([20, 30, 66, 116, 166, 216, 220]);
    await flush(100);
    // 월 → 화 → 수(최저) → 목 → 금(최고), 같은 점(20→30, 216→220)은 한 번
    expect(onScrub.mock.calls.slice(0, 5).map(([i]) => i)).toEqual([0, 1, 2, 3, 4]);
    expect(H.selectionAsync).toHaveBeenCalledTimes(3);
    expect(light()).toBe(2);
    expect(onScrub).toHaveBeenLastCalledWith(null); // 손을 떼면 툴팁 사라짐
  });

  it("손가락을 대고 움직이기 시작한 그 자리의 점부터 바로 고른다 (최고점이면 lightImpact)", async () => {
    const { onScrub } = setup();
    // fireGestureHandler 는 끝에 END 를 자동으로 붙이므로, 시작 이벤트만으로 고른 점을 확인한다
    fireGestureHandler(getByGestureTestId("tactile-scrub"), [
      { state: State.BEGAN, x: 216, y: 100 },
      { state: State.ACTIVE, x: 216, y: 100 },
    ]);
    await flush(50);
    expect(onScrub.mock.calls[0]).toEqual([4]);
    expect(light()).toBe(1);
  });

  it("스크린리더는 위·아래 쓸기로 점을 옮기며 값을 읽는다", () => {
    const { chart } = setup();
    expect(chart.props.accessibilityValue.text).toBe("일, 5,500보");
    fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("금, 9,800보, 최고");
  });
});
