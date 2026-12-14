import { fireEvent, render, screen } from "@testing-library/react-native";
import { MorphingActionButton } from "../tactile/MorphingActionButton";
import { heavy, medium, flush } from "./util";

describe("MorphingActionButton", () => {
  it("성공: light → heavy, 완료 표시 후 원래 버튼으로", async () => {
    render(<MorphingActionButton label="결제하기" onPress={() => new Promise((r) => setTimeout(r, 500))} />);
    fireEvent.press(screen.getByRole("button", { name: "결제하기" }));
    expect(screen.getByRole("button", { name: "결제하기" }).props.accessibilityState.busy).toBe(true);
    await flush(800);
    expect(heavy()).toBe(1);
    expect(screen.getByRole("button", { name: "완료" })).toBeTruthy();
    await flush(3000);
    expect(screen.getByRole("button", { name: "결제하기" }).props.accessibilityState.disabled).toBe(false);
  });

  it("실패: medium 한 번, 실패 문구 후 다시 누를 수 있다", async () => {
    const pay = jest.fn(() => Promise.reject(new Error("x")));
    render(<MorphingActionButton label="결제하기" onPress={pay} />);
    fireEvent.press(screen.getByRole("button", { name: "결제하기" }));
    await flush(400);
    expect(medium()).toBe(1);
    expect(heavy()).toBe(0);
    expect(screen.getByRole("button", { name: "다시 시도해 주세요" })).toBeTruthy();
    await flush(3000);
    fireEvent.press(screen.getByRole("button", { name: "결제하기" }));
    expect(pay).toHaveBeenCalledTimes(2);
  });

  it("진행 중에는 다시 눌러도 한 번만 실행된다", async () => {
    const pay = jest.fn(() => new Promise<void>((r) => setTimeout(r, 1000)));
    render(<MorphingActionButton label="결제하기" onPress={pay} />);
    const b = screen.getByRole("button", { name: "결제하기" });
    fireEvent.press(b);
    fireEvent.press(b);
    await flush(3000);
    expect(pay).toHaveBeenCalledTimes(1);
  });
});
