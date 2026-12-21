// Tactile · Slide to Act (밀어서 송금/결제)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 3·4 — 임계점(90%)을 넘는 순간 mediumImpact, 완료 heavyImpact, 실패·미달은 스프링 복귀.
// 스크린리더는 버튼으로 읽고, 두 번 탭(activate)으로 바로 실행한다.
//
// <SlideToAct label="밀어서 송금하기" onComplete={async () => await api.send()} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, PanResponder, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

export type SlideToActProps = {
  label: string;
  /** 예외를 던지면 손잡이가 처음 자리로 돌아간다. */
  onComplete: () => Promise<void> | void;
  doneLabel?: string;
  color?: string;
  height?: number;
  threshold?: number;
  disabled?: boolean;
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

export function SlideToAct({
  label,
  onComplete,
  doneLabel = "완료",
  color = "#3182F6",
  height = 64,
  threshold = 0.9,
  disabled = false,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: SlideToActProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const x = useRef(new Animated.Value(0)).current;
  const pad = 4;
  const knob = height - pad * 2;
  const travel = Math.max(1, width - knob - pad * 2);

  // PanResponder 는 한 번 만들어 두므로, 바뀌는 값은 ref 로 읽는다.
  const live = useRef({ travel, threshold, reduce, state, disabled, onComplete, spring });
  live.current = { travel, threshold, reduce, state, disabled, onComplete, spring };
  const over = useRef(false);

  const springTo = (to: number, velocity = 0) =>
    new Promise<void>((resolve) => {
      if (live.current.reduce) {
        x.setValue(to);
        return resolve();
      }
      Animated.spring(x, { toValue: to, velocity, ...live.current.spring, useNativeDriver: false }).start(() => resolve());
    });

  const run = async () => {
    const l = live.current;
    setState("busy");
    await springTo(l.travel);
    try {
      await l.onComplete();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setState("done");
    } catch {
      setState("idle");
      await springTo(0);
    }
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled && live.current.state === "idle",
      onMoveShouldSetPanResponder: (_e, g) => !live.current.disabled && live.current.state === "idle" && Math.abs(g.dx) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        over.current = false;
        x.stopAnimation();
      },
      onPanResponderMove: (_e, g) => {
        const l = live.current;
        const v = Math.max(0, Math.min(l.travel, g.dx));
        x.setValue(v);
        const isOver = v / l.travel >= l.threshold;
        if (isOver !== over.current) {
          over.current = isOver;
          if (isOver) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      },
      onPanResponderRelease: (_e, g) => {
        if (over.current) run();
        else springTo(0, -g.vx);
      },
      onPanResponderTerminate: () => springTo(0),
    }),
  ).current;

  // 외부에서 상태가 초기화되면 다시 처음으로
  useEffect(() => {
    if (state === "idle") over.current = false;
  }, [state]);

  const progress = x.interpolate({ inputRange: [0, travel], outputRange: [0, 1], extrapolate: "clamp" });

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={state === "done" ? doneLabel : label}
      accessibilityHint="두 번 탭하면 실행해요"
      accessibilityState={{ disabled: disabled || state !== "idle", busy: state === "busy" }}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => state === "idle" && !disabled && run()}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: `${color}1F`, opacity: disabled ? 0.5 : 1 }]}
    >
      {/* 지나온 자리는 브랜드 색으로 차오른다 */}
      <Animated.View
        style={[styles.fill, { backgroundColor: color, borderRadius: height / 2, width: Animated.add(x, knob + pad * 2), opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.28, 1] }) }]}
      />
      <Animated.Text
        style={[styles.label, { color, opacity: progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" }) }]}
      >
        {label}
      </Animated.Text>
      {state === "done" ? <Text style={[styles.label, styles.done]}>{doneLabel}</Text> : null}
      <Animated.View
        {...pan.panHandlers}
        style={[
          styles.knob,
          { width: knob, height: knob, borderRadius: knob / 2, left: pad, top: pad, transform: [{ translateX: x }] },
        ]}
      >
        {state === "done" ? (
          <View style={[styles.check, { borderColor: color }]} />
        ) : (
          <>
            <View style={[styles.shaft, { backgroundColor: color }]} />
            <View style={[styles.head, { borderColor: color }]} />
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { justifyContent: "center", overflow: "hidden" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0 },
  label: { textAlign: "center", fontSize: 16, fontWeight: "600" },
  done: { position: "absolute", left: 0, right: 0, color: "#fff", fontWeight: "700" },
  knob: {
    position: "absolute",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  // 화살표와 체크 표시. 글자로 그리면 글꼴마다 모양이 달라져서 선으로 그린다
  shaft: { position: "absolute", width: 14, height: 2.4, borderRadius: 1.2 },
  head: { width: 9.5, height: 9.5, marginLeft: 3, borderTopWidth: 2.4, borderRightWidth: 2.4, transform: [{ rotate: "45deg" }] },
  check: { width: 8, height: 14, marginTop: -4, borderBottomWidth: 2.4, borderRightWidth: 2.4, transform: [{ rotate: "45deg" }] },
});
