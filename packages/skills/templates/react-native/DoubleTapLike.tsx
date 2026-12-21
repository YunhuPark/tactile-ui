// Tactile · Double Tap Like (두 번 눌러 좋아요)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 두 번 누른 바로 그 자리에서 하트가 스프링으로 튀어 오른 뒤 떠오르며 사라진다(medium).
// 두 번 누르기는 켜기만 한다(실수로 꺼지지 않게). 끄기와 스크린리더는 오른쪽 아래 하트 버튼이 맡는다.
// 사진처럼 따로 누를 것이 없는 내용을 감싼다(위에 누름을 받는 층을 얹는다).
//
// <DoubleTapLike liked={liked} onChange={setLiked}><Image source={photo} style={{ flex: 1 }} /></DoubleTapLike>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from "react-native";

export type DoubleTapLikeProps = {
  liked: boolean;
  onChange: (liked: boolean) => void;
  children: ReactNode;
  /** 켜진 하트 버튼의 색 */
  color?: string;
  /** 튀어 오르는 하트의 크기 */
  heartSize?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** 하트가 튀는 스프링. 감쇠가 작아 한 번 출렁인다. */
  spring?: { stiffness: number; damping: number; mass?: number };
};

const DOUBLE_MS = 300;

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

export function DoubleTapLike({
  liked,
  onChange,
  children,
  color = "#FF4D5E",
  heartSize = 104,
  accessibilityLabel = "좋아요",
  style,
  spring = { stiffness: 420, damping: 16, mass: 1 },
}: DoubleTapLikeProps) {
  const reduce = useReduceMotion();
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const next = useRef(0);
  const tap = useRef({ t: 0, x: 0, y: 0 });
  const button = useRef(new Animated.Value(1)).current;
  const was = useRef(liked);
  const { stiffness, damping, mass = 1 } = spring;

  useEffect(() => {
    if (was.current === liked) return;
    was.current = liked;
    if (reduce) return;
    button.setValue(liked ? 0.4 : 0.8);
    Animated.spring(button, { toValue: 1, stiffness, damping, mass, useNativeDriver: true }).start();
  }, [liked, reduce, button, stiffness, damping, mass]);

  const onTap = (e: GestureResponderEvent) => {
    // 웹(react-native-web)에서는 누른 자리가 offsetX·Y 로 온다
    const at = e.nativeEvent as GestureResponderEvent["nativeEvent"] & { offsetX?: number; offsetY?: number };
    const x = at.locationX ?? at.offsetX ?? 0;
    const y = at.locationY ?? at.offsetY ?? 0;
    const t = Date.now();
    const twice = t - tap.current.t < DOUBLE_MS && Math.hypot(x - tap.current.x, y - tap.current.y) < 40;
    tap.current = { t: twice ? 0 : t, x, y };
    if (!twice) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const id = next.current++;
    setHearts((h) => [...h, { id, x, y }]);
    if (!liked) onChange(true);
  };

  return (
    <View style={[styles.box, style]}>
      {children}
      <Pressable testID="tactile-double-tap" accessible={false} onPress={onTap} style={StyleSheet.absoluteFill} />
      {hearts.map((h) => (
        <Heart key={h.id} x={h.x} y={h.y} size={heartSize} tilt={((h.id % 3) - 1) * 12} reduce={reduce} spring={spring} onGone={() => setHearts((all) => all.filter((x) => x.id !== h.id))} />
      ))}
      <Pressable
        accessibilityRole="togglebutton"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked: liked }}
        onPress={() => {
          if (liked) Haptics.selectionAsync();
          else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onChange(!liked);
        }}
        style={styles.button}
      >
        <Animated.View style={{ transform: [{ scale: button }] }}>
          <Text allowFontScaling={false} style={[styles.icon, { color: liked ? color : "#fff" }]}>
            {liked ? "♥︎" : "♡"}
          </Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}

/** 튀어 올라 잠깐 머문 뒤, 떠오르며 흐려진다. */
function Heart({ x, y, size, tilt, reduce, spring, onGone }: { x: number; y: number; size: number; tilt: number; reduce: boolean; spring: NonNullable<DoubleTapLikeProps["spring"]>; onGone: () => void }) {
  const grow = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const leave = useRef(new Animated.Value(0)).current;
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    const { stiffness, damping, mass = 1 } = spring;
    if (!reduce) Animated.spring(grow, { toValue: 1, stiffness, damping, mass, useNativeDriver: true }).start();
    const out = Animated.timing(leave, { toValue: 1, duration: 350, delay: 650, easing: Easing.in(Easing.quad), useNativeDriver: true });
    out.start(({ finished }) => finished && gone.current());
    return () => out.stop();
    // 태어날 때 한 번만 움직인다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.heart,
        {
          height: size * 1.2,
          left: x - size * 0.6,
          opacity: leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          top: y - size * 0.6,
          transform: [{ translateY: leave.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : -70] }) }, { rotate: `${reduce ? 0 : tilt}deg` }, { scale: grow }],
          width: size * 1.2,
        },
      ]}
    >
      <Text allowFontScaling={false} style={[styles.big, { fontSize: size, lineHeight: size * 1.2 }]}>
        ♥{"︎"}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  big: { color: "#fff", textShadowColor: "rgba(0,0,0,0.35)", textShadowOffset: { width: 0, height: 6 }, textShadowRadius: 18 },
  box: { flex: 1, overflow: "hidden" },
  button: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 24, bottom: 12, height: 48, justifyContent: "center", position: "absolute", right: 12, width: 48 },
  heart: { alignItems: "center", justifyContent: "center", position: "absolute" },
  icon: { fontSize: 26, lineHeight: 32 },
});
