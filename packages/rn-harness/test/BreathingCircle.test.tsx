import { render, screen } from "@testing-library/react-native";
import { BreathingCircle } from "../tactile/BreathingCircle";
import { H, flush, light } from "./util";

describe("BreathingCircle", () => {
  it("들이쉬기(Light) → 내쉬기(selection) 를 되풀이하고, 멈추면 글자가 사라진다", async () => {
    const onCycle = jest.fn();
    const { rerender } = render(<BreathingCircle running={false} inhaleMs={400} exhaleMs={600} onCycle={onCycle} />);
    expect(screen.queryByText("들이쉬기")).toBeNull();

    rerender(<BreathingCircle running inhaleMs={400} exhaleMs={600} onCycle={onCycle} />);
    await flush(100);
    expect(screen.getByText("들이쉬기")).toBeTruthy();
    expect(light()).toBe(1);
    await flush(400);
    expect(screen.getByText("내쉬기")).toBeTruthy();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    await flush(600);
    expect(onCycle).toHaveBeenCalledWith(1);
    expect(screen.getByText("들이쉬기")).toBeTruthy();

    rerender(<BreathingCircle running={false} inhaleMs={400} exhaleMs={600} onCycle={onCycle} />);
    await flush(1000);
    expect(screen.queryByText("들이쉬기")).toBeNull();
    expect(screen.queryByText("내쉬기")).toBeNull();
  });
});
