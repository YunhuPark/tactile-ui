// Tactile · Container Transform (버튼·검색창이 전체 화면으로 변신)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·2 — 뚝 끊기는 화면 전환 대신, 누른 그 요소가 그대로 커지며 새 화면이 된다(420ms).
// 모서리는 둥근 → 각진, 내용은 중간에 크로스페이드. 닫으면 원래 자리로 되돌아간다. 열 때 lightImpact.
// 새 화면을 그리느라 JS 스레드가 바쁜 순간이라 크기 변화는 Reanimated 로 UI 스레드에서 돌린다.
// '동작 줄이기' 설정이면 짧은 페이드로 대신한다. Android 뒤로가기로도 닫힌다.
//
// <ContainerTransform
//   renderClosed={(open) => <SearchBar onPress={open} />}
//   renderOpen={(close) => <SearchScreen onBack={close} />}
// />
import * as Haptics from "expo-haptics";
import { useRef, useState, type ReactNode } from "react";
import { Modal, StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native";
import Animated, { Easing, Extrapolation, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

type Rect = { x: number; y: number; width: number; height: number };

export type ContainerTransformProps = {
  renderClosed: (open: () => void) => ReactNode;
  renderOpen: (close: () => void) => ReactNode;
  closedRadius?: number;
  closedColor?: string;
  openColor?: string;
  durationMs?: number;
  style?: ViewStyle;
  onOpen?: () => void;
  onClose?: () => void;
};

// Material fast-out-slow-in
const FAST_OUT_SLOW_IN = Easing.bezier(0.4, 0, 0.2, 1);

export function ContainerTransform({
  renderClosed,
  renderOpen,
  closedRadius = 28,
  closedColor = "#F2F4F6",
  openColor = "#fff",
  durationMs = 420,
  style,
  onOpen,
  onClose,
}: ContainerTransformProps) {
  const reduce = useReducedMotion();
  const screen = useWindowDimensions();
  const box = useRef<View>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const p = useSharedValue(0);
  const busy = useRef(false);

  const open = () => {
    if (busy.current || rect) return;
    busy.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const show = (r: Rect) => {
      setRect(r);
      p.value = withTiming(1, { duration: reduce ? 150 : durationMs, easing: FAST_OUT_SLOW_IN }, () => {
        "worklet";
        runOnJS(release)();
      });
      onOpen?.();
    };
    if (box.current?.measureInWindow) box.current.measureInWindow((x, y, width, height) => show({ x, y, width, height }));
    else show({ x: 0, y: 0, width: screen.width, height: 56 });
  };
  const release = () => {
    busy.current = false;
  };
  const finish = () => {
    setRect(null);
    busy.current = false;
    onClose?.();
  };
  const close = () => {
    if (!rect || busy.current) return;
    busy.current = true;
    p.value = withTiming(0, { duration: reduce ? 150 : durationMs * 0.8, easing: FAST_OUT_SLOW_IN }, (done) => {
      "worklet";
      if (done) runOnJS(finish)();
    });
  };

  const frame = useAnimatedStyle(() => {
    const r = rect ?? { x: 0, y: 0, width: screen.width, height: 0 };
    if (reduce) {
      // 크기는 그대로 두고 화면 전체에서 페이드만
      return { left: 0, top: 0, width: screen.width, height: screen.height, borderRadius: 0, opacity: p.value };
    }
    return {
      left: interpolate(p.value, [0, 1], [r.x, 0]),
      top: interpolate(p.value, [0, 1], [r.y, 0]),
      width: interpolate(p.value, [0, 1], [r.width, screen.width]),
      height: interpolate(p.value, [0, 1], [r.height, screen.height]),
      borderRadius: interpolate(p.value, [0, 1], [closedRadius, 0]),
      opacity: 1,
    };
  });
  // 닫힌 모습은 앞 30% 동안 사라지고, 열린 화면은 뒤 65% 동안 나타난다(중간 크로스페이드).
  const closedFace = useAnimatedStyle(() => ({ opacity: reduce ? 0 : interpolate(p.value, [0, 0.3], [1, 0], Extrapolation.CLAMP) }));
  const openFace = useAnimatedStyle(() => ({ opacity: reduce ? 1 : interpolate(p.value, [0.35, 1], [0, 1], Extrapolation.CLAMP) }));
  const bg = useAnimatedStyle(() => ({
    backgroundColor: reduce ? openColor : p.value < 0.3 ? closedColor : openColor,
  }));

  return (
    <>
      <View ref={box} collapsable={false} style={[{ borderRadius: closedRadius, backgroundColor: closedColor, opacity: rect ? 0 : 1, overflow: "hidden" }, style]}>
        {renderClosed(open)}
      </View>
      <Modal visible={!!rect} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
        <Animated.View style={[styles.frame, bg, frame]} accessibilityViewIsModal>
          {!reduce ? (
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, closedFace]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {renderClosed(() => {})}
            </Animated.View>
          ) : null}
          <Animated.View style={[styles.fill, openFace]}>{renderOpen(close)}</Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  frame: { position: "absolute", overflow: "hidden" },
});
