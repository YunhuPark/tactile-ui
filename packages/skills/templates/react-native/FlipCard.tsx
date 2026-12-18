// Tactile · 3D Flip Card (눌러서 뒤집는 카드)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 카드를 누르면 원근을 준 채 세로축으로 스프링 회전해 뒷면이 나온다.
// 뒷면은 미리 반 바퀴 돌려 두어 거울상으로 보이지 않는다. 뒤집을 때 Light impact.
// 동작 줄이기면 회전 없이 면만 바뀐다.
//
// <FlipCard label="오늘의 카드" front={<CardBack />} back={<Result />} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type FlipCardProps = {
  front: ReactNode;
  back: ReactNode;
  /** 스크린리더가 읽을 이름 */
  label: string;
  /** 주면 바깥에서 앞뒤를 정한다 */
  flipped?: boolean;
  onFlip?: (next: boolean) => void;
  height?: number;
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

export function FlipCard({ front, back, label, flipped: controlled, onFlip, height = 180, spring = SPRING }: FlipCardProps) {
  const reduce = useReduceMotion();
  const [own, setOwn] = useState(false);
  const flipped = controlled ?? own;
  const v = useRef(new Animated.Value(flipped ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) {
      v.setValue(flipped ? 1 : 0);
      return;
    }
    const a = Animated.spring(v, { toValue: flipped ? 1 : 0, ...spring, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [flipped, reduce, spring, v]);

  const flip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (controlled === undefined) setOwn(!flipped);
    onFlip?.(!flipped);
  };

  const face = (from: number) => ({
    transform: [{ perspective: 900 }, { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: [`${from}deg`, `${from + 180}deg`] }) }],
  });

  return (
    <Pressable
      onPress={flip}
      accessibilityRole="button"
      accessibilityState={{ checked: flipped }}
      accessibilityLabel={`${label}, ${flipped ? "뒷면" : "앞면"}. 눌러서 뒤집기`}
      style={{ height }}
    >
      <Animated.View testID="flip-front" style={[styles.face, face(0)]} importantForAccessibility="no-hide-descendants">
        {front}
      </Animated.View>
      <Animated.View testID="flip-back" style={[styles.face, face(180)]} importantForAccessibility="no-hide-descendants">
        {back}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { backfaceVisibility: "hidden", bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
});
