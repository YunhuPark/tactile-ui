// Tactile · Page Turn (책장 넘기기)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 오른쪽을 누르거나 왼쪽으로 밀면 왼쪽 모서리를 축으로 종이가 원근을 준 채 넘어가고,
// 왼쪽을 누르거나 오른쪽으로 밀면 앞 장이 돌아온다. 넘길 때마다 Selection 진동.
// 첫·마지막 장에서 더 넘기면 살짝 버티다 돌아온다(Light). 동작 줄이기면 넘기지 않고 장만 바뀐다.
// 스크린리더는 위·아래로 쓸어 장을 넘긴다(adjustable).
//
// <PageTurn pages={chapters} label="아침 산책" onPage={save} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type PageTurnProps = {
  pages: string[];
  label?: string;
  height?: number;
  onPage?: (i: number) => void;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => alive && setReduce(v),
    );
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function PageTurn({
  pages,
  label = "책",
  height = 300,
  onPage,
  spring = SPRING,
}: PageTurnProps) {
  const reduce = useReduceMotion();
  const [i, setI] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const [width, setWidth] = useState(0);
  const t = useRef(new Animated.Value(1)).current;
  const nudge = useRef(new Animated.Value(0)).current;
  const live = useRef({ i, reduce });
  live.current = { i, reduce };

  const turn = (d: 1 | -1) => {
    const n = live.current.i + d;
    if (n < 0 || n >= pages.length) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (!live.current.reduce) {
        Animated.sequence([
          Animated.timing(nudge, {
            toValue: -10 * d,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.spring(nudge, {
            toValue: 0,
            ...spring,
            useNativeDriver: true,
          }),
        ]).start();
      }
      return;
    }
    Haptics.selectionAsync();
    setFrom(live.current.i);
    setDir(d);
    setI(n);
    live.current.i = n;
    onPage?.(n);
    if (live.current.reduce) {
      setFrom(null);
      return;
    }
    t.setValue(0);
    Animated.spring(t, { toValue: 1, ...spring, useNativeDriver: true }).start(
      ({ finished }) => finished && setFrom(null),
    );
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderRelease: (_, g) => {
        if (g.dx < -50) turn(1);
        else if (g.dx > 50) turn(-1);
      },
    }),
  ).current;

  // 왼쪽 모서리를 축으로 돌린다: 가운데로 옮겨 돌리고 다시 제자리로
  const turning = (
    page: number,
    angle: Animated.AnimatedInterpolation<string>,
    hide: Animated.AnimatedInterpolation<number>,
  ) => (
    <Animated.View
      key={`turn${page}`}
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: hide,
          transform: [
            { perspective: 1100 },
            { translateX: -width / 2 },
            { rotateY: angle },
            { translateX: width / 2 },
          ],
        },
      ]}
    >
      <Page text={pages[page]} n={page} total={pages.length} />
    </Animated.View>
  );

  const n = pages.length;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${label}, ${i + 1}/${n}쪽`}
      accessibilityValue={{ text: pages[i] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        turn(e.nativeEvent.actionName === "increment" ? 1 : -1)
      }
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height }}
    >
      {/* 끌기는 안쪽 판이 받는다. 바깥은 스크린리더용 조절 칸 */}
      <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateX: nudge }] },
          ]}
        >
          {from === null ? (
            <Page text={pages[i]} n={i} total={n} />
          ) : dir > 0 ? (
            <>
              <Page text={pages[i]} n={i} total={n} />
              {turning(
                from,
                t.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "-100deg"],
                }),
                t.interpolate({
                  inputRange: [0, 0.89, 0.9, 1],
                  outputRange: [1, 1, 0, 0],
                }),
              )}
            </>
          ) : (
            <>
              <Page text={pages[from]} n={from} total={n} />
              {turning(
                i,
                t.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["-100deg", "0deg"],
                }),
                t.interpolate({
                  inputRange: [0, 0.1, 0.11, 1],
                  outputRange: [0, 0, 1, 1],
                }),
              )}
            </>
          )}
        </Animated.View>
        <Pressable
          accessible={false}
          onPress={() => turn(-1)}
          style={[s.zone, { left: 0, width: "25%" }]}
        />
        <Pressable
          accessible={false}
          onPress={() => turn(1)}
          style={[s.zone, { right: 0, width: "33%" }]}
        />
      </View>
    </View>
  );
}

function Page({ text, n, total }: { text: string; n: number; total: number }) {
  return (
    <View style={s.page}>
      <Text style={s.text}>{text}</Text>
      <Text style={s.num}>
        {n + 1} / {total}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    backgroundColor: "#FFFDF7",
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 18,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 18,
    elevation: 4,
    flex: 1,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
  },
  text: { color: "#2B2B2B", fontSize: 16, lineHeight: 30 },
  num: {
    bottom: 12,
    color: "rgba(0,0,0,0.4)",
    fontSize: 12,
    left: 0,
    position: "absolute",
    right: 0,
    textAlign: "center",
  },
  zone: { bottom: 0, position: "absolute", top: 0 },
});
