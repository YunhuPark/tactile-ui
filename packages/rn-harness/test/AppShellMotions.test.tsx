import { fireEvent, render, screen } from "@testing-library/react-native";
import { ScrollView } from "react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { TactileAppShell } from "../tactile/AppShellMotions";
import { TactileContextMenu } from "../tactile/ContextMenu";
import { drag, layout, stubWindowRect } from "./gesture";
import { flush, heavy } from "./util";

// prepare.mjs 가 ../flutter-harness/test/specs/all_motions.json 으로 생성한 App Shell (골라 넣는 기법 22개 모두 켬)
const row = (name: string) => screen.getByRole("button", { name });
const openTab = (name: string) => fireEvent.press(screen.getByRole("tab", { name }));
/** 앱을 열고 첫 소개 화면을 건너뛴다. (안내 말풍선은 탭의 자리를 잴 수 있을 때만 뜬다) */
async function open() {
  render(<TactileAppShell />);
  await flush(1000);
  fireEvent.press(screen.getByRole("button", { name: "건너뛰기" }));
  await flush(1500);
}

describe("TactileAppShell + 골라 넣은 기법", () => {
  it("탭바가 끈적한 선택 탭이고, 눌러서 탭이 바뀐다", async () => {
    await open();
    expect(screen.getByRole("tab", { name: "홈" }).props.accessibilityState.selected).toBe(true);
    openTab("피드");
    expect(screen.getByRole("tab", { name: "피드" }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole("tab", { name: "홈" }).props.accessibilityState.selected).toBe(false);
  });

  it("목록 한 줄을 끝까지 밀면 지워진다", async () => {
    await open();
    let clip = row("첫 번째 항목").parent;
    while (clip && !clip.props.onLayout) clip = clip.parent;
    layout(clip!, 343, 72);
    drag(screen.UNSAFE_getAllByType(TactileContextMenu)[0], -300, 0); // 카드 바깥의 미는 줄을 잡는다
    await flush(100);
    expect(screen.queryByRole("button", { name: "첫 번째 항목" })).toBeNull();
    expect(heavy()).toBe(1);
  });

  it("길게 누르면 메뉴가 뜨고 상세는 열리지 않는다. '맨 위로'를 고르면 순서가 바뀐다", async () => {
    await open();
    const second = row("두 번째 항목");
    stubWindowRect(second, 16, 480, 343, 72);
    fireEvent(second, "longPress");
    await flush(400);
    expect(screen.queryByRole("button", { name: "뒤로" })).toBeNull();
    fireEvent.press(screen.getByRole("menuitem", { name: "맨 위로" }));
    await flush(400);
    expect(screen.getAllByRole("button", { name: /번째 항목/ }).map((b) => b.props.accessibilityLabel)).toEqual(["두 번째 항목", "첫 번째 항목"]);
  });

  it("스크린리더는 카드에서 바로 지우거나 열 수 있다", async () => {
    await open();
    fireEvent(row("첫 번째 항목"), "accessibilityAction", { nativeEvent: { actionName: "remove" } });
    await flush(100);
    expect(screen.queryByRole("button", { name: "첫 번째 항목" })).toBeNull();
    stubWindowRect(row("두 번째 항목"), 16, 400, 343, 72);
    fireEvent(row("두 번째 항목"), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(600);
    expect(screen.getByRole("button", { name: "뒤로" })).toBeTruthy();
  });

  it("홈 버튼은 모양이 바뀌는 버튼 → 숫자가 오르고 시트가 닫힌 뒤 알약이 뜬다", async () => {
    await open();
    expect(screen.getByLabelText(/포인트 일주일 흐름/)).toBeTruthy();
    fireEvent.press(row("적립"));
    await flush(600);
    const confirm = () => fireEvent.press(screen.getAllByRole("button", { name: /^적립/ }).at(-1)!);
    confirm(); // 이름을 비운 채로는 넘어가지 않는다
    await flush(300);
    expect(screen.getByText("이름을 적어 주세요")).toBeTruthy();
    await flush(3000);
    expect(screen.getByText("포인트에 반영됩니다")).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText(/^이름/), "바다");
    confirm();
    await flush(1600);
    expect(screen.queryByText("포인트에 반영됩니다")).toBeNull();
    expect(screen.getByRole("text", { name: /1,203P/ })).toBeTruthy(); // 수량 3개만큼
    expect(screen.getByRole("button", { name: "적립 완료, 포인트에 반영됐어요" })).toBeTruthy();
  });

  it("떠 있는 버튼을 누르면 맨 위에 새 줄이 생긴다", async () => {
    await open();
    openTab("피드");
    const area = screen.UNSAFE_getByProps({ accessibilityLabel: "새로 만들기" });
    layout(area.findAll((n) => typeof n.props.onLayout === "function")[0] ?? area, 375, 700);
    await flush(50);
    fireEvent(screen.getByRole("button", { name: "새로 만들기" }), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(100);
    expect(screen.getAllByRole("button", { name: /글 |새 항목/ }).map((b) => b.props.accessibilityLabel)).toEqual(["새 항목 1", "글 하나", "글 둘"]);
  });

  it("당겨서 새로고침하면 지운 줄이 돌아온다 (접히는 제목과 함께)", async () => {
    await open();
    fireEvent(row("첫 번째 항목"), "accessibilityAction", { nativeEvent: { actionName: "remove" } });
    await flush(100);
    openTab("피드");
    fireEvent(row("글 하나"), "accessibilityAction", { nativeEvent: { actionName: "remove" } });
    await flush(100);
    // 제스처 테스트 id 는 탭마다 겹쳐 어느 탭이 잡힐지 모르므로, 두 탭 모두 한 줄씩 지우고 한쪽이 돌아오는지 본다.
    const gone = () => ["첫 번째 항목", "글 하나"].filter((x) => !screen.queryAllByText(x, { includeHiddenElements: true }).length).length;
    expect(gone()).toBe(2);
    const ys = [40, 120, 250, 300];
    const pan = getByGestureTestId("tactile-refresh-pan");
    fireGestureHandler(pan, [{ state: State.BEGAN, translationY: 0 }, { state: State.ACTIVE, translationY: 0 }, ...ys.map((translationY) => ({ translationY })), { state: State.END, translationY: 300 }]);
    await flush(1200);
    expect(gone()).toBe(1);
  });

  it("실행 탭: 수량 슬라이더 + 모양이 바뀌는 버튼", async () => {
    await open();
    openTab("실행");
    expect(screen.getByRole("adjustable", { name: /수량/ })).toBeTruthy();
    fireEvent.changeText(screen.getByLabelText(/^이름/), "바다");
    fireEvent.press(row("시작"));
    await flush(1200);
    expect(screen.getByRole("button", { name: "시작 완료, 잘 처리됐어요" })).toBeTruthy();
  });

  it("내 정보: 알림·자동 항목만 스위치가 된다", async () => {
    await open();
    openTab("나");
    expect(screen.getAllByRole("switch").map((x) => x.props.accessibilityLabel)).toEqual(["알림 설정", "자동 로그인"]);
    expect(screen.getAllByRole("switch").map((x) => x.props.accessibilityState.checked)).toEqual([true, false]);
    fireEvent.press(screen.getByRole("switch", { name: "자동 로그인" }));
    expect(screen.getByRole("switch", { name: "자동 로그인" }).props.accessibilityState.checked).toBe(true);
    fireEvent.press(row("계정")); // 스위치가 아닌 줄은 펼쳐진다
    expect(screen.getByText(/'계정'에 대한 설명/)).toBeTruthy();
  });

  it("지운 줄은 되돌리기로 제자리에 돌아온다", async () => {
    await open();
    const names = () => screen.getAllByRole("button", { name: /번째 항목$/ }).map((b) => b.props.accessibilityLabel);
    fireEvent(row("첫 번째 항목"), "accessibilityAction", { nativeEvent: { actionName: "remove" } });
    await flush(100);
    expect(names()).toEqual(["두 번째 항목"]);
    fireEvent.press(screen.getByRole("button", { name: "되돌리기" }));
    await flush(400);
    expect(names()).toEqual(["첫 번째 항목", "두 번째 항목"]);
  });

  it("스크린리더는 카드에서 바로 순서를 바꿀 수 있다", async () => {
    await open();
    fireEvent(row("첫 번째 항목"), "accessibilityAction", { nativeEvent: { actionName: "down" } });
    await flush(100);
    expect(screen.getAllByRole("button", { name: /번째 항목$/ }).map((b) => b.props.accessibilityLabel)).toEqual(["두 번째 항목", "첫 번째 항목"]);
  });

  it("피드 맨 위에 넘기는 사진이 있다", async () => {
    await open();
    openTab("피드");
    let box = screen.getByRole("adjustable", { name: /추천/ }).parent;
    while (box && !box.findAll((n) => typeof n.type === "string" && !!n.props.onLayout).length) box = box.parent;
    layout(box!.findAll((n) => typeof n.type === "string" && !!n.props.onLayout)[0], 375, 180); // 너비를 알아야 그린다
    await flush(100);
    expect(screen.getByText("추천 · 글 하나")).toBeTruthy();
    expect(screen.getByRole("adjustable", { name: /추천/ })).toBeTruthy();
    // 사진을 두 번 누르면 좋아요
    const photo = screen.getAllByTestId("tactile-double-tap", { includeHiddenElements: true })[0];
    const at = { nativeEvent: { locationX: 100, locationY: 80 } };
    fireEvent.press(photo, at);
    fireEvent.press(photo, at);
    const hearts = screen.getAllByRole("togglebutton", { name: "좋아요", includeHiddenElements: true });
    expect(hearts.map((h) => h.props.accessibilityState.checked)).toEqual([true, false]);
    await flush(1500);
  });

  it("필터를 켜면 목록이 줄고, 새 줄을 더하면 필터가 풀린다", async () => {
    await open();
    openTab("피드");
    const names = () => screen.getAllByRole("button", { name: /^글 |새 항목/ }).map((b) => b.props.accessibilityLabel);
    fireEvent.press(screen.getByRole("button", { name: "자주 찾는" }));
    await flush(400);
    expect(names()).toEqual(["글 둘"]);
    fireEvent.press(screen.getByRole("button", { name: "새로운" })); // 둘 다 켜면 둘 다 보인다
    await flush(400);
    expect(names()).toEqual(["글 하나", "글 둘"]);
    fireEvent(row("글 하나"), "accessibilityAction", { nativeEvent: { actionName: "down" } });
    await flush(100);
    expect(names()).toEqual(["글 둘", "글 하나"]);
    const area = screen.UNSAFE_getByProps({ accessibilityLabel: "새로 만들기" });
    layout(area.findAll((n) => typeof n.props.onLayout === "function")[0] ?? area, 375, 700);
    await flush(50);
    fireEvent(screen.getByRole("button", { name: "새로 만들기" }), "accessibilityAction", { nativeEvent: { actionName: "activate" } });
    await flush(400);
    expect(names()).toEqual(["새 항목 1", "글 둘", "글 하나"]);
    expect(screen.getByRole("button", { name: "전체" }).props.accessibilityState.selected).toBe(true);
  });

  it("실행 탭: 돌려서 고른 날짜와 시간이 글로 보인다", async () => {
    await open();
    openTab("실행");
    expect(screen.getByText("오늘 오전 9시")).toBeTruthy();
    const day = screen.getByRole("adjustable", { name: "날짜" });
    fireEvent.scroll(day.findByType(ScrollView), { nativeEvent: { contentOffset: { x: 0, y: 44 } } });
    await flush(50);
    expect(screen.getByText("내일 오전 9시")).toBeTruthy();
  });

  it("실행 탭: 부채꼴 카드를 펼쳐 다른 항목을 고른다", async () => {
    await open();
    openTab("실행");
    fireEvent.press(screen.getByRole("button", { name: "카드 2장, 현재 옵션 A 선택됨. 눌러서 펼치기" }));
    await flush(600);
    fireEvent.press(screen.getByRole("button", { name: "옵션 B" }));
    await flush(600);
    expect(screen.getByRole("button", { name: "카드 2장, 현재 옵션 B 선택됨. 눌러서 펼치기" })).toBeTruthy();
  });

  it("첫 소개가 끝나면 탭마다 안내 말풍선이 차례로 뜬다", async () => {
    render(<TactileAppShell />);
    await flush(1000);
    expect(screen.getByText("기법 앱")).toBeTruthy(); // 소개 첫 장
    expect(screen.queryByRole("tab", { name: "홈" })).toBeNull(); // 뒤쪽은 읽지 않는다
    screen.getAllByRole("tab", { includeHiddenElements: true }).forEach((t, i) => stubWindowRect(t, i * 94, 740, 94, 56));
    fireEvent.press(screen.getByRole("button", { name: "건너뛰기" }));
    await flush(2000);
    for (const line of [/중요한 숫자/, /목록을 둘러보고/, /\[시작\] 버튼/]) {
      expect(screen.getByText(line)).toBeTruthy();
      fireEvent.press(screen.getByRole("button", { name: "다음" }));
      await flush(700);
    }
    expect(screen.getByText(/내 정보를 보고/)).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "알겠어요" }));
    await flush(500);
    expect(screen.getByRole("tab", { name: "홈" })).toBeTruthy();
  });
});
