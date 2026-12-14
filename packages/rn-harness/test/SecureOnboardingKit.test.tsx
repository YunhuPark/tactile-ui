import { fireEvent, render, screen } from "@testing-library/react-native";
import { SecureOnboardingFlow } from "../tactile/SecureOnboardingKit";
import { flush, H, heavy, medium } from "./util";

const typePin = (pin: string) => {
  for (const d of pin) {
    const key = screen.getByRole("button", { name: d });
    fireEvent(key, "pressIn");
    fireEvent.press(key);
  }
};
const toggle = (name: string) => fireEvent.press(screen.getByRole("switch", { name }));

describe("SecureOnboardingKit", () => {
  it("필수 약관 둘 다 켜야 '다음'이 열리고, 진행률은 4단계 중 1단계", () => {
    render(<SecureOnboardingFlow onSubmit={jest.fn()} pinLength={4} />);
    expect(screen.getByRole("progressbar", { name: "4단계 중 1단계" })).toBeTruthy();
    const next = () => screen.getByRole("button", { name: "다음" });
    expect(next().props.accessibilityState.disabled).toBe(true);
    toggle("서비스 이용약관 (필수)");
    expect(next().props.accessibilityState.disabled).toBe(true);
    toggle("개인정보 수집·이용 (필수)");
    expect(next().props.accessibilityState.disabled).toBe(false);
    toggle("모두 동의");
    expect(screen.getByRole("switch", { name: "혜택 소식 받기 (선택)" }).props.accessibilityState.checked).toBe(true);
  });

  it("PIN 만들기 → 다르게 확인하면 흔들림(medium) → 같게 확인 → 가입 → 성공(heavy) 까지", async () => {
    const onSubmit = jest.fn(() => Promise.resolve());
    const onDone = jest.fn();
    render(<SecureOnboardingFlow onSubmit={onSubmit} onDone={onDone} pinLength={4} />);
    toggle("모두 동의");
    fireEvent.press(screen.getByRole("button", { name: "다음" }));
    expect(H.selectionAsync).toHaveBeenCalled();
    expect(screen.getByRole("progressbar", { name: "4단계 중 2단계" })).toBeTruthy();
    typePin("1234");
    await flush(400);
    expect(screen.getByText("한 번 더 입력해 주세요")).toBeTruthy();
    const heavyBefore = heavy();
    typePin("9999");
    await flush(600);
    expect(medium()).toBe(1); // 불일치 흔들림
    expect(screen.getByText("한 번 더 입력해 주세요")).toBeTruthy();
    typePin("1234");
    await flush(400);
    expect(screen.getByText("거의 다 됐어요")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "가입 완료하기" }));
    await flush(1500);
    expect(onSubmit).toHaveBeenCalledWith("1234");
    expect(screen.getByRole("header", { name: "가입이 끝났어요" })).toBeTruthy();
    expect(heavy()).toBeGreaterThan(heavyBefore);
    fireEvent.press(screen.getByRole("button", { name: "시작하기" }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("이전 단계 버튼은 PIN 확인에서 PIN 만들기로 돌아간다", async () => {
    render(<SecureOnboardingFlow onSubmit={jest.fn()} pinLength={4} />);
    toggle("모두 동의");
    fireEvent.press(screen.getByRole("button", { name: "다음" }));
    typePin("1234");
    await flush(400);
    fireEvent.press(screen.getByRole("button", { name: "이전 단계" }));
    expect(screen.getByText("비밀번호 4자리를 만들어 주세요")).toBeTruthy();
  });
});
