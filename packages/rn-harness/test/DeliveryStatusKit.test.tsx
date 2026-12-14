import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { DeliveryTrackingScreen, demoDeliveryTrack } from "../tactile/DeliveryStatusKit";
import { flush, H, heavy } from "./util";

describe("DeliveryStatusKit", () => {
  it("주문하기 → 완료 체크 → 단계마다 알약·시트가 바뀌며 selectionClick, 도착은 heavyImpact", async () => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
    const onOrder = jest.fn(() => new Promise<void>((r) => setTimeout(r, 300)));
    render(<DeliveryTrackingScreen onOrder={onOrder} track={(emit) => demoDeliveryTrack(emit, 1000)} />);
    expect(screen.getByRole("header", { name: "Tactile 분식" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "18,000원 주문하기" }));
    await flush(1200); // 주문 300ms + 체크 표시 700ms 후 추적 시작
    expect(onOrder).toHaveBeenCalledTimes(1);
    const heavyAfterOrder = heavy(); // 버튼 완료 heavy
    expect(screen.getByRole("header", { name: "주문 접수" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "주문 접수, 가게에서 주문을 확인했어요" })).toBeTruthy(); // 알약
    await flush(1000);
    expect(screen.getByRole("header", { name: "조리 중" })).toBeTruthy();
    await flush(2000); // 배달 중 → 같은 단계 업데이트
    expect(screen.getByRole("button", { name: "배달 중, 거의 다 왔어요 · 3분" })).toBeTruthy();
    // 접수 · 조리 · 배달 중 = 단계 바뀜 3번 (같은 단계 업데이트는 조용히)
    expect(H.selectionAsync).toHaveBeenCalledTimes(3);
    await flush(1000);
    expect(screen.getByRole("header", { name: "도착했어요" })).toBeTruthy();
    expect(heavy()).toBe(heavyAfterOrder + 1);
    expect(screen.getByLabelText("도착했어요, 완료")).toBeTruthy();
  });

  it("주문이 실패하면 추적을 시작하지 않는다", async () => {
    const track = jest.fn(() => () => {});
    render(<DeliveryTrackingScreen onOrder={() => Promise.reject(new Error("x"))} track={track} />);
    fireEvent.press(screen.getByRole("button", { name: "18,000원 주문하기" }));
    await flush(1500);
    expect(track).not.toHaveBeenCalled();
    expect(screen.getByRole("header", { name: "Tactile 분식" })).toBeTruthy();
  });
});
