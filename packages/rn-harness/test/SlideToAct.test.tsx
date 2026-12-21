import { fireEvent, render, screen } from "@testing-library/react-native";
import { SlideToAct } from "../tactile/SlideToAct";
import { drag, layout } from "./gesture";
import { H, heavy, medium, flush } from "./util";

/** 손잡이: 끌기 핸들러를 가진 칸 */
const knob = () => screen.UNSAFE_root.findAll((n) => typeof n.props.onResponderMove === "function")[0];

describe("SlideToAct", () => {
  it("끝까지 밀면 임계점 medium → 완료 heavy, onComplete 한 번", async () => {
    const done = jest.fn(() => Promise.resolve());
    render(<SlideToAct label="밀어서 송금하기" onComplete={done} />);
    const track = screen.getByRole("button", { name: "밀어서 송금하기" });
    layout(track, 335, 60);
    drag(knob(), 400, 0);
    await flush();
    expect(done).toHaveBeenCalledTimes(1);
    expect(medium()).toBe(1);
    expect(heavy()).toBe(1);
    expect(screen.getByRole("button", { name: "완료" })).toBeTruthy();
  });

  it("임계점 전에 놓으면 실행하지 않고 햅틱도 없다", async () => {
    const done = jest.fn();
    render(<SlideToAct label="밀어서 송금하기" onComplete={done} />);
    layout(screen.getByRole("button", { name: "밀어서 송금하기" }), 335, 60);
    drag(knob(), 150, 0);
    await flush();
    expect(done).not.toHaveBeenCalled();
    expect(H.impactAsync).not.toHaveBeenCalled();
  });

  it("실패하면 처음으로 돌아가 다시 밀 수 있다", async () => {
    const done = jest.fn(() => Promise.reject(new Error("x")));
    render(<SlideToAct label="밀어서 송금하기" onComplete={done} />);
    layout(screen.getByRole("button", { name: "밀어서 송금하기" }), 335, 60);
    drag(knob(), 400, 0);
    await flush();
    expect(heavy()).toBe(0);
    expect(screen.getByRole("button", { name: "밀어서 송금하기" }).props.accessibilityState.disabled).toBe(false);
  });

  it("스크린리더 activate 로 바로 실행된다", async () => {
    const done = jest.fn();
    render(<SlideToAct label="밀어서 송금하기" onComplete={done} />);
    const track = screen.getByRole("button", { name: "밀어서 송금하기" });
    layout(track, 335, 60);
    fireEvent(track, "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush();
    expect(done).toHaveBeenCalledTimes(1);
  });
});
