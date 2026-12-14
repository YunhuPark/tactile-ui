import { act } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";

export const H = Haptics as jest.Mocked<typeof Haptics>;
export const heavy = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Heavy).length;
export const medium = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Medium).length;

/** 프라미스가 풀린 뒤에 잡히는 다음 타이머까지 돌도록 50ms씩 나눠 흘린다. */
export const flush = async (ms = 2000) => {
  for (let t = 0; t < ms; t += 50) {
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
  }
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => {
  jest.useRealTimers();
});
export const light = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Light).length;
