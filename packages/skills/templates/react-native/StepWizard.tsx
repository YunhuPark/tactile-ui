// Tactile · Step Wizard (한 화면 한 질문)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 긴 입력을 한 화면에 한 질문씩 쪼갠다. 다음으로 가면 질문이 옆으로 밀려 바뀌고
// (앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서) 위 진행 막대가 스프링으로 차오른다. 단계가 바뀔 때 selection.
// 마지막 단계에서만 finish(보통 확정 버튼)가 '다음' 자리에 나온다.
//
// <StepWizard steps={[{ title: "어떤 걸 받으세요?", ready: kind !== null, content: <Chips /> }, …]}
//   finish={<SlideToAct label="밀어서 예약" onComplete={book} />} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type WizardStep = {
  title: string;
  content: ReactNode;
  /** false 면 '다음'이 눌리지 않는다(아직 고르지 않음 등) */
  ready?: boolean;
};

export type StepWizardProps = {
  steps: WizardStep[];
  /** 마지막 단계에서 '다음' 자리에 놓는 것 */
  finish: ReactNode;
  color?: string;
  nextLabel?: string;
  backLabel?: string;
  onStep?: (index: number) => void;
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

export function StepWizard({
  steps,
  finish,
  color = "#3182F6",
  nextLabel = "다음",
  backLabel = "이전",
  onStep,
  spring = SPRING,
}: StepWizardProps) {
  const reduce = useReduceMotion();
  const n = steps.length;
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [width, setWidth] = useState(0);
  const bar = useRef(new Animated.Value(1 / n)).current;
  const slide = useRef(new Animated.Value(1)).current;

  const go = (to: number) => {
    if (to < 0 || to >= n || to === i) return;
    Haptics.selectionAsync();
    setDir(to > i ? 1 : -1);
    setPrev(i);
    setI(to);
    onStep?.(to);
    AccessibilityInfo.announceForAccessibility(steps[to].title);
    if (reduce) {
      bar.setValue((to + 1) / n);
      slide.setValue(1);
      setPrev(null);
      return;
    }
    Animated.spring(bar, { toValue: (to + 1) / n, ...spring, useNativeDriver: false }).start();
    slide.setValue(0);
    Animated.spring(slide, { toValue: 1, ...spring, useNativeDriver: true }).start(({ finished }) => finished && setPrev(null));
  };

  const page = (k: number) => (
    <View>
      <Text style={styles.title} accessibilityRole="header">
        {steps[k].title}
      </Text>
      <View style={styles.content}>{steps[k].content}</View>
    </View>
  );
  const step = steps[i];
  const last = i === n - 1;
  const ready = step.ready !== false;

  return (
    <View>
      <View style={styles.top}>
        <View
          style={styles.barTrack}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="진행"
          accessibilityValue={{ min: 1, max: n, now: i + 1, text: `${i + 1}/${n}` }}
        >
          <Animated.View
            testID="wizard-bar"
            style={[styles.barFill, { backgroundColor: color, width: bar.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"], extrapolate: "clamp" }) }]}
          />
        </View>
        <Text style={styles.count} importantForAccessibility="no">
          {i + 1}/{n}
        </Text>
      </View>
      <View style={styles.pages} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {prev !== null ? (
          <Animated.View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: slide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, -dir * width] }) }],
              },
            ]}
          >
            {page(prev)}
          </Animated.View>
        ) : null}
        <Animated.View
          key={i}
          style={{
            opacity: slide,
            transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [dir * width, 0] }) }],
          }}
        >
          {page(i)}
        </Animated.View>
      </View>
      <View style={styles.buttons}>
        {i > 0 ? (
          <Pressable onPress={() => go(i - 1)} accessibilityRole="button" style={styles.back}>
            <Text style={styles.backText}>{backLabel}</Text>
          </Pressable>
        ) : null}
        <View style={styles.grow}>
          {last ? (
            finish
          ) : (
            <Pressable
              onPress={() => go(i + 1)}
              disabled={!ready}
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready }}
              style={({ pressed }) => [styles.next, { backgroundColor: color, opacity: ready ? 1 : 0.4, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <Text style={styles.nextText}>{nextLabel}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: "center", flexDirection: "row", gap: 12 },
  barTrack: { backgroundColor: "rgba(0,0,0,0.08)", borderRadius: 3, flex: 1, height: 6, overflow: "hidden" },
  barFill: { borderRadius: 3, height: 6 },
  count: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "600" },
  pages: { marginTop: 16, overflow: "hidden" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 27 },
  content: { marginTop: 12 },
  buttons: { alignItems: "center", flexDirection: "row", gap: 8, marginTop: 24 },
  back: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.05)", borderRadius: 14, height: 48, justifyContent: "center", paddingHorizontal: 20 },
  backText: { fontSize: 15, fontWeight: "600" },
  grow: { flex: 1 },
  next: { alignItems: "center", borderRadius: 14, height: 48, justifyContent: "center" },
  nextText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
