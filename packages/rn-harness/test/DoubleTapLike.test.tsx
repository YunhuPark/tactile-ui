import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { View } from "react-native";
import { DoubleTapLike } from "../tactile/DoubleTapLike";
import { flush, H, medium } from "./util";

function App({ start = false }: { start?: boolean }) {
  const [liked, setLiked] = useState(start);
  return (
    <DoubleTapLike liked={liked} onChange={setLiked}>
      <View />
    </DoubleTapLike>
  );
}
const photo = () => screen.getByTestId("tactile-double-tap", { includeHiddenElements: true });
const tap = (x = 100, y = 120) => fireEvent.press(photo(), { nativeEvent: { locationX: x, locationY: y } });
const liked = () => screen.getByRole("togglebutton", { name: "좋아요" }).props.accessibilityState.checked;
const hearts = () => screen.queryAllByText("♥\uFE0E", { includeHiddenElements: true }).filter((t) => t.props.style.some?.((s: { fontSize?: number }) => s?.fontSize === 104)).length;
const pause = (ms: number) => act(() => void jest.advanceTimersByTime(ms));

describe("DoubleTapLike", () => {
  it("두 번 누르면 하트가 튀었다 사라지고 좋아요가 켜진다", async () => {
    render(<App />);
    tap();
    pause(120);
    tap(104, 118);
    expect(liked()).toBe(true);
    expect(hearts()).toBe(1);
    expect(medium()).toBe(1);
    await flush(1300);
    expect(hearts()).toBe(0);
  });

  it("이미 켜져 있으면 두 번 눌러도 꺼지지 않는다", () => {
    render(<App start />);
    tap();
    pause(120);
    tap();
    expect(liked()).toBe(true);
  });

  it("느리게 두 번, 또는 멀리 떨어진 두 번은 치지 않는다", () => {
    render(<App />);
    tap();
    pause(500);
    tap();
    pause(100);
    tap(250, 300);
    expect(liked()).toBe(false);
  });

  it("하트 버튼으로 켜고 끈다", () => {
    render(<App />);
    fireEvent.press(screen.getByRole("togglebutton", { name: "좋아요" }));
    expect(liked()).toBe(true);
    fireEvent.press(screen.getByRole("togglebutton", { name: "좋아요" }));
    expect(liked()).toBe(false);
    expect(medium()).toBe(1);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });
});
