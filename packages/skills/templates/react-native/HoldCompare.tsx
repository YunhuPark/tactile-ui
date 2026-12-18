// Tactile · Hold to Compare (누르고 있으면 원본)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 누르고 있는 동안만 원본(전)을 보여 주고, 손을 떼면 바뀐 모습(후)으로 돌아온다.
// 누를 때 Light 진동. 스크린리더는 두 번 탭으로 켜고 끈다(checked). 동작 줄이기면 서서히 바뀌지 않고 바로 바뀐다.
//
// <HoldCompare label="보정한 사진" before={<Image source={raw} />} after={<Image source={edited} />} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text } from "react-native";

export type HoldCompareProps = {
  before: ReactNode;
  after: ReactNode;
  label: string;
  beforeLabel?: string;
  afterLabel?: string;
  height?: number;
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

export function HoldCompare({ before, after, label, beforeLabel = "원본", afterLabel = "적용", height = 260 }: HoldCompareProps) {
  const reduce = useReduceMotion();
  const [holding, setHolding] = useState(false);
  const o = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const to = holding ? 1 : 0;
    if (reduce) {
      o.setValue(to);
      return;
    }
    const a = Animated.timing(o, { toValue: to, duration: 180, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [holding, reduce, o]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. 누르고 있으면 ${beforeLabel}`}
      accessibilityState={{ checked: holding }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => setHolding((h) => !h)}
      onPressIn={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setHolding(true);
      }}
      onPressOut={() => setHolding(false)}
      style={[s.box, { height }]}
    >
      {after}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: o }]}>
        {before}
      </Animated.View>
      <Text style={s.tag}>{holding ? beforeLabel : afterLabel}</Text>
      {!holding ? <Text style={s.hint}>누르고 있으면 {beforeLabel}</Text> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: 24, overflow: "hidden" },
  tag: { backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 999, color: "#fff", fontSize: 12, fontWeight: "600", left: 12, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 4, position: "absolute", top: 12 },
  hint: { bottom: 12, color: "rgba(255,255,255,0.9)", fontSize: 12, fontWeight: "500", left: 0, position: "absolute", right: 0, textAlign: "center" },
});
