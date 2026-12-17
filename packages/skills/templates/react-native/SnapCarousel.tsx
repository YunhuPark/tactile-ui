// Tactile · Snap Carousel (옆으로 넘기는 사진)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 다음 장이 살짝 보여 더 있다는 걸 알 수 있고, 한 장씩 걸리며 selection.
// 아래 점이 지금 몇 번째인지 알려 준다. 스크린리더는 점에서 '늘리기/줄이기' 동작으로 넘긴다.
//
// <SnapCarousel data={photos} keyOf={(p) => p.id} height={180} renderItem={(p) => <Image source={p.source} style={{ flex: 1 }} />} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from "react-native";

export type SnapCarouselProps<T> = {
  data: T[];
  keyOf: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  height?: number;
  /** 한 장이 차지하는 너비 비율. 1 보다 작아야 다음 장이 보인다. */
  itemFraction?: number;
  spacing?: number;
  borderRadius?: number;
  /** 지금 보는 장의 점 색 */
  color?: string;
  onChange?: (index: number) => void;
  accessibilityLabel?: string;
  /** 점이 늘어나고 줄어드는 스프링. 사진이 걸리는 움직임은 운영체제 스크롤이 맡는다. */
  spring?: { stiffness: number; damping: number; mass?: number };
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduce(v));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function SnapCarousel<T>({
  data,
  keyOf,
  renderItem,
  height = 200,
  itemFraction = 0.88,
  spacing = 10,
  borderRadius = 24,
  color = "#3182F6",
  onChange,
  accessibilityLabel = "사진",
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: SnapCarouselProps<T>) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const now = useRef(0);
  const x = useRef(new Animated.Value(0)).current;
  const scroll = useRef<ScrollView>(null);
  const item = width * itemFraction;
  const last = data.length - 1;

  const onScroll = Animated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { x } } }], {
    useNativeDriver: true,
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!item) return;
      const i = Math.max(0, Math.min(last, Math.round(e.nativeEvent.contentOffset.x / item)));
      if (i === now.current) return;
      now.current = i;
      setIndex(i);
      Haptics.selectionAsync();
      onChange?.(i);
    },
  });

  const go = (i: number) => {
    if (i >= 0 && i <= last) scroll.current?.scrollTo({ x: i * item, animated: !reduce });
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={item || undefined}
        disableIntervalMomentum
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentContainerStyle={{ paddingHorizontal: (width - item) / 2 }}
        style={{ height }}
      >
        {item > 0 &&
          data.map((d, i) => {
            // 가운데에서 멀어질수록 조금 작아진다.
            const scale = x.interpolate({ inputRange: [(i - 1) * item, i * item, (i + 1) * item], outputRange: [0.94, 1, 0.94], extrapolate: "clamp" });
            return (
              <Animated.View key={keyOf(d)} style={{ height, paddingHorizontal: spacing / 2, transform: [{ scale: reduce ? 1 : scale }], width: item }}>
                <View style={[styles.card, { borderRadius }]}>{renderItem(d, i)}</View>
              </Animated.View>
            );
          })}
      </Animated.ScrollView>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${index + 1} / ${data.length}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => go(now.current + (e.nativeEvent.actionName === "increment" ? 1 : -1))}
        style={styles.dots}
      >
        {data.map((d, i) => (
          <Dot key={keyOf(d)} on={i === index} color={color} reduce={reduce} spring={spring} />
        ))}
      </View>
    </View>
  );
}

function Dot({ on, color, reduce, spring }: { on: boolean; color: string; reduce: boolean; spring: NonNullable<SnapCarouselProps<never>["spring"]> }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  const { stiffness, damping, mass = 1 } = spring;
  useEffect(() => {
    if (reduce) v.setValue(on ? 1 : 0);
    else Animated.spring(v, { toValue: on ? 1 : 0, stiffness, damping, mass, useNativeDriver: false }).start();
  }, [on, reduce, v, stiffness, damping, mass]);
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ["#D1D6DB", color], extrapolate: "clamp" }),
          width: v.interpolate({ inputRange: [0, 1], outputRange: [6, 20] }),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, overflow: "hidden" },
  dots: { alignItems: "center", alignSelf: "center", flexDirection: "row", gap: 6, height: 24, justifyContent: "center", marginTop: 4, paddingHorizontal: 12 },
  dot: { borderRadius: 3, height: 6 },
});
