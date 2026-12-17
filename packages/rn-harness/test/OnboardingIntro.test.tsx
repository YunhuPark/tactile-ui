import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions, ScrollView } from "react-native";
import { OnboardingIntro } from "../tactile/OnboardingIntro";
import { flush, H, medium } from "./util";

const onDone = jest.fn();
const pages = ["하나", "둘", "셋"].map((title) => ({ art: null, title, text: `${title} 설명` }));
const W = Dimensions.get("window").width;

function setup() {
  onDone.mockClear();
  render(<OnboardingIntro pages={pages} onDone={onDone} />);
  const view = screen.UNSAFE_getByType(ScrollView);
  const scroll = (x: number) =>
    act(() => {
      fireEvent.scroll(view, { nativeEvent: { contentOffset: { x, y: 0 } } });
    });
  jest.spyOn(view.instance, "scrollTo").mockImplementation((p) => scroll((p as { x: number }).x));
  return { scroll };
}
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));

describe("OnboardingIntro", () => {
  it("다음으로 끝까지 넘기면 시작하기가 되고, 열린 뒤 한 번만 끝난다", async () => {
    setup();
    expect(screen.getByLabelText("3장 중 1번째")).toBeTruthy();
    press("다음");
    press("다음");
    expect(screen.getByLabelText("3장 중 3번째")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "건너뛰기" })).toBeNull();
    expect(H.selectionAsync).toHaveBeenCalledTimes(2);
    press("시작하기");
    expect(onDone).not.toHaveBeenCalled(); // 열리는 동안에는 아직
    expect(medium()).toBe(1);
    await flush(1500);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("옆으로 밀면 그 장만 스크린리더가 읽는다", () => {
    const { scroll } = setup();
    scroll(W);
    expect(screen.getByText("둘")).toBeTruthy();
    expect(screen.queryByText("하나")).toBeNull();
  });

  it("건너뛰면 끝난다", async () => {
    setup();
    press("건너뛰기");
    await flush(1500);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
