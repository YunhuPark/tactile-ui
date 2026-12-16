import { fireEvent, render, screen } from "@testing-library/react-native";
import { FintechWalletApp } from "../tactile/FintechWalletKit";
import { stubWindowRect } from "./gesture";
import { flush, H, heavy, light } from "./util";

describe("FintechWalletKit", () => {
  it("처음엔 자리표시 로딩, 1.2초 뒤 잔액과 내역이 나타난다", async () => {
    render(<FintechWalletApp />);
    expect(screen.getByLabelText("잔액 불러오는 중")).toBeTruthy();
    expect(screen.queryByText("모퉁이카페 역삼점")).toBeNull();
    await flush(1300);
    expect(screen.getByRole("text", { name: /1,284,500원/ })).toBeTruthy();
    expect(screen.getByText("모퉁이카페 역삼점")).toBeTruthy();
  });

  it("채우기는 lightImpact + 잔액 증가, 탭 전환은 selectionClick", async () => {
    render(<FintechWalletApp />);
    await flush(1300);
    fireEvent(screen.getByRole("button", { name: "5만원 채우기" }), "pressIn");
    fireEvent.press(screen.getByRole("button", { name: "5만원 채우기" }));
    await flush(800);
    expect(light()).toBe(1);
    expect(screen.getByRole("text", { name: /1,334,500원/ })).toBeTruthy();
    fireEvent.press(screen.getByRole("tab", { name: "혜택" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("tab", { name: "혜택" })); // 같은 탭은 조용히
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("내역 카드를 누르면 그 자리에서 상세로 펼쳐지고, 뒤로 누르면 돌아온다", async () => {
    render(<FintechWalletApp />);
    await flush(1300);
    const card = screen.getByRole("button", { name: /^한빛마트, -42,800원/ });
    stubWindowRect(card, 16, 400, 343, 72);
    fireEvent.press(card);
    await flush(600);
    expect(screen.getByLabelText("거래 유형, 체크카드")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(600);
    expect(screen.queryByLabelText("거래 유형, 체크카드")).toBeNull();
  });

  it("송금 시트: 금액 칩 selectionClick, 밀어서 송금하면 heavy 후 잔액이 줄고 내역 맨 위에 추가", async () => {
    render(<FintechWalletApp />);
    await flush(1300);
    fireEvent.press(screen.getByRole("button", { name: "송금" }));
    await flush(600);
    expect(screen.getByText("김하늘님에게")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "10,000원 더하기" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent(screen.getByRole("button", { name: "밀어서 송금하기" }), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(2500);
    expect(heavy()).toBe(1);
    expect(screen.queryByText("김하늘님에게")).toBeNull();
    expect(screen.getByRole("text", { name: /1,244,500원/ })).toBeTruthy();
    expect(screen.getByText("방금")).toBeTruthy();
  });
});
