import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { HoldCompare } from "../tactile/HoldCompare";
import { flush, light } from "./util";

const box = () => screen.getByRole("button", { name: "보정한 사진. 누르고 있으면 원본" });

describe("HoldCompare", () => {
  it("누르고 있는 동안만 원본, 떼면 돌아온다. 누를 때 Light", async () => {
    render(<HoldCompare label="보정한 사진" before={<Text>전</Text>} after={<Text>후</Text>} />);
    expect(screen.getByText("적용")).toBeTruthy();
    fireEvent(box(), "pressIn");
    await flush(300);
    expect(screen.getByText("원본")).toBeTruthy();
    expect(box().props.accessibilityState.checked).toBe(true);
    expect(light()).toBe(1);
    fireEvent(box(), "pressOut");
    await flush(300);
    expect(screen.getByText("적용")).toBeTruthy();
    expect(box().props.accessibilityState.checked).toBe(false);
  });

  it("스크린리더는 두 번 탭으로 켜고 끈다", () => {
    render(<HoldCompare label="보정한 사진" before={<Text>전</Text>} after={<Text>후</Text>} />);
    fireEvent(box(), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    expect(box().props.accessibilityState.checked).toBe(true);
    fireEvent(box(), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    expect(box().props.accessibilityState.checked).toBe(false);
  });
});
