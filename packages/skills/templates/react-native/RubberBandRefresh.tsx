// Tactile · Rubber-band Pull-to-Refresh (고무줄 당겨서 새로고침)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated + react-native-gesture-handler + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 당길수록 무거워지는 고무줄 저항, 임계점 mediumImpact,
// 새로고침 끝 lightImpact 후 스프링 복귀. 스크롤 바운스(iOS)·클램프(Android)와 상관없이 똑같이 동작하도록
// 맨 위에서 아래로 당기는 손가락을 Gesture Handler 로 직접 받아 UI 스레드에서 계산한다.
// 바운스를 끄는 것은 당김 물리를 이 컴포넌트가 직접 맡기 때문이다(이중 바운스 방지). 그 밖의 목록에선 끄지 않는다.
// 스크린리더가 켜져 있으면 목록 맨 위에 '새로고침' 버튼을 둔다.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// <RubberBandScrollView onRefresh={() => api.reload()}>
//   {items.map((it) => <Row key={it.id} item={it} />)}
// </RubberBandScrollView>
import * as Haptics from "expo-haptics";
import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, ActivityIndicator, Pressable, StyleSheet, Text, View, type ScrollViewProps } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

export type RubberBandScrollViewProps = Omit<ScrollViewProps, "onScroll" | "bounces" | "overScrollMode"> & {
  children: ReactNode;
  onRefresh: () => Promise<unknown> | void;
  /** 이만큼(고무줄 적용 후) 당기면 새로고침 */
  triggerDistance?: number;
  /** 아무리 당겨도 넘지 않는 거리 */
  maxDistance?: number;
  color?: string;
  accessibilityLabel?: string;
  spring?: { stiffness: number; damping: number };
  /** 스크롤 위치를 밖에서도 쓸 때(접히는 헤더 등) 여기에 함께 적어 준다 */
  scrollOffset?: SharedValue<number>;
  /** 위에 고정 헤더가 덮여 있으면 그 높이만큼 표시를 내린다 */
  indicatorTop?: number;
  /** false 면 당기기를 잠시 멈춘다(줄을 잡아 옮기는 동안 등) */
  enabled?: boolean;
};

function useScreenReader() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setOn);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setOn);
    return () => sub.remove();
  }, []);
  return on;
}

export function RubberBandScrollView({
  children,
  onRefresh,
  triggerDistance = 72,
  maxDistance = 140,
  color = "#3182F6",
  accessibilityLabel = "새로고침",
  spring = { stiffness: 320, damping: 30 },
  scrollOffset,
  indicatorTop = 0,
  enabled = true,
  ...rest
}: RubberBandScrollViewProps) {
  const reduce = useReducedMotion();
  const screenReader = useScreenReader();
  const [refreshing, setRefreshing] = useState(false);
  const scrollY = useSharedValue(0);
  const pull = useSharedValue(0);
  const base = useSharedValue(0);
  const armed = useSharedValue(0);
  const busy = useSharedValue(0);

  const settle = (to: number) => {
    "worklet";
    pull.value = reduce ? withTiming(to, { duration: 120 }) : withSpring(to, { ...spring, mass: 1 });
  };

  const warn = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  const run = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      AccessibilityInfo.announceForAccessibility("새로고침 완료");
      setRefreshing(false);
      busy.value = 0;
      armed.value = 0;
      settle(0);
    }
  };

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
    if (scrollOffset) scrollOffset.value = e.contentOffset.y;
  });

  const pan = Gesture.Pan()
    .withTestId("tactile-refresh-pan")
    .enabled(enabled)
    .activeOffsetY(4)
    .failOffsetX([-16, 16])
    .onStart((e) => {
      base.value = e.translationY;
    })
    .onUpdate((e) => {
      if (busy.value) return;
      // 목록이 맨 위가 아니면 당김이 시작되지 않는다. 스크롤하다 맨 위에 닿은 순간부터 다시 잰다.
      if (scrollY.value > 0.5) {
        base.value = e.translationY;
        if (pull.value !== 0) pull.value = 0;
        return;
      }
      const raw = Math.max(e.translationY - base.value, 0);
      // 고무줄: 당길수록 무거워지고 maxDistance 를 넘지 않는다
      const next = maxDistance * (1 - 1 / ((raw * 0.55) / maxDistance + 1));
      pull.value = next;
      const a = next >= triggerDistance ? 1 : 0;
      if (a !== armed.value) {
        armed.value = a;
        if (a) runOnJS(warn)();
      }
    })
    .onEnd(() => {
      if (busy.value) return;
      if (armed.value) {
        busy.value = 1;
        settle(triggerDistance * 0.75);
        runOnJS(run)();
      } else settle(0);
    });

  const content = useAnimatedStyle(() => ({ transform: [{ translateY: pull.value }] }));
  const indicator = useAnimatedStyle(() => {
    const t = interpolate(pull.value, [0, triggerDistance], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: t,
      transform: [{ translateY: pull.value / 2 - 16 }, { rotate: `${t * 270}deg` }, { scale: 0.6 + t * 0.4 }],
    };
  });
  const ring = useAnimatedStyle(() => ({ borderColor: pull.value >= triggerDistance ? color : "#B0B8C1" }));

  return (
    <View style={styles.fill}>
      <Animated.View pointerEvents="none" style={[styles.indicator, { top: indicatorTop }, indicator]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {refreshing ? <ActivityIndicator color={color} /> : <Animated.View style={[styles.ring, ring]} />}
      </Animated.View>
      <GestureDetector gesture={Gesture.Simultaneous(pan, Gesture.Native())}>
        <Animated.ScrollView {...rest} bounces={false} overScrollMode="never" onScroll={onScroll} scrollEventThrottle={16} style={[rest.style, content]}>
          {screenReader ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel}
              accessibilityState={{ busy: refreshing }}
              disabled={refreshing}
              onPress={() => {
                busy.value = 1;
                run();
              }}
              style={styles.srButton}
            >
              <Text style={[styles.srText, { color }]}>{refreshing ? "새로고침 중…" : accessibilityLabel}</Text>
            </Pressable>
          ) : null}
          {children}
        </Animated.ScrollView>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: "hidden" },
  indicator: { alignItems: "center", height: 32, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 },
  ring: { borderRadius: 11, borderRightColor: "transparent", borderWidth: 3, height: 22, width: 22 },
  srButton: { alignItems: "center", minHeight: 44, justifyContent: "center" },
  srText: { fontSize: 15, fontWeight: "600" },
});
