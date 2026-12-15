import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { demoHabits, demoSleep, demoSteps, HealthDashboard } from "../tactile/HealthHabitKit";
import { flush, H, heavy } from "./util";

describe("HealthHabitKit", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("오늘 걸음·지난밤 수면을 보여 주고, 탭은 걸음·수면·습관", () => {
    render(<HealthDashboard steps={demoSteps} sleep={demoSleep} habits={demoHabits} />);
    expect(screen.getByText("9,030걸음")).toBeTruthy();
    expect(screen.getByText("목표까지 970걸음")).toBeTruthy();
    expect(screen.getByText("7시간 36분")).toBeTruthy();
    for (const t of ["걸음", "수면", "습관"]) expect(screen.getByRole("tab", { name: t })).toBeTruthy();
    expect(screen.getByRole("adjustable", { name: "이번 주 걸음 수" })).toBeTruthy();
  });

  it("습관 토글은 selectionClick + onHabitChanged, 마지막 하나를 채우면 heavy 축하", async () => {
    const onHabitChanged = jest.fn();
    render(<HealthDashboard steps={demoSteps} sleep={demoSleep} habits={demoHabits} initialDone={["water", "stretch", "walk"]} onHabitChanged={onHabitChanged} />);
    expect(screen.getByLabelText("오늘 습관 5개 중 3개 완료")).toBeTruthy();
    fireEvent.press(screen.getByRole("switch", { name: "비타민 챙기기" }));
    await flush(300);
    expect(onHabitChanged).toHaveBeenCalledWith(demoHabits[3], true);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(heavy()).toBe(0);
    expect(screen.getByText("남은 습관 1개")).toBeTruthy();
    fireEvent.press(screen.getByRole("switch", { name: "자기 전 휴대폰 내려놓기" }));
    await flush(300);
    expect(heavy()).toBe(1);
    expect(screen.getByText("오늘 습관을 모두 지켰어요 🎉")).toBeTruthy();
    expect(screen.getByLabelText("오늘 습관 5개 중 5개 완료")).toBeTruthy();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith("오늘 습관을 모두 지켰어요");
    // 하나를 끄고 다시 켜면 또 축하
    fireEvent.press(screen.getByRole("switch", { name: "물 8잔 마시기" }));
    await flush(300);
    expect(screen.getByText("남은 습관 1개")).toBeTruthy();
    fireEvent.press(screen.getByRole("switch", { name: "물 8잔 마시기" }));
    await flush(300);
    expect(heavy()).toBe(2);
  });

  it("차트를 스크린리더로 넘기면 그날 값이 카드 제목·숫자에 반영된다", async () => {
    render(<HealthDashboard steps={demoSteps} sleep={demoSleep} habits={demoHabits} />);
    const chart = screen.getByRole("adjustable", { name: "이번 주 걸음 수" });
    fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await flush(100);
    expect(screen.getByText(/요일 걸음$/)).toBeTruthy();
  });
});
