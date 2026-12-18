// Tactile · Live Progress Tracker (진행 단계 + 남은 시간)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 접수 → 준비 → 이동 → 완료처럼 지금 단계를 점과 막대로 보여 준다.
// 단계가 넘어가면 사이 막대가 스프링으로 차오르고, 지금 단계 점이 세 번 퍼지며 시선을 끈다.
// 단계가 넘어갈 때 selection, 마지막 단계에 닿으면 Heavy impact. 지금 단계 이름은 스크린리더가 바로 읽는다.
//
// <LiveTracker steps={["주문 접수", "준비 중", "가는 중", "도착"]} current={stage} eta="약 8분 남음" />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type LiveTrackerProps = {
  steps: string[];
  /** 지금 단계 번호(0부터) */
  current: number;
  /** '약 8분 남음' 같은 남은 시간. 마지막 단계에서는 숨긴다 */
  eta?: string;
  color?: string;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };
const DOT = 12;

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

export function LiveTracker({ steps, current, eta, color = "#3182F6", spring = SPRING }: LiveTrackerProps) {
  const reduce = useReduceMotion();
  const last = steps.length - 1;
  const at = Math.max(0, Math.min(last, current));
  const [width, setWidth] = useState(0);
  const fill = useRef(new Animated.Value(at / last)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const prev = useRef(at);

  useEffect(() => {
    if (at !== prev.current) {
      if (at > prev.current) {
        if (at === last) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        else Haptics.selectionAsync();
      }
      AccessibilityInfo.announceForAccessibility(`지금 단계 ${steps[at]}`);
      prev.current = at;
    }
    if (reduce) {
      fill.setValue(at / last);
      return;
    }
    const a = Animated.spring(fill, { toValue: at / last, ...spring, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [at, last, steps, reduce, spring, fill]);

  // 지금 단계 점의 물결. 끝나지 않는 애니메이션은 배터리를 먹으므로 세 번만.
  useEffect(() => {
    pulse.setValue(0);
    if (reduce || at >= last) return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }), { iterations: 3 });
    loop.start(() => pulse.setValue(0));
    return () => loop.stop();
  }, [at, last, reduce, pulse]);

  const span = Math.max(0, width - DOT);
  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.now} accessibilityLiveRegion="polite" accessibilityLabel={`지금 단계 ${steps[at]}, ${at + 1}/${steps.length}`}>
          {steps[at]}
        </Text>
        {eta && at < last ? <Text style={styles.eta}>{eta}</Text> : null}
      </View>
      <View style={styles.track} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} importantForAccessibility="no-hide-descendants">
        <View style={[styles.line, { left: DOT / 2, right: DOT / 2, backgroundColor: "rgba(0,0,0,0.08)" }]} />
        <Animated.View
          testID="tracker-fill"
          style={[styles.line, { left: DOT / 2, backgroundColor: color, width: fill.interpolate({ inputRange: [0, 1], outputRange: [0, span], extrapolate: "clamp" }) }]}
        />
        {steps.map((s, i) => (
          <View key={s + i} style={[styles.dotBox, { left: last ? (span * i) / last : 0 }]}>
            {i === at && at < last && !reduce ? (
              <Animated.View
                style={[
                  styles.dot,
                  styles.abs,
                  {
                    backgroundColor: color,
                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
                  },
                ]}
              />
            ) : null}
            <View style={[styles.dot, { backgroundColor: i <= at ? color : "#D1D6DB", transform: [{ scale: i === at ? 1.25 : 1 }] }]} />
          </View>
        ))}
      </View>
      <View style={styles.labels} importantForAccessibility="no-hide-descendants">
        {steps.map((s, i) => (
          <Text key={s + i} style={[styles.label, i === at && styles.labelNow]}>
            {s}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between" },
  now: { fontSize: 17, fontWeight: "700" },
  eta: { color: "rgba(0,0,0,0.45)", fontSize: 14 },
  track: { height: 24, marginTop: 14 },
  line: { borderRadius: 2, height: 4, position: "absolute", top: 10 },
  dotBox: { alignItems: "center", height: DOT, justifyContent: "center", position: "absolute", top: 6, width: DOT },
  dot: { borderRadius: DOT / 2, height: DOT, width: DOT },
  abs: { position: "absolute" },
  labels: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  label: { color: "rgba(0,0,0,0.45)", fontSize: 12 },
  labelNow: { color: "rgba(0,0,0,0.8)", fontWeight: "600" },
});
