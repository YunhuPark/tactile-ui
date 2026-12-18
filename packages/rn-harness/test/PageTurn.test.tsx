import { fireEvent, render, screen } from "@testing-library/react-native";
import { PageTurn } from "../tactile/PageTurn";
import { H, flush, light } from "./util";

const PAGES = ["첫 장 이야기", "둘째 장 이야기", "셋째 장 이야기"];
const book = () => screen.getByRole("adjustable");

describe("PageTurn", () => {
  it("다음으로 넘기면 selection, 마지막에서 더 넘기면 Light 로 버틴다", async () => {
    render(<PageTurn pages={PAGES} label="아침 산책" />);
    expect(book().props.accessibilityLabel).toBe("아침 산책, 1/3쪽");
    fireEvent(book(), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(800);
    expect(book().props.accessibilityLabel).toBe("아침 산책, 2/3쪽");
    expect(screen.getByText("둘째 장 이야기")).toBeTruthy();
    expect(screen.queryByText("첫 장 이야기")).toBeNull();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent(book(), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(800);
    fireEvent(book(), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(800);
    expect(book().props.accessibilityLabel).toBe("아침 산책, 3/3쪽");
    expect(light()).toBe(1);
    fireEvent(book(), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await flush(800);
    expect(book().props.accessibilityLabel).toBe("아침 산책, 2/3쪽");
  });
});
