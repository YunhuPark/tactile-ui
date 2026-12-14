import { render, screen } from "@testing-library/react-native";
import { RollingCounter } from "../tactile/RollingCounter";
import { flush } from "./util";

describe("RollingCounter", () => {
  it("스크린리더는 최종 값을 쉼표·단위와 함께 한 번에 읽는다", async () => {
    const { rerender } = render(<RollingCounter value={1200} suffix="원" />);
    expect(screen.getByLabelText("1,200원")).toBeTruthy();
    rerender(<RollingCounter value={1234567} suffix="원" />);
    await flush();
    expect(screen.getByLabelText("1,234,567원")).toBeTruthy();
  });

  it("자리마다 0–9 띠를 굴리고, 쉼표는 그대로 둔다", () => {
    render(<RollingCounter value={1050} />);
    // 숫자 4자리 × 10 + 쉼표 1개
    expect(screen.getAllByText(/^[0-9]$/)).toHaveLength(40);
    expect(screen.getAllByText(",")).toHaveLength(1);
  });
});
