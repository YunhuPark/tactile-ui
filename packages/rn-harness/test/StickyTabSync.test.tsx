import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text, View } from "react-native";
import { StickyTabSync } from "../tactile/StickyTabSync";
import { layout, scrollTo } from "./gesture";
import { flush, H } from "./util";

// 섹션마다 높이 600, 탭 바 48 → 섹션 시작(스크롤 좌표) 0 / 600 / 1200
function setup() {
  const onSectionChange = jest.fn();
  render(
    <StickyTabSync
      onSectionChange={onSectionChange}
      sections={["메뉴", "리뷰", "정보"].map((t) => ({ key: t, title: t, content: <View><Text>{t} 내용</Text></View> }))}
    />,
  );
  ["메뉴", "리뷰", "정보"].forEach((t, i) => {
    const section = screen.getByText(`${t} 내용`).parent!.parent!.parent!;
    fireEvent(section, "layout", { nativeEvent: { layout: { x: 0, y: 48 + i * 600, width: 375, height: 600 } } });
    layout(screen.getByRole("tab", { name: t }), 0, 48); // 탭 위치(테스트에선 0)
  });
  const sv = screen.UNSAFE_getByProps({ scrollEventThrottle: 16 });
  const selected = () => screen.getAllByRole("tab").findIndex((t) => t.props.accessibilityState?.selected);
  return { sv, selected, onSectionChange };
}

describe("StickyTabSync", () => {
  it("스크롤해서 다음 섹션이 탭 바 아래로 오면 그 탭이 선택되고 selectionClick 한 번", async () => {
    const { sv, selected, onSectionChange } = setup();
    expect(selected()).toBe(0);
    scrollTo(sv, 300);
    expect(H.selectionAsync).not.toHaveBeenCalled();
    scrollTo(sv, 620);
    await flush(100);
    expect(selected()).toBe(1);
    expect(onSectionChange).toHaveBeenLastCalledWith(1);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    scrollTo(sv, 640); // 같은 섹션 안 — 다시 울리지 않음
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("탭을 누르면 바로 선택되고, 이동 중 지나가는 섹션에선 햅틱이 없다", async () => {
    const { sv, selected } = setup();
    fireEvent.press(screen.getByRole("tab", { name: "정보" }));
    await flush(100);
    expect(selected()).toBe(2);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    scrollTo(sv, 700); // '리뷰' 를 지나가는 중
    scrollTo(sv, 1200); // 도착
    expect(selected()).toBe(2);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });
});
