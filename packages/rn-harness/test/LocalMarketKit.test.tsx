import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { demoProducts, MarketHomeScreen } from "../tactile/LocalMarketKit";
import { layout } from "./gesture";
import { flush, H, heavy, light, medium } from "./util";

function layoutSheet() {
  layout(screen.getByRole("adjustable", { name: "시트 높이" }).parent!.parent!.parent!, 375, 800);
}

function rowActions(name: RegExp) {
  let n = screen.getByRole("button", { name });
  while (!n.props.onAccessibilityAction) n = n.parent!;
  return (actionName: string) => fireEvent(n, "accessibilityAction", { nativeEvent: { actionName } });
}

describe("LocalMarketKit", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("행 액션 '찜'은 lightImpact 와 함께 찜 표시, '채팅'은 onChat + 안내", async () => {
    const onChat = jest.fn();
    render(<MarketHomeScreen products={demoProducts} onBuy={async () => {}} onChat={onChat} />);
    expect(screen.getByRole("header", { name: "역삼동" })).toBeTruthy();
    rowActions(/^원목 의자 2개/)("찜");
    await flush(100);
    expect(light()).toBe(1);
    expect(screen.getByRole("button", { name: /^원목 의자 2개.*찜함$/ })).toBeTruthy();
    rowActions(/^몬스테라/)("채팅");
    await flush(100);
    expect(onChat).toHaveBeenCalledWith(demoProducts[1]);
    expect(screen.getByText("몬스테라 화분 (중) 판매자와 채팅을 시작했어요")).toBeTruthy();
    await flush(2200);
    expect(screen.queryByText(/채팅을 시작했어요/)).toBeNull();
  });

  it("상세 → 옵션 시트: 옵션 selectionClick, 구매 성공은 heavy + 시트 닫힘", async () => {
    const onBuy = jest.fn(() => new Promise<void>((r) => setTimeout(r, 300)));
    render(<MarketHomeScreen products={demoProducts} onBuy={onBuy} />);
    fireEvent.press(screen.getByRole("button", { name: /^원목 의자 2개/ }));
    await flush(300);
    expect(screen.getByLabelText("원목 의자 2개 사진")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "옵션 선택" }));
    layoutSheet();
    await flush(600);
    fireEvent.press(screen.getByRole("radio", { name: "1개만" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("radio", { name: "1개만" })); // 같은 옵션은 조용히
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("button", { name: "35,000원 구매하기" }));
    await flush(3000);
    expect(onBuy).toHaveBeenCalledWith(demoProducts[0], "1개만");
    expect(heavy()).toBe(1);
    expect(screen.queryByRole("radio", { name: "1개만" })).toBeNull();
    expect(screen.getByText("원목 의자 2개 · 1개만 구매를 요청했어요")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(300);
    expect(screen.queryByLabelText("원목 의자 2개 사진")).toBeNull();
  });

  it("구매가 실패하면 시트가 남고 mediumImpact + 안내", async () => {
    render(<MarketHomeScreen products={demoProducts} onBuy={() => Promise.reject(new Error("x"))} />);
    fireEvent.press(screen.getByRole("button", { name: /^접이식 자전거/ }));
    await flush(300);
    fireEvent.press(screen.getByRole("button", { name: "찜하기" }));
    expect(light()).toBe(1);
    // 상세의 하트 + (모달 뒤) 목록 행의 밀기 액션
    expect(screen.getAllByRole("button", { name: "찜 해제" })).toHaveLength(2);
    fireEvent.press(screen.getByRole("button", { name: "옵션 선택" }));
    layoutSheet();
    await flush(600);
    fireEvent.press(screen.getByRole("button", { name: "90,000원 구매하기" }));
    await flush(600);
    expect(medium()).toBe(1);
    expect(screen.getByText("구매 요청에 실패했어요. 다시 시도해 주세요")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "기본" })).toBeTruthy();
  });
});
