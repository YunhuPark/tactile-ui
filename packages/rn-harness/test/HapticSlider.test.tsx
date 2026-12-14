import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { HapticSlider, HapticStepper } from "../tactile/HapticSlider";
import { drag, layout } from "./gesture";
import { flush, H, medium } from "./util";

function Slider({ onChange = jest.fn() }: { onChange?: jest.Mock }) {
  const [v, setV] = useState(50);
  return (
    <HapticSlider
      value={v}
      min={0}
      max={100}
      step={10}
      format={(x) => `${x}%`}
      accessibilityLabel="밝기"
      onValueChange={(x) => {
        onChange(x);
        setV(x);
      }}
    />
  );
}

describe("HapticSlider", () => {
  it("끌면 눈금을 지날 때마다 selectionClick, 끝에 닿으면 medium 한 번", async () => {
    const onChange = jest.fn();
    render(<Slider onChange={onChange} />);
    const s = screen.getByRole("adjustable", { name: "밝기" });
    layout(s, 328, 56); // 이동 폭 300px → 눈금 30px
    drag(s, 400, 0, { steps: 20 }); // 50 → 100
    await flush(800);
    expect(onChange.mock.calls.map(([x]) => x)).toEqual([60, 70, 80, 90, 100]);
    expect(H.selectionAsync).toHaveBeenCalledTimes(5);
    expect(medium()).toBe(1);
    expect(screen.getByRole("adjustable", { name: "밝기" }).props.accessibilityValue.text).toBe("100%");
  });

  it("같은 눈금 안에서 움직이면 햅틱이 없다", async () => {
    render(<Slider />);
    const s = screen.getByRole("adjustable", { name: "밝기" });
    layout(s, 328, 56);
    drag(s, 10, 0);
    await flush(400);
    expect(H.selectionAsync).not.toHaveBeenCalled();
  });

  it("스크린리더 increment/decrement 로 한 눈금씩", async () => {
    const onChange = jest.fn();
    render(<Slider onChange={onChange} />);
    const s = screen.getByRole("adjustable", { name: "밝기" });
    fireEvent(s, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    fireEvent(screen.getByRole("adjustable", { name: "밝기" }), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    expect(onChange.mock.calls.map(([x]) => x)).toEqual([60, 50]);
  });
});

describe("HapticStepper", () => {
  function Host() {
    const [n, setN] = useState(9);
    return <HapticStepper value={n} onValueChange={setN} min={1} max={10} accessibilityLabel="수량" />;
  }

  it("늘리면 selectionClick, 끝에서 더 누르면 값은 그대로 medium", async () => {
    render(<Host />);
    fireEvent.press(screen.getByRole("button", { name: "늘리기" }));
    await flush(200);
    expect(screen.getByRole("adjustable", { name: "수량" }).props.accessibilityValue.now).toBe(10);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("button", { name: "늘리기" }));
    expect(screen.getByRole("adjustable", { name: "수량" }).props.accessibilityValue.now).toBe(10);
    expect(medium()).toBe(1);
  });
});
