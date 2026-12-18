import { fireEvent, render, screen } from "@testing-library/react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { TactileAppShell as EveryShell } from "../tactile/AppShellEvery";
import { TactileAppShell } from "../tactile/AppShellMore";
import { stubWindowRect } from "./gesture";
import { flush } from "./util";

// prepare.mjs 가 ../flutter-harness/test/specs/more_motions.json 으로 생성한 App Shell (나머지 기법 9개)
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const openTab = (name: string) => fireEvent.press(screen.getByRole("tab", { name }));
async function typePin(pin: string) {
  for (const d of pin) fireEvent.press(button(d));
  await flush(800);
}
async function open() {
  render(<TactileAppShell />);
  await flush(1000);
  await typePin("1234");
}

describe("TactileAppShell + 나머지 기법", () => {
  it("비밀번호가 틀리면 잠긴 채로, 맞으면 열린다. 잠긴 동안 뒤쪽은 읽지 않는다", async () => {
    render(<TactileAppShell />);
    await flush(1000);
    expect(screen.queryByRole("tab", { name: "홈" })).toBeNull();
    await typePin("0000");
    expect(screen.getByText("비밀번호 (예시 1234)")).toBeTruthy();
    expect(screen.getByLabelText("4자리 중 0자리 입력됨")).toBeTruthy();
    await typePin("1234");
    expect(screen.queryByText("비밀번호 (예시 1234)")).toBeNull();
    expect(screen.getByRole("tab", { name: "홈" })).toBeTruthy();
  });

  it("불러오는 동안 빛이 흐르는 자리가 보였다가 사라진다", async () => {
    render(<TactileAppShell />);
    await flush(100);
    expect(screen.getAllByTestId("tactile-skeleton", { includeHiddenElements: true }).length).toBeGreaterThan(4);
    await flush(1000);
    expect(screen.queryAllByTestId("tactile-skeleton", { includeHiddenElements: true })).toHaveLength(0);
  });

  it("검색창이 화면으로 커지고, 적은 대로 걸러진다", async () => {
    await open();
    openTab("피드");
    stubWindowRect(button("검색").parent!, 16, 200, 343, 52);
    fireEvent.press(button("검색"));
    await flush(700);
    const field = screen.getByLabelText("검색어");
    const count = (name: string) => screen.queryAllByRole("button", { name }).length;
    expect([count("글 하나"), count("글 둘")]).toEqual([2, 2]); // 뒤 화면의 목록 + 검색 결과
    fireEvent.changeText(field, "둘");
    expect([count("글 하나"), count("글 둘")]).toEqual([1, 2]);
    fireEvent.changeText(field, "없는 말");
    expect(screen.getByText("찾는 것이 없어요")).toBeTruthy();
    fireEvent.press(button("뒤로"));
    await flush(700);
    expect(screen.queryByLabelText("검색어")).toBeNull();
  });

  it("버튼으로 카드를 넘기고, 다 보면 처음부터 다시 볼 수 있다", async () => {
    await open();
    openTab("피드");
    expect(screen.getAllByText("추천 · 글 하나").length).toBe(1);
    fireEvent.press(button("좋아요"));
    await flush(1500);
    expect(screen.queryByText("추천 · 글 하나")).toBeNull();
    fireEvent.press(button("패스"));
    await flush(1500);
    expect(screen.getByText("모두 봤어요")).toBeTruthy();
    fireEvent.press(screen.getByText("처음부터 다시"));
    await flush(100);
    expect(screen.getByText("추천 · 글 하나")).toBeTruthy();
  });

  it("줄을 누르면 사진과 탭이 있는 상세가 열리고, 닫기 끌기는 꺼져 있다", async () => {
    await open();
    stubWindowRect(button("첫 번째 항목"), 16, 400, 343, 72);
    fireEvent.press(button("첫 번째 항목"));
    await flush(600);
    for (const name of ["소개", "이용", "후기", "문의"]) expect(screen.getByRole("tab", { name })).toBeTruthy();
    const photo = screen.getByRole("adjustable", { name: "첫 번째 항목 사진" });
    fireEvent(photo, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
    await flush(400);
    expect(screen.getByRole("adjustable", { name: "첫 번째 항목 사진" }).props.accessibilityValue.text).toBe("2배");
    fireGestureHandler(getByGestureTestId("tactile-hero-dismiss"), [
      { state: State.BEGAN, translationY: 0 },
      { state: State.ACTIVE, translationY: 100 },
      { state: State.END, translationY: 300 },
    ]);
    await flush(600);
    expect(screen.getByText("자주 묻는 질문")).toBeTruthy();
    fireEvent.press(button("뒤로"));
    await flush(600);
    expect(screen.queryByText("자주 묻는 질문")).toBeNull();
  });

  it("앱 둘러보기를 열고 닫는다", async () => {
    await open();
    fireEvent.press(button("앱 둘러보기"));
    await flush(600);
    expect(screen.getByLabelText(/^1단계, 홈/)).toBeTruthy();
    expect(screen.getByLabelText(/^4단계, 나/)).toBeTruthy();
    fireEvent.press(button("시작하기"));
    await flush(600);
    expect(screen.queryByLabelText(/^1단계, 홈/)).toBeNull();
  });

  it("내 정보 수정: 카드형 창에서 이름을 바꾼다", async () => {
    await open();
    openTab("나");
    fireEvent.press(button("내 이름 수정"));
    await flush(600);
    fireEvent.changeText(screen.getByLabelText("이름"), "바다");
    fireEvent.press(button("저장"));
    await flush(600);
    expect(screen.queryByText("내 정보 수정")).toBeNull();
    expect(button("바다 수정")).toBeTruthy();
  });

  it("33개를 모두 켜면 소개 → 잠금 → 앱 차례로 열린다", async () => {
    render(<EveryShell />);
    await flush(1000);
    expect(screen.queryByRole("button", { name: "1" })).toBeNull(); // 소개가 먼저
    fireEvent.press(button("건너뛰기"));
    await flush(1500);
    await typePin("1234");
    for (const tab of ["피드", "실행", "나", "홈"]) openTab(tab);
    expect(screen.getByRole("tab", { name: "홈" }).props.accessibilityState.selected).toBe(true);
  });
});
