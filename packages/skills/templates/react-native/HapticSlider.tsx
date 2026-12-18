// Tactile · Haptic Slider & Stepper (눈금마다 걸리는 슬라이더 · 스테퍼)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 눈금을 지날 때마다 selectionClick, 끝에 닿으면 mediumImpact.
// 끄는 동안 값 말풍선이 뜨고, 놓으면 눈금으로 스프링. 스크린리더는 증가·감소 동작으로 한 눈금씩.
//
// <HapticSlider value={amount} onValueChange={setAmount} min={0} max={100000} step={5000}
//               format={(v) => `${v.toLocaleString()}원`} accessibilityLabel="금액" />
// <HapticStepper value={count} onValueChange={setCount} min={1} max={10} accessibilityLabel="수량" />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type HapticSliderProps = {
  value: number;
  /** 없으면 비활성. */
  onValueChange?: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  color?: string;
  accessibilityLabel?: string;
  spring?: Spring;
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

const plain = (v: number) => String(Math.round(v * 100) / 100);
const THUMB = 28;

export function HapticSlider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 10,
  format = plain,
  color = "#3182F6",
  accessibilityLabel,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: HapticSliderProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const frac = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min)));
  const t = useRef(new Animated.Value(frac(value))).current; // 손잡이 위치 0..1
  const tNow = useRef(frac(value));
  useEffect(() => {
    const id = t.addListener(({ value: v }) => (tNow.current = v));
    return () => t.removeListener(id);
  }, [t]);

  const ticks = Math.round((max - min) / step);
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const snap = (f: number) => clamp(min + Math.round(f * ticks) * step);

  // 부모 상태 반영이 늦어도 같은 눈금에서 햅틱이 두 번 나지 않도록 마지막으로 보낸 값을 기억한다.
  const last = useRef(value);
  const live = useRef({ width, value, onValueChange, min, max, reduce, spring, snap, frac });
  live.current = { width, value, onValueChange, min, max, reduce, spring, snap, frac };

  const emit = (v: number) => {
    const l = live.current;
    if (!l.onValueChange || v === last.current) return;
    last.current = v;
    Haptics.selectionAsync();
    if (v === l.min || v === l.max) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    l.onValueChange(v);
  };

  const springTo = (f: number) => {
    if (live.current.reduce) return t.setValue(f);
    Animated.spring(t, { toValue: f, ...live.current.spring, useNativeDriver: false }).start();
  };

  useEffect(() => {
    last.current = value;
    if (!dragging) springTo(frac(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const startX = useRef(0);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!live.current.onValueChange,
      onMoveShouldSetPanResponder: (_e, g) => !!live.current.onValueChange && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e: GestureResponderEvent) => {
        const l = live.current;
        t.stopAnimation();
        // 트랙을 누른 자리로 바로 옮긴다(손잡이를 잡았으면 그 자리 그대로).
        const x = e.nativeEvent.locationX;
        startX.current = typeof x === "number" ? x - THUMB / 2 : tNow.current * (l.width - THUMB);
        setDragging(true);
        const f = Math.max(0, Math.min(1, startX.current / Math.max(1, l.width - THUMB)));
        t.setValue(f);
        emit(l.snap(f));
      },
      onPanResponderMove: (_e, g) => {
        const l = live.current;
        const f = Math.max(0, Math.min(1, (startX.current + g.dx) / Math.max(1, l.width - THUMB)));
        t.setValue(f);
        emit(l.snap(f));
      },
      onPanResponderRelease: () => {
        setDragging(false);
        springTo(live.current.frac(last.current));
      },
      onPanResponderTerminate: () => {
        setDragging(false);
        springTo(live.current.frac(last.current));
      },
    }),
  ).current;

  const travel = Math.max(0, width - THUMB);
  const x = t.interpolate({ inputRange: [0, 1], outputRange: [0, travel] });
  const enabled = !!onValueChange;

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value, text: format(value) }}
      accessibilityState={{ disabled: !enabled }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => emit(clamp(value + (e.nativeEvent.actionName === "increment" ? step : -step)))}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.slider, { opacity: enabled ? 1 : 0.4 }]}
      {...pan.panHandlers}
    >
      {/* 자식은 터치를 받지 않아 locationX 가 항상 슬라이더 기준이 된다. */}
      <View pointerEvents="none" style={[styles.track, { marginHorizontal: THUMB / 2 }]}>
        <Animated.View style={[styles.fill, { backgroundColor: color, width: x }]} />
      </View>
      {ticks <= 40 ? (
        <View pointerEvents="none" style={[styles.ticks, { left: THUMB / 2, right: THUMB / 2 }]}>
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <View key={i} style={[styles.tick, { backgroundColor: i / ticks <= frac(value) ? color : "#D1D6DB" }]} />
          ))}
        </View>
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.thumb, { borderColor: color, transform: [{ translateX: x }, { scale: dragging ? 1.12 : 1 }] }]} />
      {dragging ? (
        <Animated.View pointerEvents="none" style={[styles.bubble, { backgroundColor: color, transform: [{ translateX: x }] }]}>
          <Text numberOfLines={1} style={styles.bubbleText}>
            {format(value)}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

export type HapticStepperProps = {
  value: number;
  onValueChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
  color?: string;
  accessibilityLabel?: string;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.92, scaleX 1/0.92. 감속 설정에서는 끈다. */
  squash?: boolean;
  spring?: Spring;
};

/** − 값 + 스테퍼. 값이 바뀌면 숫자가 살짝 튀고, 끝에 닿은 버튼은 흐려지며 더 누르면 mediumImpact. */
export function HapticStepper({
  value,
  onValueChange,
  min = 0,
  max = 99,
  step = 1,
  format = plain,
  color = "#3182F6",
  accessibilityLabel,
  squash = false,
  spring = { stiffness: 400, damping: 18, mass: 1 },
}: HapticStepperProps) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(1)).current;

  const go = (dir: number) => {
    const next = Math.max(min, Math.min(max, value + dir * step));
    if (next === value) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // 더는 못 간다
      return;
    }
    Haptics.selectionAsync();
    onValueChange(next);
    if (!reduce) {
      pop.setValue(1.18);
      Animated.spring(pop, { toValue: 1, ...spring, useNativeDriver: true }).start();
    }
  };

  const btn = (dir: number) => {
    const atEnd = dir === 1 ? value >= max : value <= min;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir === 1 ? "늘리기" : "줄이기"}
        accessibilityState={{ disabled: atEnd }}
        hitSlop={6}
        onPress={() => go(dir)}
        style={({ pressed }) => [styles.stepBtn, { opacity: atEnd ? 0.3 : 1, transform: pressed && !atEnd && !(squash && reduce) ? (squash ? [{ scaleY: 0.92 }, { scaleX: 1 / 0.92 }] : [{ scale: 0.92 }]) : [{ scale: 1 }] }]}
      >
        <Text style={[styles.stepIcon, { color }]}>{dir === 1 ? "+" : "−"}</Text>
      </Pressable>
    );
  };

  return (
    <View
      style={styles.stepper}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value, text: format(value) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => go(e.nativeEvent.actionName === "increment" ? 1 : -1)}
    >
      {btn(-1)}
      <Animated.Text style={[styles.stepValue, { transform: [{ scale: pop }] }]}>{format(value)}</Animated.Text>
      {btn(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  slider: { height: 56, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, backgroundColor: "#E5E8EB", overflow: "hidden" },
  fill: { height: 6 },
  ticks: { position: "absolute", top: 40, flexDirection: "row", justifyContent: "space-between" },
  tick: { width: 2, height: 6, borderRadius: 1 },
  thumb: {
    position: "absolute",
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: "#fff",
    borderWidth: 3,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  bubble: { position: "absolute", top: -22, left: -18, minWidth: THUMB + 36, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignItems: "center" },
  bubbleText: { color: "#fff", fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#F2F4F6", alignItems: "center", justifyContent: "center" },
  stepIcon: { fontSize: 24, fontWeight: "600", marginTop: -2 },
  stepValue: { minWidth: 48, textAlign: "center", fontSize: 20, fontWeight: "800", fontVariant: ["tabular-nums"] },
});
