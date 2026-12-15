import { act, fireEvent, render, renderHook, screen } from "@testing-library/react-native";
import { demoAlbums, MediaHomeScreen, usePlayer } from "../tactile/MediaReaderKit";
import { stubWindowRect } from "./gesture";
import { flush, H, light } from "./util";

function Harness() {
  const player = usePlayer(100);
  return <MediaHomeScreen albums={demoAlbums} player={player} />;
}

async function openAlbum(name: RegExp) {
  const card = screen.getByRole("button", { name });
  stubWindowRect(card, 20, 100, 160, 160);
  fireEvent.press(card);
  await flush(600);
}

describe("MediaReaderKit", () => {
  it("앨범 카드 → 앨범 화면, 곡을 누르면 selectionClick 과 함께 미니 플레이어가 떠오른다", async () => {
    render(<Harness />);
    expect(screen.queryByRole("button", { name: /전체 플레이어 열기$/ })).toBeNull();
    await openAlbum(/^새벽 산책, Tactile Trio/);
    expect(screen.getByRole("header", { name: "새벽 산책" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: /^2번, 젖은 보도블록/ }));
    await flush(300);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button", { name: "젖은 보도블록, Tactile Trio. 전체 플레이어 열기" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^2번, 젖은 보도블록/ }).props.accessibilityState.selected).toBe(true);
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(600);
    expect(screen.queryByRole("header", { name: "새벽 산책" })).toBeNull();
    expect(screen.getByRole("button", { name: "젖은 보도블록, Tactile Trio. 전체 플레이어 열기" })).toBeTruthy();
  });

  it("미니 플레이어 → 전체 플레이어: 일시정지 lightImpact, 10초 눈금 탐색", async () => {
    render(<Harness />);
    await openAlbum(/^바다 편지/);
    fireEvent.press(screen.getByRole("button", { name: /^1번, 파도 소리/ }));
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(600);
    const bar = screen.getByRole("button", { name: "파도 소리, Blue Note Club. 전체 플레이어 열기" });
    stubWindowRect(bar, 12, 700, 351, 64);
    fireEvent.press(bar);
    await flush(600);
    const slider = screen.getByRole("adjustable", { name: "재생 위치" });
    expect(slider).toBeTruthy();
    const lightBefore = light();
    fireEvent.press(screen.getAllByRole("button", { name: "일시정지" }).at(-1)!);
    expect(light()).toBe(lightBefore + 1);
    fireEvent(screen.getByRole("adjustable", { name: "재생 위치" }), "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(100);
    const now = screen.getByRole("adjustable", { name: "재생 위치" }).props.accessibilityValue;
    expect(now.text).toMatch(/^0:[1-2]0$/);
    fireEvent.press(screen.getByRole("button", { name: "플레이어 닫기" }));
    await flush(600);
    expect(screen.queryByRole("adjustable", { name: "재생 위치" })).toBeNull();
  });

  it("usePlayer: 곡이 끝나면 다음 곡, 마지막 곡이 끝나면 멈춘다", () => {
    const { result } = renderHook(() => usePlayer(10));
    const short = { ...demoAlbums[3], tracks: [{ title: "a", seconds: 2 }, { title: "b", seconds: 2 }] };
    act(() => result.current.play(short, 0));
    act(() => jest.advanceTimersByTime(25));
    expect(result.current.index).toBe(1);
    act(() => jest.advanceTimersByTime(30));
    expect(result.current.playing).toBe(false);
    expect(result.current.position).toBe(2);
  });
});
