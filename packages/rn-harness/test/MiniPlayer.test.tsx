import { fireEvent, render, screen } from "@testing-library/react-native";
import { MiniPlayer } from "../tactile/MiniPlayer";
import { H, flush, light } from "./util";

describe("MiniPlayer", () => {
  it("재생은 Light, 누르면 펼쳐지고(selection) 다시 누르면 접힌다. 재생 중엔 시간이 흐른다", async () => {
    render(<MiniPlayer title="새벽 산책" subtitle="잔잔한 밴드" />);
    fireEvent.press(screen.getByRole("button", { name: "재생" }));
    expect(light()).toBe(1);
    const bar = screen.getByRole("button", { name: "새벽 산책, 재생 중. 눌러서 펼치기" });
    fireEvent.press(bar);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    await flush(2100);
    expect(screen.getByRole("button", { name: "새벽 산책, 재생 중. 눌러서 접기" }).props.accessibilityState.expanded).toBe(true);
    expect(screen.getByText("0:02")).toBeTruthy();
    expect(screen.getByText("3:00")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "멈춤" }));
    await flush(1500);
    expect(screen.getByText("0:02")).toBeTruthy(); // 멈추면 시간이 서 있다
    fireEvent.press(screen.getByRole("button", { name: "새벽 산책, 멈춤. 눌러서 접기" }));
    await flush(500);
    expect(screen.getByRole("button", { name: "새벽 산책, 멈춤. 눌러서 펼치기" })).toBeTruthy();
  });
});
