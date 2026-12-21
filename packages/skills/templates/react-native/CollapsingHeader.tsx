// Tactile · Collapsing Large-Title Header (큰 타이틀이 상단 바로 접히는 헤더)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) — 스크롤 위치를 UI 스레드에서 읽는다
// MOBILE_ANTI_SLOP T2 — 메인 화면의 고정 헤더 대신, 큰 타이틀이 스크롤에 따라 위로 밀려나며 상단 바 타이틀로 바뀐다.
// 위로 당기면(오버스크롤) 큰 타이틀이 살짝 커진다('동작 줄이기'면 커지지 않음). 시각 전용이라 햅틱은 없다.
//
// <CollapsingHeaderScrollView title="내 자산" subtitle="하늘뱅크 통장" topInset={insets.top}>
//   <AccountList />
// </CollapsingHeaderScrollView>
import type { ReactNode } from "react";
import { StyleSheet, Text, View, type ScrollViewProps, type ViewStyle } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from "react-native-reanimated";

export type CollapsingHeaderScrollViewProps = Omit<ScrollViewProps, "onScroll" | "children"> & {
  title: string;
  subtitle?: string;
  /** 상단 바 오른쪽 (아이콘 버튼 등) */
  right?: ReactNode;
  children: ReactNode;
  /** 큰 타이틀 영역 높이 */
  expandedHeight?: number;
  /** 접힌 상단 바 높이 (topInset 제외) */
  collapsedHeight?: number;
  /** 노치·상태 표시줄 높이 (useSafeAreaInsets().top) */
  topInset?: number;
  backgroundColor?: string;
  color?: string;
  contentStyle?: ViewStyle;
  /** 스크롤 위치를 밖에서도 쓸 때(ParallaxCard 등) 여기에 함께 적어 준다 */
  scrollOffset?: SharedValue<number>;
  /**
   * 스크롤 뷰를 바꿔 끼울 때(예: RubberBandScrollView). scrollY 에 스크롤 위치를 적어 줘야 헤더가 접힌다.
   * headerHeight 는 위를 덮는 상단 바 높이(topInset 포함).
   */
  renderScroll?: (p: { scrollY: SharedValue<number>; headerHeight: number; contentContainerStyle: ScrollViewProps["contentContainerStyle"]; children: ReactNode }) => ReactNode;
};

export function CollapsingHeaderScrollView({
  title,
  subtitle,
  right,
  children,
  expandedHeight = 120,
  collapsedHeight = 52,
  topInset = 0,
  backgroundColor = "#fff",
  color = "#191F28",
  contentStyle,
  scrollOffset,
  renderScroll,
  ...scrollProps
}: CollapsingHeaderScrollViewProps) {
  const reduce = useReducedMotion();
  const own = useSharedValue(0);
  const y = scrollOffset ?? own;
  const range = expandedHeight - collapsedHeight; // 이만큼 스크롤하면 완전히 접힘

  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  // 상단 바: 큰 타이틀이 거의 사라질 때 작은 타이틀과 구분선이 나타난다.
  const barTitle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [range * 0.7, range], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(y.value, [range * 0.7, range], [6, 0], Extrapolation.CLAMP) }],
  }));
  const barLine = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [range - 1, range], [0, 1], Extrapolation.CLAMP),
  }));
  // 큰 타이틀: 접히며 흐려지고, 오버스크롤이면 왼쪽 기준으로 살짝 커진다.
  const large = useAnimatedStyle(() => {
    const s = reduce ? 1 : interpolate(y.value, [-120, 0], [1.12, 1], Extrapolation.CLAMP);
    return {
      opacity: interpolate(y.value, [0, range * 0.8], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: (s - 1) * 120 }, { scale: s }],
    };
  });

  const headerHeight = topInset + collapsedHeight;
  const contentContainerStyle = [{ paddingTop: headerHeight }, contentStyle];
  const content = (
    <>
      <Animated.View style={[styles.large, { height: range }, large]}>
        <View style={styles.titles}>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.largeTitle, { color }]}>
            {title}
          </Text>
        </View>
      </Animated.View>
      {children}
    </>
  );

  return (
    <View style={[styles.fill, { backgroundColor }]}>
      {renderScroll ? (
        renderScroll({ scrollY: y, headerHeight, contentContainerStyle, children: content })
      ) : (
        <Animated.ScrollView {...scrollProps} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={contentContainerStyle}>
          {content}
        </Animated.ScrollView>
      )}

      <View pointerEvents={right ? "box-none" : "none"} style={[styles.bar, { paddingTop: topInset, height: topInset + collapsedHeight, backgroundColor }]}>
        {/* 큰 타이틀이 헤더 역할을 하므로 작은 타이틀은 스크린리더에서 숨긴다(두 번 읽힘 방지). */}
        <Animated.Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          numberOfLines={1}
          style={[styles.barTitle, { color }, barTitle]}
        >
          {title}
        </Animated.Text>
        {right ? <View style={[styles.right, { top: topInset }]}>{right}</View> : null}
        <Animated.View style={[styles.line, barLine]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  large: {},
  titles: { position: "absolute", bottom: 12, left: 20, right: 20 },
  largeTitle: { fontSize: 30, fontWeight: "700", letterSpacing: -0.6, lineHeight: 37.5 },
  subtitle: { marginBottom: 4, fontSize: 14, lineHeight: 17, color: "rgba(0,0,0,0.45)" },
  bar: { position: "absolute", left: 0, right: 0, top: 0, alignItems: "center", justifyContent: "center" },
  barTitle: { fontSize: 17, fontWeight: "700", marginTop: "auto", marginBottom: "auto", paddingHorizontal: 64 },
  right: { position: "absolute", right: 12, bottom: 0, justifyContent: "center" },
  line: { position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: "rgba(0,0,0,0.1)" },
});
