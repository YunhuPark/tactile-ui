import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Animated, Text } from "react-native";
import { FilterChips, FilterFade } from "../tactile/FilterChips";
import { flush, H } from "./util";

function App() {
  const [on, setOn] = useState<number[]>([]);
  return (
    <>
      <FilterChips labels={["새로운", "저장한"]} selected={on} onChange={setOn} />
      <FilterFade trigger={on.join()}>
        <Text>결과 {on.join()}</Text>
      </FilterFade>
    </>
  );
}
const chip = (name: string) => screen.getByRole("button", { name });
const lit = () => ["전체", "새로운", "저장한"].filter((n) => chip(n).props.accessibilityState.selected);

describe("FilterChips", () => {
  it("여러 개를 함께 켜고, 전체를 누르면 모두 꺼진다", async () => {
    render(<App />);
    expect(lit()).toEqual(["전체"]);
    fireEvent.press(chip("저장한"));
    fireEvent.press(chip("새로운"));
    await flush(400);
    expect(lit()).toEqual(["새로운", "저장한"]);
    expect(screen.getByText("결과 0,1")).toBeTruthy(); // 번호 순서대로
    fireEvent.press(chip("새로운"));
    expect(lit()).toEqual(["저장한"]);
    fireEvent.press(chip("전체"));
    expect(lit()).toEqual(["전체"]);
    expect(H.selectionAsync).toHaveBeenCalledTimes(4);
  });

  it("결과는 바뀐 순간 흐려졌다가 다시 떠오른다", async () => {
    render(<App />);
    await flush(100);
    const opacity = () => {
      let n = screen.getByText(/^결과/).parent;
      while (n && n.props.style?.opacity === undefined) n = n.parent;
      const o = n!.props.style.opacity;
      return typeof o === "number" ? o : o.__getValue();
    };
    expect(opacity()).toBe(1);
    const spring = jest.spyOn(Animated, "spring");
    fireEvent.press(chip("새로운"));
    expect(opacity()).toBeLessThan(0.5);
    expect(spring.mock.calls.some(([, to]) => to.useNativeDriver && to.toValue === 1)).toBe(true);
    await flush(1000);
  });
});
