// Tactile · Pinch-to-Zoom & Pan Canvas (두 손가락 확대와 탄성 복귀)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + react-native-gesture-handler (2.20+, 검증 2.28) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손가락 사이 그 지점을 중심으로 확대되고, 한계(1배·최대 배율)나 가장자리를
// 넘으면 고무줄처럼 저항하다 놓는 순간 스프링으로 돌아온다. 한계에 닿으면 selectionClick.
// 두 번 탭하면 그 지점으로 확대 ↔ 원래대로(lightImpact). 스크린리더는 증가·감소 동작으로 확대·축소.
// 앱 루트가 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸져 있어야 한다(expo-router 는 이미 감쌈).
//
// <PinchZoom accessibilityLabel="상품 사진"><Image source={{ uri }} style={{ width: "100%", aspectRatio: 1 }} /></PinchZoom>
import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { StyleSheet, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";

export type PinchZoomProps = {
  children: ReactNode;
  maxScale?: number;
  doubleTapScale?: number;
  accessibilityLabel?: string;
  style?: ViewStyle;
  onScaleChange?: (scale: number) => void;
  spring?: { stiffness: number; damping: number; mass?: number };
};

export function PinchZoom({
  children,
  maxScale = 4,
  doubleTapScale = 2.5,
  accessibilityLabel,
  style,
  onScaleChange,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: PinchZoomProps) {
  const reduce = useReducedMotion();
  const [label, setLabel] = useState(1);
  const w = useSharedValue(1);
  const h = useSharedValue(1);
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const s0 = useSharedValue(1);
  const x0 = useSharedValue(0);
  const y0 = useSharedValue(0);
  const atLimit = useSharedValue(false);

  const report = (s: number) => {
    const r = Math.round(s * 10) / 10;
    setLabel(r);
    onScaleChange?.(r);
  };
  const tick = () => Haptics.selectionAsync();
  const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

  // 목표 배율에서 허용되는 이동 범위(가장자리가 안쪽으로 들어오지 않게)
  const bound = (s: number, size: number) => {
    "worklet";
    return Math.max(0, (size * s - size) / 2);
  };
  const go = (v: { value: number }, to: number) => {
    "worklet";
    v.value = reduce ? to : withSpring(to, spring);
  };
  // 가장 가까운 허용 상태로 돌아온다.
  const settle = () => {
    "worklet";
    const s = Math.min(maxScale, Math.max(1, scale.value));
    const bx = bound(s, w.value);
    const by = bound(s, h.value);
    go(scale, s);
    go(tx, Math.min(bx, Math.max(-bx, tx.value)));
    go(ty, Math.min(by, Math.max(-by, ty.value)));
    runOnJS(report)(s);
  };
  const rubber = (v: number, min: number, max: number) => {
    "worklet";
    if (v > max) return max + (v - max) * 0.3;
    if (v < min) return min - (min - v) * 0.3;
    return v;
  };

  const pinch = Gesture.Pinch()
    .withTestId("tactile-pinch")
    .onStart(() => {
      s0.value = scale.value;
      x0.value = tx.value;
      y0.value = ty.value;
      atLimit.value = false;
    })
    .onUpdate((e) => {
      const raw = s0.value * e.scale;
      const s = rubber(raw, 1, maxScale);
      // 손가락 사이 지점(중심 기준 좌표)이 제자리에 머물도록 이동을 보정한다.
      const fx = e.focalX - w.value / 2;
      const fy = e.focalY - h.value / 2;
      tx.value = fx - (fx - x0.value) * (s / s0.value);
      ty.value = fy - (fy - y0.value) * (s / s0.value);
      scale.value = s;
      const over = raw > maxScale || raw < 1;
      if (over && !atLimit.value) runOnJS(tick)();
      atLimit.value = over;
    })
    .onEnd(() => settle());

  const pan = Gesture.Pan()
    .withTestId("tactile-pan")
    .averageTouches(true)
    // 1배일 때 한 손가락 끌기는 바깥 스크롤에 양보한다(확대했거나 두 손가락일 때만 잡는다).
    .manualActivation(true)
    .onTouchesMove((e, state) => {
      if (scale.value > 1.01 || e.numberOfTouches >= 2) state.activate();
      else state.fail();
    })
    .onStart(() => {
      x0.value = tx.value;
      y0.value = ty.value;
    })
    .onUpdate((e) => {
      const bx = bound(scale.value, w.value);
      const by = bound(scale.value, h.value);
      tx.value = rubber(x0.value + e.translationX, -bx, bx);
      ty.value = rubber(y0.value + e.translationY, -by, by);
    })
    .onEnd(() => settle());

  const doubleTap = Gesture.Tap()
    .withTestId("tactile-double-tap")
    .numberOfTaps(2)
    .onEnd((e) => {
      runOnJS(tap)();
      if (scale.value > 1.01) {
        go(scale, 1);
        go(tx, 0);
        go(ty, 0);
        runOnJS(report)(1);
        return;
      }
      const s = doubleTapScale;
      const fx = e.x - w.value / 2;
      const fy = e.y - h.value / 2;
      const bx = bound(s, w.value);
      const by = bound(s, h.value);
      go(scale, s);
      go(tx, Math.min(bx, Math.max(-bx, -fx * (s - 1))));
      go(ty, Math.min(by, Math.max(-by, -fy * (s - 1))));
      runOnJS(report)(s);
    });

  const gesture = Gesture.Simultaneous(pinch, pan, doubleTap);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  const step = (dir: 1 | -1) => {
    const s = Math.min(maxScale, Math.max(1, Math.round(scale.value) + dir));
    if (s === scale.value) return;
    tick();
    go(scale, s);
    if (s === 1) {
      go(tx, 0);
      go(ty, 0);
    }
    report(s);
  };

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        collapsable={false}
        style={[styles.clip, style]}
        onLayout={(e: LayoutChangeEvent) => {
          w.value = e.nativeEvent.layout.width;
          h.value = e.nativeEvent.layout.height;
        }}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${label}배` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      >
        <Animated.View style={animated}>{children}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
});
