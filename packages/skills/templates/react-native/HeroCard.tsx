// Tactile · Shared Element (Hero) Card (카드 → 상세로 끊김 없이 확장)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + react-native-gesture-handler (2.20+, 검증 2.28) + expo-haptics
// MOBILE_ANTI_SLOP T1 — 카드를 누르면 눌림 스케일(0.97) + lightImpact 후, 카드 자리에서 화면 전체로 커지며 상세가 된다(420ms).
// 닫을 때는 원래 카드 자리로 줄어든다(320ms). 상세를 아래로 끌어 내려도 닫힌다. '동작 줄이기'면 바로 바꾼다.
// 실험 단계인 Reanimated sharedTransitionTag 대신, 카드 위치를 재서 오버레이로 확장하는 방식이라 내비게이션 라이브러리와 무관하다.
// 앱 루트가 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸져 있어야 한다(expo-router 는 이미 감쌈).
//
// <HeroCard accessibilityLabel="모퉁이카페 결제 4,500원" renderDetail={({ close }) => <TxDetail tx={tx} onClose={close} />}>
//   <TxTile tx={tx} />
// </HeroCard>
import * as Haptics from "expo-haptics";
import { useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, Extrapolation, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

type Rect = { x: number; y: number; width: number; height: number };

export type HeroCardProps = {
  children: ReactNode;
  renderDetail: (api: { close: () => void }) => ReactNode;
  accessibilityLabel?: string;
  radius?: number;
  backgroundColor?: string;
  durationMs?: number;
  reverseDurationMs?: number;
  style?: ViewStyle;
  onOpen?: () => void;
  onClose?: () => void;
  /** 상세를 아래로 끌어 닫기. 상세 안에 스크롤이나 확대가 있으면 false 로 끈다(닫기 버튼을 둔다). */
  swipeToClose?: boolean;
  /** 길게 누름(메뉴 열기 등). 상세는 열리지 않는다. */
  onLongPress?: () => void;
  /** 스크린리더용 추가 동작 (예: 삭제) */
  accessibilityActions?: { name: string; label: string; onPress: () => void }[];
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.97, scaleX 1/0.97. 감속 설정에서는 끈다. */
  squash?: boolean;
};

// Material 3 emphasized decelerate — 출발은 빠르고 도착은 부드럽게
const EMPHASIZED = Easing.bezier(0.05, 0.7, 0.1, 1);

export function HeroCard({
  children,
  renderDetail,
  accessibilityLabel,
  radius = 16,
  backgroundColor = "#fff",
  durationMs = 420,
  reverseDurationMs = 320,
  style,
  onOpen,
  onClose,
  swipeToClose = true,
  onLongPress,
  accessibilityActions,
  squash = false,
}: HeroCardProps) {
  const reduce = useReducedMotion();
  const screen = useWindowDimensions();
  const card = useRef<View>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const p = useSharedValue(0); // 0 = 카드 자리, 1 = 전체 화면
  const drag = useSharedValue(0);
  const closing = useSharedValue(false);

  const open = () => {
    const show = (r: Rect) => {
      setRect(r);
      drag.value = 0;
      closing.value = false;
      p.value = reduce ? 1 : withTiming(1, { duration: durationMs, easing: EMPHASIZED });
      onOpen?.();
    };
    // 창 기준 카드 위치를 재서 그 자리에서 시작한다.
    if (card.current?.measureInWindow) card.current.measureInWindow((x, y, width, height) => show({ x, y, width, height }));
    else show({ x: 0, y: 0, width: screen.width, height: 0 });
  };

  const finish = () => {
    setRect(null);
    onClose?.();
  };
  const close = () => {
    if (closing.value) return;
    closing.value = true;
    if (reduce) {
      p.value = 0;
      finish();
      return;
    }
    p.value = withTiming(0, { duration: reverseDurationMs, easing: Easing.out(Easing.cubic) }, (done) => {
      if (done) runOnJS(finish)();
    });
  };

  // 상세를 아래로 끌면 따라 내려오고, 충분히 내렸거나 던지면 닫힌다.
  const pan = Gesture.Pan()
    .withTestId("tactile-hero-dismiss")
    .enabled(swipeToClose)
    .activeOffsetY(12)
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      drag.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY > 120 || e.velocityY > 800) runOnJS(close)();
      else drag.value = withSpring(0, { stiffness: 320, damping: 30 });
    });

  const frame = useAnimatedStyle(() => {
    const r = rect ?? { x: 0, y: 0, width: screen.width, height: 0 };
    const k = p.value;
    // 끌어 내리면 조금 작아지며 따라온다.
    const shrink = 1 - Math.min(drag.value / screen.height, 0.25);
    return {
      left: interpolate(k, [0, 1], [r.x, 0]),
      top: interpolate(k, [0, 1], [r.y, 0]),
      width: interpolate(k, [0, 1], [r.width, screen.width]),
      height: interpolate(k, [0, 1], [r.height, screen.height]),
      borderRadius: interpolate(k, [0, 1], [radius, 0]) + (drag.value > 0 ? 16 : 0),
      transform: [{ translateY: drag.value }, { scale: shrink }],
    };
  });
  const backdrop = useAnimatedStyle(() => ({ opacity: p.value * (1 - Math.min(drag.value / 300, 1)) * 0.4 }));
  // 카드 모습은 앞 30% 동안 사라지고, 상세는 뒤 60% 동안 나타난다.
  const cardFace = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 0.3], [1, 0], Extrapolation.CLAMP) }));
  const detailFace = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.4, 1], [0, 1], Extrapolation.CLAMP) }));

  return (
    <>
      <Pressable
        ref={card}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="열면 자세히 보여요"
        onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        onPress={open}
        onLongPress={onLongPress}
        accessibilityActions={accessibilityActions ? [{ name: "activate" }, ...accessibilityActions.map(({ name, label }) => ({ name, label }))] : undefined}
        onAccessibilityAction={
          accessibilityActions
            ? (e) => {
                const name = e.nativeEvent.actionName;
                if (name === "activate") open();
                else accessibilityActions.find((a) => a.name === name)?.onPress();
              }
            : undefined
        }
        style={({ pressed }) => [
          { borderRadius: radius, backgroundColor, overflow: "hidden", opacity: rect ? 0 : 1, transform: pressed && !reduce ? (squash ? [{ scaleY: 0.97 }, { scaleX: 1 / 0.97 }] : [{ scale: 0.97 }]) : [{ scale: 1 }] },
          style,
        ]}
      >
        {children}
      </Pressable>

      <Modal visible={!!rect} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
        {/* Modal 은 별도 루트라 제스처 루트를 다시 둔다. */}
        <GestureHandlerRootView style={styles.fill}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
          <GestureDetector gesture={pan}>
            <Animated.View style={[styles.frame, { backgroundColor }, frame]} accessibilityViewIsModal>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, cardFace]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                {children}
              </Animated.View>
              <Animated.View style={[styles.fill, detailFace]}>{renderDetail({ close })}</Animated.View>
            </Animated.View>
          </GestureDetector>
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: "#000" },
  frame: { position: "absolute", overflow: "hidden" },
});
