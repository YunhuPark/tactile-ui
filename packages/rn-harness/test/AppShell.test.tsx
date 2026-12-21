import { fireEvent, render, screen } from "@testing-library/react-native";
import { TactileAppShell } from "../tactile/AppShell";
import { stubWindowRect } from "./gesture";
import { flush, H, heavy, light } from "./util";

// prepare.mjs 가 ../flutter-harness/test/specs/all_kinds.json 으로 생성한 App Shell (탭 4개: dashboard · feed · action · profile)
describe("TactileAppShell (scaffold 생성물)", () => {
  it("탭 4개가 있고, 탭을 바꾸면 selectionClick (같은 탭은 조용히)", () => {
    render(<TactileAppShell />);
    expect(screen.getAllByRole("tab").map((t) => t.props.accessibilityLabel)).toEqual(["홈", "피드", "실행", "나"]);
    fireEvent.press(screen.getByRole("tab", { name: "피드" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByRole("tab", { name: "피드" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("tab", { name: "피드" }).props.accessibilityState).toEqual({ selected: true });
  });

  it("대시보드: 자리표시 로딩 → 수치, CTA 시트에서 밀어서 실행하면 heavy 후 수치가 오르고 시트가 닫힌다", async () => {
    render(<TactileAppShell />);
    expect(screen.getAllByLabelText("불러오는 중").length).toBeGreaterThan(0);
    await flush(1000);
    expect(screen.getByRole("text", { name: /1,200P/ })).toBeTruthy();
    fireEvent(screen.getByRole("button", { name: "적립" }), "pressIn");
    fireEvent.press(screen.getByRole("button", { name: "적립" }));
    expect(light()).toBe(1);
    await flush(600);
    expect(screen.getByText("포인트에 반영됩니다")).toBeTruthy();
    fireEvent(screen.getByRole("button", { name: "밀어서 적립" }), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(2500);
    expect(heavy()).toBe(1);
    expect(screen.queryByText("포인트에 반영됩니다")).toBeNull();
    expect(screen.getByRole("text", { name: /1,201P/ })).toBeTruthy();
  });

  it("목록 카드는 그 자리에서 상세로 펼쳐지고, 뒤로 누르면 돌아온다", async () => {
    render(<TactileAppShell />);
    await flush(1000);
    const card = screen.getByRole("button", { name: "첫 번째 항목" });
    stubWindowRect(card, 16, 400, 343, 72);
    fireEvent.press(card);
    await flush(600);
    expect(screen.getByRole("button", { name: "뒤로" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "뒤로" }));
    await flush(600);
    expect(screen.queryByRole("button", { name: "뒤로" })).toBeNull();
  });

  it("실행 탭: 옵션 칩은 selectionClick + 선택 상태, 밀어서 시작하면 heavy", async () => {
    render(<TactileAppShell />);
    fireEvent.press(screen.getByRole("tab", { name: "실행" }));
    jest.clearAllMocks();
    fireEvent.press(screen.getByRole("radio", { name: "옵션 B" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("radio", { name: "옵션 B" }).props.accessibilityState).toEqual({ selected: true });
    fireEvent(screen.getByRole("button", { name: "밀어서 시작" }), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(3000); // fluid 스프링(180/24)이 끝까지 간 뒤 900ms 작업
    expect(heavy()).toBe(1);
  });

  it("숨은 탭의 내용은 스크린리더에 드러나지 않는다", () => {
    render(<TactileAppShell />);
    expect(screen.queryByRole("radio", { name: "옵션 A" })).toBeNull();
    expect(screen.queryByRole("button", { name: "설정" })).toBeNull();
  });
});
