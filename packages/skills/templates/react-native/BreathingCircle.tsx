// Tactile · Breathing Circle (숨쉬기 원)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 들이쉴 때 천천히 커지고 내쉴 때 작아지는 원.
// 숨은 시간을 따라야 하므로 스프링 대신 정해진 시간의 부드러운 곡선을 쓴다.
// 들이쉬기 시작에 Light, 내쉬기 시작에 Selection 진동 — 눈을 감아도 손으로 박자를 안다.
// 동작 줄이기면 원은 그대로 두고 글자와 진동만 바뀐다. 멈추면 작은 원으로 돌아간다.
//
// <BreathingCircle running={on} onCycle={setCount} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from "react-native";

export type BreathingCircleProps = {
  running: boolean;
  inhaleMs?: number;
  exhaleMs?: number;
  size?: number;
  color?: string;
  inhaleLabel?: string;
  exhaleLabel?: string;
  /** 한 번 들이쉬고 내쉴 때마다 몇 번째인지 */
  onCycle?: (n: number) => void;
};

export function BreathingCircle({
  running,
  inhaleMs = 4000,
  exhaleMs = 6000,
  size = 180,
  color = "#3182F6",
  inhaleLabel = "들이쉬기",
  exhaleLabel = "내쉬기",
  onCycle,
}: BreathingCircleProps) {
  const v = useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = useState<"in" | "out" | null>(null);
  const cycleRef = useRef(onCycle);
  useEffect(() => {
    cycleRef.current = onCycle;
  });

  useEffect(() => {
    if (!running) {
      const a = Animated.timing(v, { toValue: 0, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true });
      a.start();
      return () => a.stop();
    }
    let alive = true;
    let reduce = false;
    let anim: Animated.CompositeAnimation | null = null;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cycles = 0;
    const move = (to: number, ms: number) => {
      if (reduce) return;
      anim = Animated.timing(v, { toValue: to, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
      anim.start();
    };
    const loop = () => {
      if (!alive) return;
      setPhase("in");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      move(1, inhaleMs);
      timers.push(
        setTimeout(() => {
          if (!alive) return;
          setPhase("out");
          Haptics.selectionAsync();
          move(0, exhaleMs);
          timers.push(
            setTimeout(() => {
              cycles += 1;
              cycleRef.current?.(cycles);
              loop();
            }, exhaleMs),
          );
        }, inhaleMs),
      );
    };
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      reduce = r;
      loop();
    });
    return () => {
      alive = false;
      anim?.stop();
      timers.forEach(clearTimeout);
    };
  }, [running, inhaleMs, exhaleMs, v]);

  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const glow = v.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.3] });
  const label = running && phase ? (phase === "in" ? inhaleLabel : exhaleLabel) : "";
  return (
    <View style={{ alignItems: "center", height: size, justifyContent: "center", width: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: size / 2, opacity: glow, transform: [{ scale }] }]} />
      <Animated.View
        style={{ backgroundColor: color, borderRadius: size, height: size * 0.64, opacity: 0.9, position: "absolute", transform: [{ scale }], width: size * 0.64 }}
      />
      <Text accessibilityLiveRegion="polite" style={s.label}>
        {label}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
