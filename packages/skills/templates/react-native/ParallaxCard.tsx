// Tactile · Parallax Card Stack (스크롤 시차로 깊이가 생기는 카드)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1)
// MOBILE_ANTI_SLOP 규칙 4 — 목록을 스크롤하면 카드 속 배경은 느리게, 글자는 살짝 반대로 움직여 입체감이 생긴다.
// 스크롤 위치를 UI 스레드에서 읽어 transform 만 바꾸므로, 다시 그리기 없이 긴 목록에서도 가볍다.
// '동작 줄이기' 설정이면 시차를 끈다. ParallaxCard 는 ParallaxScrollView 의 바로 아래 자식으로 둔다.
// 이미 쓰는 스크롤 뷰가 있으면 그 스크롤 위치(공유 값)를 scrollY 로 넘긴다(이때도 바로 아래 자식으로).
//
// <ParallaxScrollView contentContainerStyle={{ paddingVertical: 16 }}>
//   {places.map((p) => (
//     <ParallaxCard key={p.id} height={220} background={<Image source={{ uri: p.photo }} style={{ flex: 1 }} />}>
//       <PlaceCaption place={p} />
//     </ParallaxCard>
//   ))}
// </ParallaxScrollView>
import { createContext, useContext, type ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type ScrollViewProps, type ViewStyle } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

type Scroll = { y: SharedValue<number>; viewport: SharedValue<number> };
const ScrollCtx = createContext<Scroll | null>(null);

export function ParallaxScrollView({ children, onLayout, ...rest }: ScrollViewProps & { children: ReactNode }) {
  const y = useSharedValue(0);
  const viewport = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  return (
    <ScrollCtx.Provider value={{ y, viewport }}>
      <Animated.ScrollView
        {...rest}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={(e) => {
          viewport.value = e.nativeEvent.layout.height;
          onLayout?.(e);
        }}
      >
        {children}
      </Animated.ScrollView>
    </ScrollCtx.Provider>
  );
}

export type ParallaxCardProps = {
  background: ReactNode;
  children: ReactNode;
  height?: number;
  /** 배경이 카드보다 얼마나 더 큰지(카드 높이 대비). 클수록 깊어 보인다 */
  depth?: number;
  radius?: number;
  style?: ViewStyle;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** ParallaxScrollView 밖에서 쓸 때: 바깥 스크롤 뷰의 스크롤 위치 */
  scrollY?: SharedValue<number>;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.98, scaleX 1/0.98. 감속 설정에서는 끈다. */
  squash?: boolean;
};

export function ParallaxCard({ background, children, height = 220, depth = 0.25, radius = 24, style, onPress, accessibilityLabel, scrollY, squash = false }: ParallaxCardProps) {
  const scroll = useContext(ScrollCtx);
  const reduce = useReducedMotion();
  const top = useSharedValue(0);
  const extra = height * depth;
  const fallback = useSharedValue(0);
  const { height: windowHeight } = useWindowDimensions();
  const screen = useSharedValue(windowHeight);
  const sy = scrollY ?? scroll?.y ?? fallback;
  const vh = scrollY ? screen : (scroll?.viewport ?? fallback);

  // 0 = 카드가 화면 맨 아래, 1 = 맨 위
  const bg = useAnimatedStyle(() => {
    if (reduce || vh.value === 0) return { transform: [{ translateY: -extra / 2 }] };
    const t = interpolate(top.value - sy.value, [vh.value, -height], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: -extra * t }] };
  });
  const fg = useAnimatedStyle(() => {
    if (reduce || vh.value === 0) return { transform: [{ translateY: 0 }] };
    const t = interpolate(top.value - sy.value, [vh.value, -height], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ translateY: (t - 0.5) * 12 }] };
  });

  const body = (
    <View style={[styles.card, { height, borderRadius: radius }, style]}>
      <Animated.View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[styles.bg, { height: height + extra }, bg]}
      >
        {background}
      </Animated.View>
      <Animated.View style={[styles.fg, fg]}>{children}</Animated.View>
    </View>
  );
  const onLayout = (e: LayoutChangeEvent) => {
    top.value = e.nativeEvent.layout.y;
  };

  return onPress ? (
    <Pressable onLayout={onLayout} onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {({ pressed }) => (
        <View style={{ transform: pressed && !(squash && reduce) ? (squash ? [{ scaleY: 0.98 }, { scaleX: 1 / 0.98 }] : [{ scale: 0.98 }]) : [{ scale: 1 }] }}>{body}</View>
      )}
    </Pressable>
  ) : (
    <View onLayout={onLayout} accessibilityLabel={accessibilityLabel}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { left: 0, position: "absolute", right: 0, top: 0 },
  card: { backgroundColor: "#E5E8EB", marginHorizontal: 16, marginVertical: 8, overflow: "hidden" },
  fg: { flex: 1, justifyContent: "flex-end", padding: 20 },
});
