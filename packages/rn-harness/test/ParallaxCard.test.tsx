import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text, View } from "react-native";
import { getAnimatedStyle } from "react-native-reanimated";
import { ParallaxCard, ParallaxScrollView } from "../tactile/ParallaxCard";
import { scrollTo } from "./gesture";
import { flush } from "./util";

const bgY = () => {
  const bg = screen.UNSAFE_getAllByProps({ accessibilityElementsHidden: true }).at(-1)!; // 가장 안쪽 호스트 View
  const t = (getAnimatedStyle(bg) as { transform: { translateY: number }[] }).transform[0];
  return t.translateY;
};

describe("ParallaxCard", () => {
  it("카드가 화면 위쪽으로 갈수록 배경이 더 올라간다(느리게 따라옴), 배경은 스크린리더에서 숨김", async () => {
    const onPress = jest.fn();
    render(
      <ParallaxScrollView>
        <View style={{ height: 600 }} />
        <ParallaxCard background={<View />} onPress={onPress} accessibilityLabel="제주 바다">
          <Text>제주</Text>
        </ParallaxCard>
      </ParallaxScrollView>,
    );
    const sv = screen.UNSAFE_getByProps({ scrollEventThrottle: 16 });
    fireEvent(sv, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 800 } } });
    fireEvent(screen.getByRole("button", { name: "제주 바다" }), "layout", { nativeEvent: { layout: { x: 0, y: 600, width: 375, height: 236 } } });
    await flush(100);
    const low = bgY();
    scrollTo(sv, 600);
    await flush(100);
    const high = bgY();
    expect(low).toBeLessThan(0);
    expect(high).toBeLessThan(low - 20);
    expect(high).toBeGreaterThanOrEqual(-220 * 0.25);
    fireEvent.press(screen.getByRole("button", { name: "제주 바다" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
