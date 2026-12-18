// Tactile · Gooey Segmented Control (끈적하게 늘어나는 선택 탭)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 인디케이터의 앞쪽 가장자리는 빠르게, 뒤쪽은 늦게 따라와
// 이동 중에 늘어나고 가운데 목이 가늘어졌다가 끊어지듯 안착한다(탭 전환 selection 한 번).
// 목은 트랙 색 타원 두 개로 위·아래를 파내어 근사한다(trackColor 와 같은 색이어야 한다).
//
// <GooeySegmentedControl labels={["오늘", "이번 주", "이번 달"]} selected={tab} onChange={setTab} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type RefObject } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type GooeySegmentedProps = {
  labels: string[];
  /** 선택된 칸 번호 */
  selected: number;
  onChange: (selected: number) => void;
  /** 인디케이터 바탕색 */
  color?: string;
  /** 트랙(바탕 줄) 색. 목을 파내는 타원도 이 색이라 실제 바탕과 같아야 한다 */
  trackColor?: string;
  /** 전체 높이. 손가락이 닿는 높이라 44 아래로 내리지 않는다 */
  height?: number;
  spring?: Spring;
  /** 칸마다 짚을 때 쓰는 칸별 ref(labels 와 같은 순서). 안내 말풍선(CoachStep.target)처럼
   * 칸 위치를 재야 할 때 단다. 안 주면 칸에 ref 가 붙지 않는다. */
  segmentRefs?: (RefObject<View | null> | null)[];
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };
const PAD = 4;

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

export function GooeySegmentedControl({
  labels,
  selected,
  onChange,
  color = "#3182F6",
  trackColor = "#EFF1F4",
  height = 48,
  spring = SPRING,
  segmentRefs,
}: GooeySegmentedProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  // 인디케이터의 두 가장자리 위치(칸 단위). 쉴 때는 오른쪽 - 왼쪽 = 1.
  const left = useRef(new Animated.Value(selected)).current;
  const right = useRef(new Animated.Value(selected + 1)).current;
  const first = useRef(true);
  const { stiffness, damping, mass = 1 } = spring;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduce) {
      left.setValue(selected);
      right.setValue(selected + 1);
      return;
    }
    // 앞쪽은 뻣뻣하게(빠르게), 뒤쪽은 느슨하게(늦게). Flutter 판과 같은 비율.
    const lead = { stiffness: stiffness * 1.8, damping: damping * 0.95, mass, useNativeDriver: false };
    const trail = { stiffness: stiffness * 0.5, damping: damping * 0.85, mass, useNativeDriver: false };
    // Animated.Value 의 현재값은 내부 필드로만 읽힌다. 방향 판정에만 쓴다.
    const center = ((left as unknown as { _value: number })._value + (right as unknown as { _value: number })._value) / 2;
    const movingRight = selected + 0.5 >= center;
    Animated.spring(left, { toValue: selected, ...(movingRight ? trail : lead) }).start();
    Animated.spring(right, { toValue: selected + 1, ...(movingRight ? lead : trail) }).start();
  }, [selected, reduce, left, right, stiffness, damping, mass]);

  const segW = width > 0 ? (width - PAD * 2) / labels.length : 0;
  const segH = height - PAD * 2;
  const stretch = Animated.subtract(right, left); // 1 = 쉴 때, 그 이상 = 늘어남
  const neck = stretch.interpolate({ inputRange: [1, 2], outputRange: [0, segH * 0.3], extrapolate: "clamp" });
  const center = Animated.divide(Animated.add(left, right), 2);

  const select = (i: number) => {
    if (i === selected) return; // 같은 탭 다시 누름: 콜백도 햅틱도 없다
    Haptics.selectionAsync();
    onChange(i);
  };

  return (
    <View
      testID="tactile-gooey-track"
      style={[styles.track, { height, backgroundColor: trackColor }]}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
    >
      {segW > 0 && (
        <>
          <Animated.View
            testID="tactile-gooey-indicator"
            style={{
              position: "absolute",
              left: Animated.add(PAD, Animated.multiply(left, segW)),
              width: Animated.multiply(stretch, segW),
              top: Animated.add(PAD, stretch.interpolate({ inputRange: [1, 2], outputRange: [0, 3], extrapolate: "clamp" })),
              height: stretch.interpolate({ inputRange: [1, 2], outputRange: [segH, segH - 6], extrapolate: "clamp" }),
              borderRadius: segH / 2,
              backgroundColor: color,
            }}
          />
          {/* 목 파내기: 위·아래 가운데를 트랙 색 타원으로 덮어 오목한 허리를 만든다 */}
          {[0, 1].map((side) => (
            <Animated.View
              key={side}
              pointerEvents="none"
              style={{
                position: "absolute",
                left: Animated.add(PAD, Animated.subtract(Animated.multiply(center, segW), Animated.multiply(stretch, segW * 0.31))),
                width: Animated.multiply(stretch, segW * 0.62),
                height: Animated.multiply(neck, 2),
                top: side === 0 ? Animated.subtract(PAD, neck) : Animated.subtract(height - PAD, neck),
                borderRadius: 999,
                backgroundColor: trackColor,
              }}
            />
          ))}
        </>
      )}
      <View style={styles.row}>
        {labels.map((label, i) => (
          <Pressable
            key={label}
            ref={segmentRefs?.[i]}
            collapsable={false}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: i === selected }}
            onPress={() => select(i)}
            style={styles.cell}
          >
            <Animated.Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  // 인디케이터가 덮은 만큼만 흰 글자로 — 이동 중에도 읽힌다.
                  // 선택 상태는 굵기로도 구분해 색만으로 알리지 않는다.
                  // 스프링이 안착 근처에서 멈춰도 순백이 되도록, 중심 거리
                  // 0.1칸 이내 구간은 흰색으로 스냅한다(Flutter 판과 같은 기준).
                  color: center.interpolate({
                    inputRange: [i + 0.15, i + 0.4, i + 0.6, i + 0.85],
                    outputRange: ["#4E5968", "#FFFFFF", "#FFFFFF", "#4E5968"],
                    extrapolate: "clamp",
                  }),
                  fontWeight: i === selected ? "700" : "600",
                },
              ]}
            >
              {label}
            </Animated.Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: 999, justifyContent: "center", padding: PAD },
  row: { flexDirection: "row" },
  cell: { alignItems: "center", flex: 1, justifyContent: "center", minHeight: 40 },
  label: { fontSize: 14 },
});
