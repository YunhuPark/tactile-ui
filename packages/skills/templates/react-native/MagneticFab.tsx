// Tactile · Magnetic Floating Action Button (가장자리에 달라붙는 플로팅 버튼)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated + react-native-gesture-handler + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손가락을 따라오다 놓으면 던진 속도를 이어받아 가까운 좌우 가장자리로
// 스프링처럼 달라붙는다(selectionClick). 탭은 lightImpact. 스크린리더는 '왼쪽/오른쪽으로 옮기기' 동작을 제공.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// <View style={{ flex: 1 }}>
//   <Page />
//   <MagneticFab onPress={compose} accessibilityLabel="새 글"><Text style={{ color: "#fff", fontSize: 24 }}>✎</Text></MagneticFab>
// </View>
import * as Haptics from "expo-haptics";
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, View, type AccessibilityActionEvent, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

export type MagneticFabProps = {
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  /** 가장자리에서 띄울 거리 */
  margin?: number;
  color?: string;
  initialRight?: boolean;
  initialBottom?: number;
  spring?: { stiffness: number; damping: number };
  onSnap?: (side: "left" | "right") => void;
};

export function MagneticFab({
  children,
  onPress,
  accessibilityLabel,
  size = 56,
  margin = 16,
  color = "#3182F6",
  initialRight = true,
  initialBottom = 32,
  spring = { stiffness: 400, damping: 22 },
  onSnap,
}: MagneticFabProps) {
  const reduce = useReducedMotion();
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [side, setSide] = useState<"left" | "right">(initialRight ? "right" : "left");
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const pressed = useSharedValue(0);
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  const placed = useRef(false);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    w.value = width;
    h.value = height;
    if (!placed.current) {
      placed.current = true;
      x.value = initialRight ? width - size - margin : margin;
      y.value = height - size - initialBottom;
    } else {
      // 화면 회전 등: 같은 쪽 가장자리, 범위 안으로
      x.value = side === "right" ? width - size - margin : margin;
      y.value = Math.min(Math.max(y.value, margin), height - size - margin);
    }
    setArea({ w: width, h: height });
  };

  const snapped = (s: "left" | "right") => {
    Haptics.selectionAsync();
    setSide(s);
    onSnap?.(s);
  };
  const tapped = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const pan = Gesture.Pan()
    .withTestId("tactile-fab-pan")
    .minDistance(8)
    .onBegin(() => {
      startX.value = x.value;
      startY.value = y.value;
      pressed.value = withTiming(1, { duration: 120 });
    })
    .onUpdate((e) => {
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
    })
    .onEnd((e) => {
      // 던진 속도로 0.15초 뒤 위치를 예측해 가까운 쪽 가장자리로
      const center = x.value + size / 2 + e.velocityX * 0.15;
      const right = center > w.value / 2;
      const tx = right ? w.value - size - margin : margin;
      const ty = Math.min(Math.max(y.value + e.velocityY * 0.1, margin), h.value - size - margin);
      const cfg = { stiffness: spring.stiffness, damping: spring.damping };
      x.value = reduce ? withTiming(tx, { duration: 150 }) : withSpring(tx, { ...cfg, velocity: e.velocityX });
      y.value = reduce ? withTiming(ty, { duration: 150 }) : withSpring(ty, { ...cfg, velocity: e.velocityY });
      runOnJS(snapped)(right ? "right" : "left");
    })
    .onFinalize(() => {
      pressed.value = withTiming(0, { duration: 160 });
    });
  const tap = Gesture.Tap()
    .withTestId("tactile-fab-tap")
    .onBegin(() => {
      pressed.value = withTiming(1, { duration: 80 });
    })
    .onEnd(() => {
      runOnJS(tapped)();
    })
    .onFinalize(() => {
      pressed.value = withTiming(0, { duration: 160 });
    });

  const fab = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: 1 + pressed.value * (reduce ? 0 : 0.08) }],
    shadowOpacity: 0.18 + pressed.value * 0.12,
    elevation: 6 + pressed.value * 4,
  }));

  const move = (to: "left" | "right") => {
    x.value = withTiming(to === "right" ? w.value - size - margin : margin, { duration: reduce ? 0 : 280 });
    snapped(to);
  };
  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === "activate") tapped();
    else if (e.nativeEvent.actionName === "moveLeft") move("left");
    else if (e.nativeEvent.actionName === "moveRight") move("right");
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" onLayout={onLayout}>
      {area ? (
        <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
          <Animated.View
            accessible
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={side === "right" ? "오른쪽 가장자리에 있어요" : "왼쪽 가장자리에 있어요"}
            accessibilityActions={[
              { name: "activate" },
              { name: "moveLeft", label: "왼쪽으로 옮기기" },
              { name: "moveRight", label: "오른쪽으로 옮기기" },
            ]}
            onAccessibilityAction={onAccessibilityAction}
            style={[styles.fab, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }, fab]}
          >
            {children}
          </Animated.View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    left: 0,
    top: 0,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
});
