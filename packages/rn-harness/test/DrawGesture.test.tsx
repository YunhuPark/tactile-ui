// 그림·글쓰기 분야 화면의 손짓: 두 손가락 톡 = 되돌리기(점이 남지 않는다), 벌리기 = 확대
import { act, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { TactileAppShell } from "../tactile/Frame51";

type P = [number, number];
const ev = (pts: P[], at: number, start: P[] = pts) => {
  const touchBank = pts.map(([x, y], i) => ({
    touchActive: true, startPageX: start[i][0], startPageY: start[i][1], startTimeStamp: 0,
    currentPageX: x, currentPageY: y, currentTimeStamp: at, previousPageX: x, previousPageY: y, previousTimeStamp: at - 16,
  }));
  const touches = pts.map(([x, y], i) => ({ identifier: i, pageX: x, pageY: y, locationX: x, locationY: y, timestamp: at }));
  return {
    persist() {},
    nativeEvent: { touches, changedTouches: touches, timestamp: at, locationX: pts[0]?.[0] ?? 0, locationY: pts[0]?.[1] ?? 0, pageX: pts[0]?.[0] ?? 0, pageY: pts[0]?.[1] ?? 0 },
    touchHistory: { numberActiveTouches: pts.length, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: at, touchBank },
  };
};
const canvas = () => screen.getByLabelText("그림판. 두 손가락으로 톡 치면 되돌리기");
const fire = (name: string, e: ReturnType<typeof ev>) => act(() => canvas().props[name](e));
/** 획마다 같은 색 선분이 여러 개라, 그려진 색의 종류로 획을 센다(처음 두 획 파랑·주황, 새 획은 검정) */
const strokes = () => ["#1C7ED6", "#F59F00", "#191F28"].filter((c) => inks().has(c)).length;
const inks = () => {
  const found = new Set<string>();
  const walk = (n: ReturnType<typeof canvas>) => {
    const st = StyleSheet.flatten(n.props.style) as { backgroundColor?: string } | undefined;
    if (st?.backgroundColor) found.add(st.backgroundColor);
    n.children.forEach((c) => typeof c !== "string" && walk(c));
  };
  walk(canvas());
  return found;
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const down = async (at: number, first: P[], second?: P[]) => {
  await fire("onResponderGrant", ev(first, at));
  await fire("onResponderStart", ev(first, at));
  if (second) await fire("onResponderStart", ev(second, at + 25));
};

it("움직이지 않고 두 손가락으로 톡 치면 마지막 획이 사라진다", async () => {
  await render(<TactileAppShell />);
  expect(strokes()).toBe(2);
  await down(1000, [[100, 200]], [[100, 200], [180, 200]]);
  await fire("onResponderRelease", ev([], 1090));
  expect(strokes()).toBe(1);
  expect(screen.getByText("한 획 되돌렸어요")).toBeTruthy();
});

it("두 손가락이 한꺼번에 닿아도 점이 남지 않는다", async () => {
  await render(<TactileAppShell />);
  await down(1000, [[100, 200], [180, 200]]);
  await fire("onResponderRelease", ev([], 1090));
  expect(strokes()).toBe(1);
});

it("짧게 벌리면 확대만 되고 되돌리지 않는다", async () => {
  await render(<TactileAppShell />);
  await down(1000, [[140, 200]], [[140, 200], [180, 200]]);
  const from: P[] = [[140, 200], [180, 200]];
  await fire("onResponderMove", ev(from, 1040, from));
  await fire("onResponderMove", ev([[110, 200], [210, 200]], 1100, from));
  await fire("onResponderRelease", ev([], 1150));
  expect(strokes()).toBe(2);
  expect(screen.queryByText("한 획 되돌렸어요")).toBeNull();
});
