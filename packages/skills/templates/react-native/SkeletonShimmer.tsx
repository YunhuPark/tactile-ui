// Tactile · Skeleton Shimmer Loading (내용 모양을 닮은 로딩 자리)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated 만 사용
// MOBILE_ANTI_SLOP 규칙 2·5 — 빙글빙글 스피너 대신, 곧 나타날 내용과 같은 모양의 자리에 빛이 흐른다.
// 하나의 <Shimmer> 아래 모든 자리가 같은 박자로 빛나고(애니메이션 값 1개, 네이티브 드라이버),
// 내용이 오면 페이드로 바꾼다. '동작 줄이기' 설정이면 빛은 멈춘 채로 둔다. 스크린리더는 "불러오는 중"만 읽는다.
//
// <SkeletonSwitcher
//   loading={items == null}
//   skeleton={<Shimmer><SkeletonBox height={120} /><SkeletonText lines={3} /></Shimmer>}
// >
//   <FeedList items={items} />
// </SkeletonSwitcher>
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type DimensionValue, type LayoutChangeEvent, type ViewStyle } from "react-native";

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

type ShimmerCtx = { t: Animated.Value; base: string; highlight: string; moving: boolean };
const Ctx = createContext<ShimmerCtx | null>(null);

export type ShimmerProps = {
  children: ReactNode;
  base?: string;
  highlight?: string;
  /** 빛 한 줄기가 지나가는 시간(ms). */
  period?: number;
  accessibilityLabel?: string;
  style?: ViewStyle;
};

export function Shimmer({ children, base = "#E9ECF1", highlight = "#F7F8FA", period = 1400, accessibilityLabel = "불러오는 중", style }: ShimmerProps) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) {
      t.setValue(0);
      return;
    }
    // 끊김 없이 도는 연속 루프라 linear 가 맞다 (규칙 4 의 예외).
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: period, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduce, period, t]);

  return (
    <Ctx.Provider value={{ t, base, highlight, moving: !reduce }}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: true }}
        style={[styles.gap, style]}
      >
        {children}
      </View>
    </Ctx.Provider>
  );
}

export type SkeletonBoxProps = { width?: DimensionValue; height?: number; radius?: number; circle?: boolean; style?: ViewStyle };

/** 사각형(또는 원) 자리. Shimmer 아래에서 쓰면 빛이 흐른다. */
export function SkeletonBox({ width = "100%", height = 16, radius = 10, circle = false, style }: SkeletonBoxProps) {
  const ctx = useContext(Ctx);
  const [w, setW] = useState(0);
  const base = ctx?.base ?? "#E9ECF1";
  const size = circle ? { width: height, height, borderRadius: height / 2 } : { width, height, borderRadius: radius };
  const band = Math.max(60, w * 0.6);

  return (
    <View
      testID="tactile-skeleton"
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={[styles.box, { backgroundColor: base }, size, style]}
    >
      {ctx?.moving && w > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.band,
            { width: band, transform: [{ translateX: ctx.t.interpolate({ inputRange: [0, 1], outputRange: [-band, w] }) }] },
          ]}
        >
          {/* 그라데이션 대신 옅은 띠 3장으로 부드러운 빛 가장자리를 만든다(의존성 0). */}
          <View style={[styles.flex, { backgroundColor: ctx.highlight, opacity: 0.45 }]} />
          <View style={[styles.flex, { backgroundColor: ctx.highlight, opacity: 0.95 }]} />
          <View style={[styles.flex, { backgroundColor: ctx.highlight, opacity: 0.45 }]} />
        </Animated.View>
      ) : null}
    </View>
  );
}

export type SkeletonTextProps = { lines?: number; lineHeight?: number; gap?: number; lastLineWidth?: DimensionValue };

/** 문단 자리. 마지막 줄은 짧게. */
export function SkeletonText({ lines = 3, lineHeight = 14, gap = 10, lastLineWidth = "60%" }: SkeletonTextProps) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: lines }, (_, i) => (
        <SkeletonBox key={i} height={lineHeight} radius={lineHeight / 2} width={i === lines - 1 && lines > 1 ? lastLineWidth : "100%"} />
      ))}
    </View>
  );
}

export type SkeletonSwitcherProps = { loading: boolean; skeleton: ReactNode; children: ReactNode; duration?: number };

/** loading 이 끝나면 내용을 페이드로 드러낸다(자리 → 내용, 레이아웃 점프 없이). */
export function SkeletonSwitcher({ loading, skeleton, children, duration = 320 }: SkeletonSwitcherProps) {
  const reduce = useReduceMotion();
  const fade = useRef(new Animated.Value(loading ? 0 : 1)).current;

  useEffect(() => {
    if (loading) return fade.setValue(0);
    if (reduce) return fade.setValue(1);
    const a = Animated.timing(fade, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [loading, reduce, duration, fade]);

  if (loading) return <>{skeleton}</>;
  return <Animated.View style={{ opacity: fade }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  gap: { gap: 12 },
  box: { overflow: "hidden" },
  band: { position: "absolute", top: 0, bottom: 0, left: 0, flexDirection: "row" },
  flex: { flex: 1 },
});
