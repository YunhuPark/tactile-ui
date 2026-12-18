import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { DragPin } from "../tactile/DragPin";
import { H, flush } from "./util";

const SPOTS = [
  { x: 140, y: 100, label: "역 1번 출구 앞" },
  { x: 300, y: 228, label: "공원 정문" },
  { x: 430, y: 372, label: "도서관 건너편" },
];

function Host() {
  const [at, setAt] = useState(1);
  return <DragPin spots={SPOTS} value={at} onChange={setAt} height={300} />;
}

describe("DragPin", () => {
  it("스크린리더는 늘리기·줄이기로 장소를 하나씩 옮기고, 옮길 때 Medium", async () => {
    render(<Host />);
    const pin = screen.getByRole("adjustable", { name: "장소 고르기" });
    expect(pin.props.accessibilityValue.text).toBe("공원 정문");
    fireEvent(pin, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(600);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("도서관 건너편");
    expect(screen.getByText("도서관 건너편")).toBeTruthy();
    expect(H.impactAsync).toHaveBeenLastCalledWith("medium");
    fireEvent(screen.getByRole("adjustable"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    fireEvent(screen.getByRole("adjustable"), "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
    await flush(600);
    expect(screen.getByRole("adjustable").props.accessibilityValue.text).toBe("역 1번 출구 앞");
  });
});
