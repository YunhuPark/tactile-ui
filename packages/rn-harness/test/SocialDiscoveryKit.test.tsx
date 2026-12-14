import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { demoProfiles, SocialDiscoveryScreen } from "../tactile/SocialDiscoveryKit";
import { stubWindowRect } from "./gesture";
import { flush, heavy, medium } from "./util";

function setup() {
  jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  const onLike = jest.fn(async (p: { id: string }) => p.id === "jiwoo" || p.id === "seoyeon");
  const onPass = jest.fn();
  render(<SocialDiscoveryScreen profiles={demoProfiles} onLike={onLike} onPass={onPass} />);
  // 덱이 폭을 재는 컨테이너(onLayout 이 있는 첫 조상)에 크기를 알려 준다
  let deck = screen.getByText(/^지우/);
  while (!deck.props.onLayout) deck = deck.parent!;
  fireEvent(deck, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 335, height: 480 } } });
  return { onLike, onPass };
}

describe("SocialDiscoveryKit", () => {
  it("좋아요가 서로 맞으면 매칭 배너 + 낭독, 매칭 목록에 모인다", async () => {
    const { onLike } = setup();
    expect(screen.getByText("서로 좋아요를 누르면 여기에 모여요")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "좋아요" }));
    await flush(1500);
    expect(onLike).toHaveBeenCalledWith(demoProfiles[0]);
    expect(heavy()).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText("지우님과 서로 좋아요! 매칭됐어요")).toBeTruthy();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith("지우님과 서로 좋아요! 매칭됐어요");
    await flush(2800); // 배너는 저절로 닫힌다
    expect(screen.queryByLabelText("지우님과 서로 좋아요! 매칭됐어요")).toBeNull();
    expect(screen.getByLabelText("지우, 매칭됨")).toBeTruthy();
  });

  it("패스는 onPass, 매칭이 아니면 배너 없음", async () => {
    const { onPass } = setup();
    fireEvent.press(screen.getByRole("button", { name: "패스" }));
    await flush(1500);
    expect(onPass).toHaveBeenCalledWith(demoProfiles[0]);
    fireEvent.press(screen.getByRole("button", { name: "좋아요" })); // 민준: 매칭 아님
    await flush(1500);
    expect(screen.queryByLabelText(/매칭됐어요/)).toBeNull();
  });

  it("매칭을 길게 눌러 '매칭 취소'하면 mediumImpact 와 함께 목록에서 빠진다", async () => {
    setup();
    fireEvent.press(screen.getByRole("button", { name: "좋아요" }));
    await flush(4500);
    const target = screen.getByLabelText("지우, 매칭됨");
    const menu = screen.getAllByHintText("길게 눌러 메뉴 열기")[0];
    stubWindowRect(target, 20, 100, 56, 76);
    fireEvent(menu, "longPress");
    await flush(400);
    fireEvent.press(screen.getByRole("menuitem", { name: "매칭 취소" }));
    await flush(400);
    expect(medium()).toBeGreaterThanOrEqual(2); // 메뉴 열기 + 매칭 취소
    expect(screen.queryByLabelText("지우, 매칭됨")).toBeNull();
  });

  it("끝까지 넘기면 빈 화면, 버튼은 비활성", async () => {
    setup();
    for (let i = 0; i < demoProfiles.length; i++) {
      fireEvent.press(screen.getByRole("button", { name: "패스" }));
      await flush(1500);
    }
    expect(screen.getByText("오늘의 추천을 모두 봤어요")).toBeTruthy();
    expect(screen.getByRole("button", { name: "좋아요" }).props.accessibilityState.disabled).toBe(true);
  });
});
