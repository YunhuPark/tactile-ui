// Tactile · Progress Ring (목표까지 차오르는 링)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용 (SVG 없이 반원 두 개로 그린다)
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 목표까지 온 만큼 링이 스프링으로 차오르고, 값이 바뀌면 이어서 차오른다.
// 목표(100%)를 처음 넘는 순간에만 Heavy impact 로 달성을 알린다(다시 내려갔다 넘으면 또 한 번).
//
// <ProgressRing progress={steps / goal} label="걸음 목표" size={120}><Text>{steps}</Text></ProgressRing>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type ProgressRingProps = {
  /** 0~1. 1을 넘으면 꽉 찬 링으로 보인다 */
  progress: number;
  /** 스크린리더가 읽을 이름. 값은 '72%'처럼 함께 읽힌다 */
  label: string;
  size?: number;
  /** 없으면 size 의 1/10 */
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  /** 링 가운데. 없으면 퍼센트를 보여 준다 */
  children?: ReactNode;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };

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

export function ProgressRing({
  progress,
  label,
  size = 96,
  strokeWidth,
  color = "#3182F6",
  trackColor = "rgba(0,0,0,0.08)",
  children,
  spring = SPRING,
}: ProgressRingProps) {
  const reduce = useReduceMotion();
  const w = strokeWidth ?? Math.max(4, Math.round(size / 10));
  const p = useRef(new Animated.Value(0)).current;
  const reached = useRef(progress >= 1);
  const target = Math.min(1, Math.max(0, progress));

  useEffect(() => {
    if (progress >= 1 && !reached.current) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    reached.current = progress >= 1;
    if (reduce) {
      p.setValue(target);
      return;
    }
    const a = Animated.spring(p, { toValue: target, ...spring, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [progress, target, reduce, spring, p]);

  // 위쪽·오른쪽 테두리만 칠한 고리(호 180도)를 반쪽 창 안에서 돌린다.
  // 오른쪽 창: 0~50%, 왼쪽 창: 50~100%. 돌리는 각도는 시계 방향.
  const right = p.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["225deg", "405deg", "405deg"], extrapolate: "clamp" });
  const left = p.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["45deg", "45deg", "225deg"], extrapolate: "clamp" });
  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: w };
  const arc = { ...ring, borderColor: "transparent", borderTopColor: color, borderRightColor: color };
  const pct = Math.round(target * 100);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: pct, text: `${pct}%` }}
      style={{ width: size, height: size }}
    >
      <View style={[styles.abs, ring, { borderColor: trackColor }]} />
      <View style={[styles.abs, { left: size / 2, width: size / 2, height: size, overflow: "hidden" }]}>
        <Animated.View testID="ring-right" style={[styles.abs, arc, { left: -size / 2, transform: [{ rotate: right }] }]} />
      </View>
      <View style={[styles.abs, { left: 0, width: size / 2, height: size, overflow: "hidden" }]}>
        <Animated.View testID="ring-left" style={[styles.abs, arc, { left: 0, transform: [{ rotate: left }] }]} />
      </View>
      <View style={[StyleSheet.absoluteFill, styles.center]} importantForAccessibility="no-hide-descendants">
        {children ?? <Text style={styles.pct}>{pct}%</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute", top: 0 },
  center: { alignItems: "center", justifyContent: "center" },
  pct: { fontSize: 15, fontWeight: "700" },
});
