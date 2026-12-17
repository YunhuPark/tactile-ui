import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView, Text } from "react-native";
import { SnapCarousel } from "../tactile/SnapCarousel";
import { layout } from "./gesture";
import { H } from "./util";

const onChange = jest.fn();

function setup() {
  onChange.mockClear();
  render(<SnapCarousel data={["바다", "숲", "밤"]} keyOf={(p) => p} onChange={onChange} renderItem={(p) => <Text>{p}</Text>} />);
  layout(dots(), 375, 224);
}
const dots = () => screen.getByRole("adjustable", { name: "사진" });
const scroll = (x: number) =>
  act(() => {
    fireEvent.scroll(screen.UNSAFE_getByType(ScrollView), { nativeEvent: { contentOffset: { x, y: 0 } } });
  });

describe("SnapCarousel", () => {
  it("한 장 넘어갈 때마다 selection 한 번, 몇 번째인지 바뀐다", () => {
    setup();
    expect(dots().props.accessibilityValue).toEqual({ text: "1 / 3" });
    scroll(100); // 아직 첫 장
    expect(onChange).not.toHaveBeenCalled();
    scroll(200);
    scroll(330); // 375 × 0.88
    expect(onChange.mock.calls).toEqual([[1]]);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(dots().props.accessibilityValue).toEqual({ text: "2 / 3" });
  });

  it("끝에서 더 당겨도 마지막 장에 머문다", () => {
    setup();
    scroll(9999);
    expect(onChange.mock.calls).toEqual([[2]]);
  });

  it("스크린리더 동작으로 옆 장으로 간다", () => {
    setup();
    const to = jest.spyOn(screen.UNSAFE_getByType(ScrollView).instance, "scrollTo").mockImplementation(() => {});
    fireEvent(dots(), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    expect(to).not.toHaveBeenCalled();
    fireEvent(dots(), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    expect(to).toHaveBeenCalledWith({ x: 330, animated: true });
  });
});
