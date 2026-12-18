// Tactile · Floating Hearts (떠오르는 하트)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 응원 버튼을 누를 때마다 하트가 떠올라 좌우로 흔들리며 사라진다.
// 빨리 누를수록 하트가 겹쳐 오르고, 한 번에 최대 maxHearts 개까지만 그린다. 누를 때마다 Light 진동.
// 동작 줄이기면 하트가 떠오르지 않고 버튼만 살짝 커졌다 돌아온다.
//
// <FloatingHearts count={cheers} label="응원하기" onTap={() => setCheers((n) => n + 1)} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";

export type FloatingHeartsProps = {
  count: number;
  onTap: () => void;
  /** 스크린리더가 읽을 이름. 누른 횟수가 함께 읽힌다 */
  label: string;
  color?: string;
  /** 하트가 떠오르는 높이. 버튼 위로 이만큼 공간을 비워 둔다 */
  height?: number;
  maxHearts?: number;
  riseMs?: number;
};

type Heart = { id: number; v: Animated.Value; r: number };
const BUTTON = 56;

function Rising({ heart, height, color, riseMs, onDone }: { heart: Heart; height: number; color: string; riseMs: number; onDone: () => void }) {
  useEffect(() => {
    const a = Animated.timing(heart.v, { toValue: 1, duration: riseMs, easing: Easing.linear, useNativeDriver: true });
    a.start(({ finished }) => finished && onDone());
    return () => a.stop();
    // 한 번만 떠오른다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const side = heart.r > 0.5 ? 14 : -14;
  // 네이티브 드라이버는 보간 안의 easing 을 못 쓰므로 감속 곡선을 점으로 나눠 준다.
  const y = heart.v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -0.44, -0.75, -0.94, -1].map((k) => k * height) });
  const x = heart.v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, side, 0, -side, 0] });
  const opacity = heart.v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] });
  const scale = heart.v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 1] });
  return (
    <Animated.Text
      style={[s.heart, { color, fontSize: 18 + heart.r * 10, left: (heart.r - 0.5) * 36, opacity, transform: [{ translateY: y }, { translateX: x }, { scale }] }]}
    >
      ♥
    </Animated.Text>
  );
}

export function FloatingHearts({ count, onTap, label, color = "#F04452", height = 160, maxHearts = 14, riseMs = 1400 }: FloatingHeartsProps) {
  const [hearts, setHearts] = useState<Heart[]>([]);
  const seq = useRef(0);
  const pop = useRef(new Animated.Value(1)).current;
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r));
  }, []);

  const tap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onTap();
    if (reduce.current) {
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.12, duration: 90, useNativeDriver: true }),
        Animated.timing(pop, { toValue: 1, duration: 90, useNativeDriver: true }),
      ]).start();
      return;
    }
    const id = ++seq.current;
    // 황금비로 돌려 가며 고르게 퍼뜨린다.
    setHearts((h) => [...h.slice(-(maxHearts - 1)), { id, v: new Animated.Value(0), r: (id * 0.618) % 1 }]);
  };

  return (
    <View style={{ alignItems: "center", height: height + BUTTON, justifyContent: "flex-end", width: BUTTON + 80 }}>
      <View pointerEvents="none" style={[s.layer, { bottom: BUTTON / 2 }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {hearts.map((h) => (
          <Rising key={h.id} heart={h} height={height} color={color} riseMs={riseMs} onDone={() => setHearts((all) => all.filter((x) => x.id !== h.id))} />
        ))}
      </View>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${count.toLocaleString()}번`}
          onPress={tap}
          style={({ pressed }) => [s.button, { backgroundColor: color, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
        >
          <Text style={s.icon}>♥</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  layer: { alignItems: "center", height: 0, left: 0, position: "absolute", right: 0 },
  heart: { position: "absolute", top: -14 },
  button: {
    alignItems: "center",
    borderRadius: BUTTON / 2,
    elevation: 4,
    height: BUTTON,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { height: 6, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    width: BUTTON,
  },
  icon: { color: "#fff", fontSize: 26 },
});
