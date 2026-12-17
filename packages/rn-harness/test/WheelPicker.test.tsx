import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { WheelPicker } from "../tactile/WheelPicker";
import { H } from "./util";

const onChange = jest.fn();
function setup() {
  onChange.mockClear();
  render(<WheelPicker columns={[["오늘", "내일", "모레"], ["9시", "10시", "11시"]]} labels={["날짜", "시간"]} initial={[0, 1]} onChange={onChange} />);
}
const wheel = (name: string) => screen.getByRole("adjustable", { name });
const turn = (column: number, y: number) =>
  act(() => {
    fireEvent.scroll(screen.UNSAFE_getAllByType(ScrollView)[column], { nativeEvent: { contentOffset: { x: 0, y } } });
  });

describe("WheelPicker", () => {
  it("한 칸 지날 때마다 selection, 다른 열은 그대로다", () => {
    setup();
    expect(wheel("시간").props.accessibilityValue).toEqual({ text: "10시" });
    turn(0, 15); // 아직 첫 칸
    expect(onChange).not.toHaveBeenCalled();
    turn(0, 44);
    turn(0, 88);
    expect(onChange.mock.calls).toEqual([[[1, 1]], [[2, 1]]]);
    expect(H.selectionAsync).toHaveBeenCalledTimes(2);
    turn(1, 999);
    expect(onChange).toHaveBeenLastCalledWith([2, 2]);
  });

  it("스크린리더는 늘리기·줄이기로 고르고, 끝에서는 멈춘다", () => {
    setup();
    const to = jest.spyOn(screen.UNSAFE_getAllByType(ScrollView)[0].instance, "scrollTo").mockImplementation(() => {});
    fireEvent(wheel("날짜"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    expect(to).not.toHaveBeenCalled();
    fireEvent(wheel("날짜"), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    expect(to).toHaveBeenCalledWith({ y: 44, animated: true });
  });

  it("보이는 칸을 누르면 그 칸으로 돌아간다", () => {
    setup();
    const to = jest.spyOn(screen.UNSAFE_getAllByType(ScrollView)[0].instance, "scrollTo").mockImplementation(() => {});
    fireEvent.press(screen.getByText("모레"));
    expect(to).toHaveBeenCalledWith({ y: 88, animated: true });
  });
});
