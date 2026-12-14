// Tactile · Spring Toggle (탄성 토글 스위치)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 상태 전환은 살짝 튕기는(overshoot) 스프링, 전환마다 selectionClick.
// '동작 줄이기' 설정이면 튕김 없이 바로 옮긴다. 스크린리더는 switch 로 켜짐/꺼짐을 읽는다.
//
// <SpringToggle value={on} onValueChange={setOn} accessibilityLabel="알림 받기" />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from "react-native";

export type SpringToggleProps = {
  value: boolean;
  /** 없으면 비활성(회색, 입력 무시). */
  onValueChange?: (next: boolean) => void;
  activeColor?: string;
  inactiveColor?: string;
  width?: number;
  height?: number;
  accessibilityLabel?: string;
  /** Bouncy 400/18 — 토글은 살짝 튕겨야 손맛이 난다. */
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

export function SpringToggle({
  value,
  onValueChange,
  activeColor = "#3182F6",
  inactiveColor = "#E5E8EB",
  width = 52,
  height = 32,
  accessibilityLabel,
  spring = { stiffness: 400, damping: 18, mass: 1 },
}: SpringToggleProps) {
  const reduce = useReduceMotion();
  // 색은 네이티브 드라이버로 못 바꾸므로 JS 드라이버 한 값으로 위치·색을 함께 움직인다.
  const t = useRef(new Animated.Value(value ? 1 : 0)).current;
  const pressed = useRef(new Animated.Value(0)).current;
  const disabled = !onValueChange;

  useEffect(() => {
    if (reduce) {
      t.setValue(value ? 1 : 0);
      return;
    }
    const a = Animated.spring(t, { toValue: value ? 1 : 0, ...spring, useNativeDriver: false });
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce]);

  const pad = 3;
  const thumb = height - pad * 2;
  const press = (to: number) =>
    reduce ? pressed.setValue(0) : Animated.timing(pressed, { toValue: to, duration: 120, useNativeDriver: false }).start();

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => press(1)}
      onPressOut={() => press(0)}
      onPress={() => {
        Haptics.selectionAsync();
        onValueChange?.(!value);
      }}
    >
      <Animated.View
        style={[
          styles.track,
          {
            width,
            height,
            borderRadius: height / 2,
            opacity: disabled ? 0.4 : 1,
            backgroundColor: t.interpolate({ inputRange: [0, 1], outputRange: [inactiveColor, activeColor] }),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              height: thumb,
              borderRadius: thumb / 2,
              top: pad,
              // 누르는 동안 엄지가 옆으로 살짝 늘어난다 (iOS 감각).
              width: pressed.interpolate({ inputRange: [0, 1], outputRange: [thumb, thumb + 6] }),
              left: t.interpolate({ inputRange: [0, 1], outputRange: [pad, width - thumb - pad] }),
              // 켜진 쪽에서는 늘어난 만큼 왼쪽으로 자라게 한다.
              marginLeft: Animated.multiply(Animated.multiply(t, pressed), -6),
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { justifyContent: "center" },
  thumb: {
    position: "absolute",
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
