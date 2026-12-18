import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { ValueFlash } from "../tactile/ValueFlash";
import { H, flush } from "./util";

describe("ValueFlash", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("오르면 ▲ 와 빨강, 내리면 ▼ 와 파랑. 바뀔 때마다 selection 과 안내", async () => {
    const fmt = (v: number) => `${v}%`;
    const { rerender } = render(<ValueFlash value={54} label="우리 팀" format={fmt} />);
    expect(screen.getByLabelText("우리 팀 54%")).toBeTruthy();
    expect(H.selectionAsync).not.toHaveBeenCalled();

    rerender(<ValueFlash value={57} label="우리 팀" format={fmt} />);
    await flush(100);
    expect(screen.getByLabelText("우리 팀 57%, 올라서 3%")).toBeTruthy();
    expect(screen.getByText("57%")).toHaveStyle({ color: "#F04452" });
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith("우리 팀 57%, 올라서 3%");

    rerender(<ValueFlash value={52} label="우리 팀" format={fmt} />);
    await flush(800);
    expect(screen.getByLabelText("우리 팀 52%, 내려서 5%")).toBeTruthy();
    expect(screen.getByText("52%")).toHaveStyle({ color: "#3182F6" });
    expect(H.selectionAsync).toHaveBeenCalledTimes(2);
  });
});
