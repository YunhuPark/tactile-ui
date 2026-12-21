// Tactile · Morphing Action Button ([결제하기] → 로딩 → ✓ 완료)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 버튼이 원으로 줄어들며 진행 중임을 보여 주고(빈 대기 없음),
// 완료 heavyImpact + 체크, 실패 mediumImpact + 좌우로 흔들고 원래 버튼으로 복귀.
//
// <MorphingActionButton label="결제하기" onPress={async () => await api.pay()} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

export type MorphingActionButtonProps = {
  label: string;
  /** 예외를 던지면 실패로 보고 흔든 뒤 원래 버튼으로 돌아간다. */
  onPress: () => Promise<void> | void;
  doneLabel?: string;
  failLabel?: string;
  color?: string;
  /** 글자와 도는 표시의 색. 밝은 버튼이면 어두운 색으로 */
  labelColor?: string;
  height?: number;
  /** 완료 표시 후 원래 버튼으로 돌아가기까지(ms). 0 이면 완료 상태로 남는다. */
  resetAfter?: number;
  disabled?: boolean;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.97, scaleX 1/0.97. 감속 설정에서는 끈다. */
  squash?: boolean;
  spring?: { stiffness: number; damping: number; mass?: number };
};

type Phase = "idle" | "busy" | "done" | "fail";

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

export function MorphingActionButton({
  label,
  onPress,
  doneLabel = "완료",
  failLabel = "다시 시도해 주세요",
  color = "#3182F6",
  labelColor = "#fff",
  height = 56,
  resetAfter = 1600,
  disabled = false,
  squash = false,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: MorphingActionButtonProps) {
  const reduce = useReduceMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [full, setFull] = useState(0);
  const morph = useRef(new Animated.Value(0)).current; // 0 = 가로 버튼, 1 = 원
  const shake = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );

  const to = (v: Animated.Value, value: number) =>
    new Promise<void>((resolve) => {
      if (reduce) {
        v.setValue(value);
        return resolve();
      }
      Animated.spring(v, { toValue: value, ...spring, useNativeDriver: false }).start(() => resolve());
    });

  const wiggle = () =>
    new Promise<void>((resolve) => {
      if (reduce) return resolve();
      Animated.sequence(
        [10, -10, 7, -7, 3, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 55, useNativeDriver: false })),
      ).start(() => resolve());
    });

  const run = async () => {
    if (phase !== "idle" || disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPhase("busy");
    const shrink = to(morph, 1);
    try {
      await onPress();
      await shrink;
      if (!alive.current) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setPhase("done");
      AccessibilityInfo.announceForAccessibility(doneLabel);
      if (resetAfter > 0) {
        await new Promise((r) => setTimeout(r, resetAfter));
        if (!alive.current) return;
        setPhase("idle");
        await to(morph, 0);
      }
    } catch {
      await shrink;
      if (!alive.current) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setPhase("fail");
      AccessibilityInfo.announceForAccessibility(failLabel);
      await to(morph, 0);
      await wiggle();
      await new Promise((r) => setTimeout(r, 900));
      if (alive.current) setPhase("idle");
    }
  };

  const width = full
    ? morph.interpolate({ inputRange: [0, 1], outputRange: [full, height] })
    : undefined;
  const bg = phase === "fail" ? "#F04452" : color;
  const text = phase === "fail" ? failLabel : label;
  const ink = phase === "fail" ? "#fff" : labelColor;

  return (
    <View style={styles.wrap} onLayout={(e: LayoutChangeEvent) => setFull(e.nativeEvent.layout.width)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={phase === "done" ? doneLabel : text}
        accessibilityState={{ disabled: disabled || phase !== "idle", busy: phase === "busy" }}
        disabled={disabled || phase !== "idle"}
        onPressIn={() => !reduce && Animated.spring(press, { toValue: 0.97, ...spring, useNativeDriver: false }).start()}
        onPressOut={() => !reduce && Animated.spring(press, { toValue: 1, ...spring, useNativeDriver: false }).start()}
        onPress={run}
      >
        <Animated.View
          style={[
            styles.button,
            {
              height,
              width,
              borderRadius: height / 2,
              backgroundColor: bg,
              opacity: disabled ? 0.4 : 1,
              transform: squash ? [{ translateX: shake }, { scaleY: press }, { scaleX: Animated.divide(1, press) }] : [{ translateX: shake }, { scale: press }],
            },
          ]}
        >
          {phase === "busy" ? (
            <ActivityIndicator color={ink} />
          ) : phase === "done" ? (
            <Text style={[styles.label, styles.check, { color: ink }]}>✓</Text>
          ) : (
            <Animated.Text
              numberOfLines={1}
              style={[styles.label, { color: ink, opacity: morph.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: "clamp" }) }]}
            >
              {text}
            </Animated.Text>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", alignSelf: "stretch" },
  button: { alignItems: "center", justifyContent: "center", alignSelf: "center", paddingHorizontal: 12 },
  label: { color: "#fff", fontSize: 17, fontWeight: "700" },
  check: { fontSize: 24, fontWeight: "800" },
});
