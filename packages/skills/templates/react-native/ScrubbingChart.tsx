// Tactile · Interactive Scrubbing Chart (문지르면 따라오는 차트)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated + react-native-gesture-handler + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 손가락을 대고 옆으로 문지르면 세로 가이드·점·툴팁이 따라오고 데이터 점마다
// selectionClick, 최고·최저점에선 lightImpact. 처음 나타날 때 선이 그려지고(빈 차트 없음, 900ms),
// 스크린리더는 위·아래 쓸기로 점 단위 이동. 선은 react-native-svg 없이 View 로 그린다.
// 세로 스크롤과 다투지 않도록 가로로 움직일 때만 문지르기로 인정한다.
//
// <ScrubbingChart
//   points={[{ label: "월", value: 4200 }, { label: "화", value: 6100 }, ...]}
//   format={(v) => `${Math.round(v).toLocaleString()}보`}
//   accessibilityLabel="이번 주 걸음 수"
// />
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type AccessibilityActionEvent, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

export type ChartPoint = { label: string; value: number };

export type ScrubbingChartProps = {
  points: ChartPoint[];
  format?: (v: number) => string;
  color?: string;
  height?: number;
  drawInMs?: number;
  accessibilityLabel?: string;
  onScrub?: (index: number | null) => void;
};

const PAD = 16;
const STROKE = 2.6;
/** 점과 점 사이를 몇 토막으로 나눠 굽힐지 */
const STEPS = 8;

