import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ExpandableTile } from "../tactile/ExpandableTile";
import { layout } from "./gesture";
import { flush, H } from "./util";

const head = () => screen.getByRole("button", { name: "배송 안내" });

describe("ExpandableTile", () => {
  it("누르면 펼쳐지고 다시 누르면 접혀 내용이 빠진다", async () => {
    const onChange = jest.fn();
    render(
      <ExpandableTile title="배송 안내" onChange={onChange}>
        <Text>이틀 안에 도착해요</Text>
      </ExpandableTile>,
    );
    expect(screen.queryByText("이틀 안에 도착해요")).toBeNull();
    expect(head().props.accessibilityState.expanded).toBe(false);

    fireEvent.press(head());
    layout(screen.getByText("이틀 안에 도착해요"), 311, 80);
    await flush(1000);
    expect(head().props.accessibilityState.expanded).toBe(true);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);

    fireEvent.press(head());
    await flush(1200);
    expect(screen.queryByText("이틀 안에 도착해요")).toBeNull();
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it("접히는 도중에 다시 누르면 내용이 남아 있다", async () => {
    render(
      <ExpandableTile title="배송 안내" initiallyExpanded>
        <Text>이틀 안에 도착해요</Text>
      </ExpandableTile>,
    );
    expect(screen.getByText("이틀 안에 도착해요")).toBeTruthy();
    fireEvent.press(head());
    await flush(100);
    fireEvent.press(head());
    await flush(1200);
    expect(screen.getByText("이틀 안에 도착해요")).toBeTruthy();
  });
});
