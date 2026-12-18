import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { FlipCard } from "../tactile/FlipCard";
import { flush, light } from "./util";

describe("FlipCard", () => {
  it("누르면 뒷면이 되고 Light 한 번, 다시 누르면 앞면", async () => {
    render(<FlipCard label="오늘의 카드" front={<Text>눌러서 뒤집기</Text>} back={<Text>작은 행운</Text>} />);
    const card = screen.getByRole("button", { name: "오늘의 카드, 앞면. 눌러서 뒤집기" });
    expect(card.props.accessibilityState.checked).toBe(false);
    fireEvent.press(card);
    await flush(1000);
    expect(screen.getByRole("button", { name: "오늘의 카드, 뒷면. 눌러서 뒤집기" }).props.accessibilityState.checked).toBe(true);
    expect(light()).toBe(1);
    fireEvent.press(screen.getByRole("button"));
    await flush(1000);
    expect(screen.getByRole("button", { name: "오늘의 카드, 앞면. 눌러서 뒤집기" })).toBeTruthy();
  });

  it("바깥에서 앞뒤를 정하면 그대로 따르고 onFlip 으로 알린다", () => {
    const onFlip = jest.fn();
    render(<FlipCard label="카드" flipped front={<Text>앞</Text>} back={<Text>뒤</Text>} onFlip={onFlip} />);
    fireEvent.press(screen.getByRole("button", { name: "카드, 뒷면. 눌러서 뒤집기" }));
    expect(onFlip).toHaveBeenCalledWith(false);
    expect(screen.getByRole("button", { name: "카드, 뒷면. 눌러서 뒤집기" })).toBeTruthy();
  });
});