export function ScrubbingChart({
  points,
  format = (v) => String(Math.round(v)),
  color = "#3182F6",
  height = 200,
  drawInMs = 900,
  accessibilityLabel = "차트",
  onScrub,
}: ScrubbingChartProps) {
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const [a11yIndex, setA11yIndex] = useState(points.length - 1);
  const reveal = useSharedValue(reduce ? 1 : 0);
  const guideX = useSharedValue(0);
  const shown = useSharedValue(0);
  const last = useSharedValue(-1);
  const count = useSharedValue(points.length);
  const plotW = useSharedValue(0);

  const { max, min, maxI, minI } = useMemo(() => {
    let maxI = 0;
    let minI = 0;
    points.forEach((p, i) => {
      if (p.value > points[maxI].value) maxI = i;
      if (p.value < points[minI].value) minI = i;
    });
    return { max: points[maxI]?.value ?? 1, min: points[minI]?.value ?? 0, maxI, minI };
  }, [points]);

  const xs = points.map((_, i) => PAD + (points.length < 2 ? 0 : (i / (points.length - 1)) * (width - PAD * 2)));
  const ys = points.map((p) => PAD + (1 - (max === min ? 0.5 : (p.value - min) / (max - min))) * (height - PAD * 2));

  // 점 사이를 부드러운 곡선으로 잇는다(가운데 점을 지나는 2차 곡선을 잘게 나눈 것)
  const curve = useMemo(() => {
    const out: [number, number][] = [[xs[0], ys[0]]];
    for (let i = 1; i < xs.length; i++) {
      const [ax, ay] = i === 1 ? [xs[0], ys[0]] : [(xs[i - 2] + xs[i - 1]) / 2, (ys[i - 2] + ys[i - 1]) / 2];
      const [bx, by] = [(xs[i - 1] + xs[i]) / 2, (ys[i - 1] + ys[i]) / 2];
      for (let k = 1; k <= STEPS; k++) {
        const t = k / STEPS;
        const [p, q, r] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
        out.push([p * ax + q * xs[i - 1] + r * bx, p * ay + q * ys[i - 1] + r * by]);
      }
    }
    if (xs.length > 1) out.push([xs[xs.length - 1], ys[ys.length - 1]]);
    return out;
  }, [xs.join(), ys.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    count.value = points.length;
  }, [points.length, count]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setWidth(w);
    plotW.value = w - PAD * 2;
    if (!reduce) reveal.value = withTiming(1, { duration: drawInMs, easing: Easing.out(Easing.cubic) });
    else reveal.value = 1;
  };

  const select = (i: number | null) => {
    setActive(i);
    onScrub?.(i);
    if (i == null) return;
    if (i === maxI || i === minI) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else Haptics.selectionAsync();
  };

  const track = (x: number) => {
    "worklet";
    const n = count.value;
    if (n === 0 || plotW.value <= 0) return;
    const t = Math.min(Math.max((x - PAD) / plotW.value, 0), 1);
    const i = Math.round(t * (n - 1));
    guideX.value = PAD + (n < 2 ? 0 : (i / (n - 1)) * plotW.value);
    if (i !== last.value) {
      last.value = i;
      runOnJS(select)(i);
    }
  };

  const pan = Gesture.Pan()
    .withTestId("tactile-scrub")
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart((e) => {
      shown.value = withTiming(1, { duration: 80 });
      last.value = -1;
      track(e.x); // 인정되는 순간의 위치부터 바로 보여 준다
    })
    .onUpdate((e) => {
      track(e.x);
    })
    .onFinalize(() => {
      shown.value = withTiming(0, { duration: 160 });
      if (last.value !== -1) runOnJS(select)(null);
      last.value = -1;
    });

  const clip = useAnimatedStyle(() => ({ width: reveal.value * Math.max(plotW.value + PAD * 2, 0) }));
  const guide = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: guideX.value }] }));

  const moveA11y = (e: AccessibilityActionEvent) => {
    const d = e.nativeEvent.actionName === "increment" ? 1 : e.nativeEvent.actionName === "decrement" ? -1 : 0;
    if (!d) return;
    const i = Math.min(Math.max(a11yIndex + d, 0), points.length - 1);
    setA11yIndex(i);
    onScrub?.(i);
  };
  const a11yPoint = points[a11yIndex];
  const extremeNote = (i: number) => (i === maxI ? ", 최고" : i === minI ? ", 최저" : "");

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={a11yPoint ? { text: `${a11yPoint.label}, ${format(a11yPoint.value)}${extremeNote(a11yIndex)}` } : undefined}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={moveA11y}
    >
      <GestureDetector gesture={pan}>
        <View style={{ height }} onLayout={onLayout}>
          {width > 0 ? (
            <>
              <Animated.View style={[styles.clip, { height }, clip]}>
                {curve.slice(1).map(([x2, y2], k) => {
                  const [x1, y1] = curve[k];
                  const len = Math.hypot(x2 - x1, y2 - y1);
                  return (
                    <View
                      key={k}
                      style={[
                        styles.segment,
                        {
                          backgroundColor: color,
                          left: (x1 + x2) / 2 - (len + STROKE) / 2,
                          top: (y1 + y2) / 2 - STROKE / 2,
                          width: len + STROKE,
                          transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
                        },
                      ]}
                    />
                  );
                })}
              </Animated.View>
              <Animated.View pointerEvents="none" style={[styles.guide, { height }, guide]}>
                <View style={[styles.guideLine, { height }]} />
              </Animated.View>
              {active != null ? (
                <>
                  <View pointerEvents="none" style={[styles.dot, { borderColor: color, left: xs[active] - 6, top: ys[active] - 6 }]} />
                  <View
                    pointerEvents="none"
                    style={[styles.tooltip, { left: Math.min(Math.max(xs[active] - 60, 0), width - 120) }]}
                  >
                    <Text style={styles.tipLabel}>{points[active].label}</Text>
                    <Text style={styles.tipValue}>{format(points[active].value)}</Text>
                  </View>
                </>
              ) : null}
            </>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { left: 0, overflow: "hidden", position: "absolute", top: 0 },
  dot: { backgroundColor: "#fff", borderRadius: 6, borderWidth: 3, height: 12, position: "absolute", width: 12 },
  guide: { left: 0, position: "absolute", top: 0, width: 1 },
  guideLine: { backgroundColor: "#B0B8C1", width: 1 },
  segment: { borderRadius: STROKE / 2, height: STROKE, position: "absolute" },
  tipLabel: { color: "#8B95A1", fontSize: 12 },
  tipValue: { color: "#191F28", fontSize: 15, fontVariant: ["tabular-nums"], fontWeight: "700" },
  tooltip: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    elevation: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    position: "absolute",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    top: -8,
    width: 120,
  },
});
