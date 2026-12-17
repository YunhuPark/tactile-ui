// Tactile · Physics Card Deck (좌우로 넘기는 카드 스택)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + react-native-gesture-handler (2.20+, 검증 2.28) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 끄는 만큼 카드가 기울고, 좋아요/패스 도장이 진해진다.
// 임계점(폭의 35%)을 넘기면 mediumImpact, 던지면 손을 뗀 속도 그대로 날아가고(heavyImpact) 뒤 카드가 올라온다.
// 버튼(ref.swipe)·스크린리더 동작으로도 같은 결정을 내릴 수 있다.
// 앱 루트가 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸져 있어야 한다(expo-router 는 이미 감쌈).
//
// const deck = useRef<SwipeCardDeckHandle>(null);
// <SwipeCardDeck ref={deck} items={profiles} keyOf={(p) => p.id} renderCard={(p) => <ProfileCard p={p} />}
//   onSwipe={(p, dir) => (dir === "right" ? like(p) : pass(p))} />
import * as Haptics from "expo-haptics";
import { forwardRef, useImperativeHandle, useState, type ReactElement, type ReactNode, type Ref } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Extrapolation, interpolate, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

export type SwipeDirection = "left" | "right";
export type SwipeCardDeckHandle = { swipe: (dir: SwipeDirection) => void };

export type SwipeCardDeckProps<T> = {
  items: T[];
  keyOf: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onSwipe: (item: T, dir: SwipeDirection) => void;
  /** 카드가 다 떨어졌을 때 */
  empty?: ReactNode;
  /** 폭 대비 비율 */
  threshold?: number;
  likeLabel?: string;
  passLabel?: string;
  /** 세로로 스크롤되는 화면 안에 둘 때 켠다. 위아래로 밀면 카드 대신 화면이 움직인다. */
  inScroll?: boolean;
  spring?: { stiffness: number; damping: number; mass?: number };
};

function Deck<T>(
  {
    items,
    keyOf,
    renderCard,
    onSwipe,
    empty = null,
    threshold = 0.35,
    likeLabel = "좋아요",
    passLabel = "패스",
    inScroll = false,
    spring = { stiffness: 320, damping: 30, mass: 1 },
  }: SwipeCardDeckProps<T>,
  ref: Ref<SwipeCardDeckHandle>,
) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const w = useSharedValue(360);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const armed = useSharedValue(0); // -1 패스 쪽, 1 좋아요 쪽, 0 없음
  const busy = useSharedValue(false);
  const top = items[index];

  const medium = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  // 날아간 뒤: 결정 햅틱 + 콜백 + 다음 카드
  const complete = (dir: SwipeDirection) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const item = items[index];
    setIndex((i) => i + 1);
    tx.value = 0;
    ty.value = 0;
    armed.value = 0;
    busy.value = false;
    if (item !== undefined) onSwipe(item, dir);
  };

  const flyOut = (dir: SwipeDirection, vx = 0) => {
    "worklet";
    busy.value = true;
    const to = (dir === "right" ? 1 : -1) * w.value * 1.5;
    const done = (finished?: boolean) => {
      "worklet";
      if (finished) runOnJS(complete)(dir);
    };
    if (reduce) {
      tx.value = withTiming(to, { duration: 1 }, done);
      return;
    }
    // 손을 뗀 속도를 그대로 이어받아 날아간다.
    tx.value = withSpring(to, { ...spring, velocity: vx, overshootClamping: true }, done);
  };

  useImperativeHandle(ref, () => ({
    swipe: (dir) => {
      if (busy.value || top === undefined) return;
      flyOut(dir);
    },
  }));

  const base = Gesture.Pan();
  if (inScroll) base.activeOffsetX([-12, 12]).failOffsetY([-12, 12]);
  const pan = base
    .withTestId("tactile-card-pan")
    .enabled(top !== undefined)
    .onUpdate((e) => {
      if (busy.value) return;
      tx.value = e.translationX;
      ty.value = e.translationY * 0.4;
      const side = Math.abs(e.translationX) >= w.value * threshold ? Math.sign(e.translationX) : 0;
      if (side !== 0 && side !== armed.value) runOnJS(medium)();
      armed.value = side;
    })
    .onEnd((e) => {
      if (busy.value) return;
      const fling = Math.abs(e.velocityX) > 800 && Math.sign(e.velocityX) === Math.sign(e.translationX);
      if (armed.value !== 0 || fling) {
        flyOut(e.translationX > 0 ? "right" : "left", e.velocityX);
        return;
      }
      armed.value = 0;
      tx.value = reduce ? 0 : withSpring(0, spring);
      ty.value = reduce ? 0 : withSpring(0, spring);
    });

  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${interpolate(tx.value, [-w.value, 0, w.value], [-12, 0, 12], Extrapolation.CLAMP)}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [0, w.value * threshold], [0, 1], Extrapolation.CLAMP) }));
  const passStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [-w.value * threshold, 0], [1, 0], Extrapolation.CLAMP) }));
  // 뒤 카드는 앞 카드가 멀어질수록 커지며 올라온다.
  const nextStyle = useAnimatedStyle(() => {
    const p = interpolate(Math.abs(tx.value), [0, w.value * threshold], [0, 1], Extrapolation.CLAMP);
    return { transform: [{ scale: 0.94 + 0.06 * p }, { translateY: 14 * (1 - p) }] };
  });

  if (top === undefined) return <View style={styles.fill}>{empty}</View>;
  const next = items[index + 1];

  return (
    <View style={styles.fill} onLayout={(e: LayoutChangeEvent) => (w.value = e.nativeEvent.layout.width)}>
      {next !== undefined ? (
        <Animated.View key={keyOf(next)} style={[styles.card, nextStyle]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {renderCard(next)}
        </Animated.View>
      ) : null}
      <GestureDetector gesture={pan}>
        <Animated.View
          key={keyOf(top)}
          style={[styles.card, topStyle]}
          accessible
          accessibilityHint="오른쪽으로 밀면 좋아요, 왼쪽으로 밀면 패스"
          accessibilityActions={[
            { name: "like", label: likeLabel },
            { name: "pass", label: passLabel },
          ]}
          onAccessibilityAction={(e) => !busy.value && flyOut(e.nativeEvent.actionName === "like" ? "right" : "left")}
        >
          {renderCard(top)}
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.like, likeStyle]}>
            <Text style={[styles.stampText, { color: "#16C784" }]}>{likeLabel}</Text>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.pass, passStyle]}>
            <Text style={[styles.stampText, { color: "#F04452" }]}>{passLabel}</Text>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** forwardRef 는 제네릭을 잃으므로 타입을 되살려 내보낸다. */
export const SwipeCardDeck = forwardRef(Deck) as <T>(props: SwipeCardDeckProps<T> & { ref?: Ref<SwipeCardDeckHandle> }) => ReactElement | null;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { ...StyleSheet.absoluteFillObject },
  stamp: { position: "absolute", top: 28, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 3, borderRadius: 8 },
  like: { left: 24, borderColor: "#16C784", transform: [{ rotate: "-14deg" }] },
  pass: { right: 24, borderColor: "#F04452", transform: [{ rotate: "14deg" }] },
  stampText: { fontSize: 26, fontWeight: "900" },
});
