import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { SpringToggle } from "../tactile/SpringToggle";
import { H, flush } from "./util";

describe("SpringToggle", () => {
  function Host() {
    const [on, setOn] = useState(false);
    return <SpringToggle value={on} onValueChange={setOn} accessibilityLabel="알림 받기" />;
  }

  it("탭하면 켜지고 selectionClick 이 한 번 난다", async () => {
    render(<Host />);
    const sw = screen.getByRole("switch", { name: "알림 받기" });
    expect(sw.props.accessibilityState.checked).toBe(false);
    fireEvent.press(sw);
    await flush();
    expect(screen.getByRole("switch", { name: "알림 받기" }).props.accessibilityState.checked).toBe(true);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("onValueChange 가 없으면 비활성이고 눌러도 햅틱이 없다", () => {
    render(<SpringToggle value={false} accessibilityLabel="잠김" />);
    const sw = screen.getByRole("switch", { name: "잠김" });
    expect(sw.props.accessibilityState.disabled).toBe(true);
    fireEvent.press(sw);
    expect(H.selectionAsync).not.toHaveBeenCalled();
  });
});
