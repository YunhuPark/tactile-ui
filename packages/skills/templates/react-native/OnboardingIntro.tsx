// Tactile · Onboarding Intro (첫 실행 소개 화면)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 옆으로 넘기면 그림이 글보다 늦게 따라와 깊이가 생기고, 한 장씩 걸리며 selection.
// 마지막 장에서 버튼이 '시작하기'로 바뀌고, 누르면 화면이 앞으로 열리며 앱이 나타난다(medium). 언제든 건너뛸 수 있다.
// 한 번 본 사람에게 또 뜨지 않도록, 봤는지를 앱에서 저장해 보여 줄지 정한다.
//
// <View style={{ flex: 1 }}>
//   <HomePage />
//   {firstRun && <OnboardingIntro pages={pages} topInset={insets.top} bottomInset={insets.bottom} onDone={() => setFirstRun(false)} />}
// </View>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from "react-native";

export type IntroPage = {
  /** 그림. 220×220 안팎이 알맞다. */
  art: ReactNode;
  title: string;
  text: string;
};

export type OnboardingIntroProps = {
  pages: IntroPage[];
  /** 열리는 움직임이 끝난 뒤 한 번 불린다 */
  onDone: () => void;
  color?: string;
  backgroundColor?: string;
  nextLabel?: string;
  startLabel?: string;
  skipLabel?: string;
  topInset?: number;
  bottomInset?: number;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.97, scaleX 1/0.97. 감속 설정에서는 끈다. */
  squash?: boolean;
  /** 열릴 때와 점이 늘어날 때의 스프링. 장이 걸리는 움직임은 운영체제 스크롤이 맡는다. */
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

export function OnboardingIntro({
  pages,
  onDone,
  color = "#3182F6",
  backgroundColor = "#fff",
  nextLabel = "다음",
  startLabel = "시작하기",
  skipLabel = "건너뛰기",
  topInset = 47,
  bottomInset = 16,
  squash = false,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: OnboardingIntroProps) {
  const reduce = useReduceMotion();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0); // 그림과 글을 세로 가운데에 두려고 잰다
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const now = useRef(0);
  const x = useRef(new Animated.Value(0)).current;
  const open = useRef(new Animated.Value(0)).current;
  const scroll = useRef<ScrollView>(null);
  const last = pages.length - 1;

  const onScroll = Animated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { x } } }], {
    useNativeDriver: true,
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const i = Math.max(0, Math.min(last, Math.round(e.nativeEvent.contentOffset.x / width)));
      if (i === now.current) return;
      now.current = i;
      setIndex(i);
      Haptics.selectionAsync();
    },
  });

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (reduce) return onDone();
    Animated.spring(open, { toValue: 1, ...spring, restDisplacementThreshold: 0.01, restSpeedThreshold: 0.01, useNativeDriver: true }).start(({ finished }) => finished && onDone());
  };
  const next = () => {
    if (index === last) leave();
    else scroll.current?.scrollTo({ x: (index + 1) * width, animated: !reduce });
  };

  return (
    <Animated.View
      accessibilityViewIsModal
      pointerEvents={leaving ? "none" : "auto"}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor,
          opacity: open.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: "clamp" }),
          paddingBottom: bottomInset,
          paddingTop: topInset,
          transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
        },
      ]}
    >
      <View style={styles.top}>
        {index < last && (
          <Pressable accessibilityRole="button" accessibilityLabel={skipLabel} onPress={leave} style={styles.skip}>
            <Text style={styles.skipText}>{skipLabel}</Text>
          </Pressable>
        )}
      </View>
      <Animated.ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onScroll} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={styles.fill}>
        {pages.map((p, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const of = (outputRange: number[]) => (reduce ? outputRange[1] : x.interpolate({ inputRange: range, outputRange, extrapolate: "clamp" }));
          return (
            <View key={i} style={[styles.page, { width, minHeight: height }]} accessibilityElementsHidden={i !== index} importantForAccessibility={i === index ? "auto" : "no-hide-descendants"}>
              <Animated.View style={{ transform: [{ translateX: of([width * 0.4, 0, -width * 0.4]) }, { scale: of([0.7, 1, 0.7]) }] }}>{p.art}</Animated.View>
              <Animated.View style={{ opacity: of([0, 1, 0]) }}>
                <Text style={styles.title} accessibilityRole="header">
                  {p.title}
                </Text>
                <Text style={styles.text}>{p.text}</Text>
              </Animated.View>
            </View>
          );
        })}
      </Animated.ScrollView>
      <View style={styles.dots} accessible accessibilityLabel={`${pages.length}장 중 ${index + 1}번째`}>
        {pages.map((_, i) => (
          <Dot key={i} on={i === index} color={color} reduce={reduce} spring={spring} />
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={index === last ? startLabel : nextLabel} onPress={next} style={({ pressed }) => [styles.button, { backgroundColor: color, transform: pressed && !(squash && reduce) ? (squash ? [{ scaleY: 0.97 }, { scaleX: 1 / 0.97 }] : [{ scale: 0.97 }]) : [{ scale: 1 }] }]}>
        <Text style={styles.buttonText}>{index === last ? startLabel : nextLabel}</Text>
      </Pressable>
    </Animated.View>
  );
}

function Dot({ on, color, reduce, spring }: { on: boolean; color: string; reduce: boolean; spring: NonNullable<OnboardingIntroProps["spring"]> }) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  const { stiffness, damping, mass = 1 } = spring;
  useEffect(() => {
    if (reduce) v.setValue(on ? 1 : 0);
    else Animated.spring(v, { toValue: on ? 1 : 0, stiffness, damping, mass, useNativeDriver: false }).start();
  }, [on, reduce, v, stiffness, damping, mass]);
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ["#D1D6DB", color], extrapolate: "clamp" }),
          width: v.interpolate({ inputRange: [0, 1], outputRange: [6, 22] }),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  button: { alignItems: "center", borderRadius: 18, justifyContent: "center", marginBottom: 16, marginHorizontal: 20, minHeight: 56 },
  buttonText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  dot: { borderRadius: 3, height: 6 },
  dots: { flexDirection: "row", gap: 6, justifyContent: "center", marginBottom: 24 },
  fill: { flex: 1 },
  page: { alignItems: "center", gap: 40, justifyContent: "center", paddingHorizontal: 32 },
  skip: { height: 48, justifyContent: "center", paddingHorizontal: 20 },
  skipText: { color: "#6B7684", fontSize: 15, fontWeight: "500" },
  text: { color: "#6B7684", fontSize: 16, lineHeight: 25, marginTop: 12, textAlign: "center" },
  title: { color: "#191F28", fontSize: 26, fontWeight: "700", textAlign: "center" },
  top: { alignItems: "flex-end", height: 48 },
});
