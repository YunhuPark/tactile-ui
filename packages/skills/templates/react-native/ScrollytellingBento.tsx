// Tactile · Scrollytelling Bento Grid (스크롤로 넘기는 벤토 그리드 이야기)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3 — 화면이 고정된 채, 스크롤한 만큼 벤토 카드가 하나씩 떠오르고 아래 설명이
// 단계별로 바뀐다(단계가 바뀔 때 selectionClick). 진행은 손가락에 묶여 있어 되감기도 자연스럽다.
// '동작 줄이기' 설정이면 카드를 모두 보여 주고 설명만 바꾼다. 스크린리더는 모든 단계의 설명을 차례로 읽는다.
//
// <ScrollytellingBento
//   steps={[
//     { title: "모으기", body: "흩어진 계좌를 한 곳에", tile: <AccountsTile /> },
//     { title: "나누기", body: "목적별 통장으로 자동 분배", tile: <SplitTile /> },
//     { title: "불리기", body: "남는 돈은 이자로", tile: <InterestTile /> },
//   ]}
//   footer={<StartButton />}
// />
import * as Haptics from "expo-haptics";
import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

export type BentoStep = { title: string; body: string; tile: ReactNode };

export type ScrollytellingBentoProps = {
  steps: BentoStep[];
  /** 한 단계를 넘기는 데 필요한 스크롤 거리 */
  stepExtent?: number;
  header?: ReactNode;
  footer?: ReactNode;
  backgroundColor?: string;
  /** 단계 번호 색 */
  color?: string;
  onStep?: (index: number) => void;
};

function Tile({ index, progress, reduce, wide, children }: { index: number; progress: SharedValue<number>; reduce: boolean; wide: boolean; children: ReactNode }) {
  // 카드 i 는 진행이 i-0.5 → i 일 때 떠오른다 (첫 카드는 처음부터 보임)
  const style = useAnimatedStyle(() => {
    if (reduce) return { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] };
    const t = interpolate(progress.value, [index - 0.5, index], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ translateY: (1 - t) * 40 }, { scale: 0.92 + t * 0.08 }] };
  });
  return <Animated.View style={[styles.tile, wide ? styles.wide : styles.half, style]}>{children}</Animated.View>;
}

export function ScrollytellingBento({ steps, stepExtent = 360, header, footer, backgroundColor = "#fff", color = "#3182F6", onStep }: ScrollytellingBentoProps) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [vh, setVh] = useState(0);
  const y = useSharedValue(0);
  const headerH = useSharedValue(0);
  const last = useSharedValue(0);
  const n = steps.length;
  const pinLength = Math.max(n - 1, 0) * stepExtent + stepExtent / 2;

  const progress = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    progress.value = Math.min(Math.max((e.contentOffset.y - headerH.value) / stepExtent, 0), n - 1);
  });

  const changed = (i: number) => {
    Haptics.selectionAsync();
    setStep(i);
    onStep?.(i);
  };
  useAnimatedReaction(
    () => Math.min(Math.max(Math.floor(progress.value + 0.25), 0), n - 1),
    (i) => {
      if (i !== last.value) {
        last.value = i;
        runOnJS(changed)(i);
      }
    },
  );

  // 무대: 헤더가 지나가면 화면에 고정, 단계가 끝나면 다시 함께 올라간다
  const stage = useAnimatedStyle(() => ({
    transform: [{ translateY: headerH.value - y.value + Math.min(Math.max(y.value - headerH.value, 0), pinLength) }],
  }));

  const onHeader = (e: LayoutChangeEvent) => {
    headerH.value = e.nativeEvent.layout.height;
  };

  return (
    <View style={[styles.fill, { backgroundColor }]} onLayout={(e) => setVh(e.nativeEvent.layout.height)}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16}>
        <View onLayout={onHeader}>{header}</View>
        {/* 무대 아래 깔린 스크롤 공간. 스크린리더는 여기서 단계 설명을 차례로 읽는다 */}
        <View style={{ height: pinLength + vh }}>
          {steps.map((s, i) => (
            <View key={s.title} style={{ height: i === n - 1 ? stepExtent / 2 + vh : stepExtent }} accessible accessibilityLabel={`${i + 1}단계, ${s.title}. ${s.body}`} />
          ))}
        </View>
        {footer}
      </Animated.ScrollView>
      {vh > 0 ? (
        <Animated.View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.stage, { height: vh, backgroundColor }, stage]}
        >
          <View style={styles.grid}>
            {steps.map((s, i) => (
              <Tile key={s.title} index={i} progress={progress} reduce={reduce} wide={i % 3 === 0}>
                {s.tile}
              </Tile>
            ))}
          </View>
          <View style={styles.caption}>
            <Text style={[styles.counter, { color }]}>
              {step + 1} / {n}
            </Text>
            <Text style={styles.title}>{steps[step]?.title}</Text>
            <Text style={styles.body}>{steps[step]?.body}</Text>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { color: "#4E5968", fontSize: 16, lineHeight: 24, marginTop: 6 },
  caption: { paddingHorizontal: 24, paddingVertical: 24 },
  counter: { fontSize: 13, fontVariant: ["tabular-nums"], fontWeight: "700" },
  fill: { flex: 1 },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 12, padding: 16 },
  half: { flexBasis: "47%", flexGrow: 1 },
  stage: { left: 0, position: "absolute", right: 0, top: 0 },
  tile: { backgroundColor: "#F2F4F6", borderRadius: 20, minHeight: 120, overflow: "hidden" },
  title: { color: "#191F28", fontSize: 24, fontWeight: "700", marginTop: 4 },
  wide: { flexBasis: "100%" },
});
