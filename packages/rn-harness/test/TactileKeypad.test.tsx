import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { PinInput, type PinInputHandle } from "../tactile/TactileKeypad";
import { flush, H, heavy, medium } from "./util";
import * as Haptics from "expo-haptics";

const press = (label: string) => {
  const key = screen.getByRole("button", { name: label });
  fireEvent(key, "pressIn");
  fireEvent.press(key);
};
const light = () => H.impactAsync.mock.calls.filter(([s]) => s === Haptics.ImpactFeedbackStyle.Light).length;

describe("TactileKeypad · PinInput", () => {
  it("누를 때마다 light, 다 채우면 heavy 와 함께 onComplete(코드)", () => {
    const done = jest.fn();
    render(<PinInput length={4} onComplete={done} />);
    for (const d of ["1", "2", "3"]) press(d);
    expect(screen.getByLabelText("4자리 중 3자리 입력됨")).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    press("4");
    expect(done).toHaveBeenCalledWith("1234");
    expect(light()).toBe(4);
    expect(heavy()).toBe(1);
  });

  it("지우기는 마지막 자리만 지우고, 다 찬 뒤 더 눌러도 무시한다", () => {
    const done = jest.fn();
    render(<PinInput length={2} onComplete={done} />);
    press("5");
    press("지우기");
    expect(screen.getByLabelText("2자리 중 0자리 입력됨")).toBeTruthy();
    press("7");
    press("8");
    press("9");
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).toHaveBeenCalledWith("78");
  });

  it("shake() 는 medium 한 번 후 입력을 비운다", async () => {
    const ref = createRef<PinInputHandle>();
    render(<PinInput ref={ref} length={4} onComplete={() => {}} />);
    for (const d of ["1", "2", "3", "4"]) press(d);
    let p: Promise<void> | undefined;
    act(() => {
      p = ref.current!.shake();
    });
    await flush(600);
    await act(async () => {
      await p;
    });
    expect(medium()).toBe(1);
    expect(ref.current!.code()).toBe("");
    expect(screen.getByLabelText("4자리 중 0자리 입력됨")).toBeTruthy();
  });

  it("shuffle 이어도 0–9 가 한 번씩 있다", () => {
    render(<PinInput shuffle onComplete={() => {}} />);
    for (let d = 0; d <= 9; d++) expect(screen.getAllByRole("button", { name: String(d) })).toHaveLength(1);
  });
});
