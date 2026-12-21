// Tactile · Wheel Picker (돌려서 고르는 날짜·시간)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 던지면 관성으로 돌다가 한 칸에 걸리고, 칸이 바뀔 때마다 selection.
// 열마다 따로 돌고, 보이는 칸을 누르면 그 칸이 가운데로 온다. 스크린리더는 '늘리기/줄이기' 동작으로 고른다.
//
// <WheelPicker
//   columns={[["오늘", "내일"], ["오전 9시", "오전 10시"]]}
//   labels={["날짜", "시간"]}
//   onChange={(picked) => setWhen(picked)}   // [0, 1] = 오늘, 오전 10시
// />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from "react-native";

export type WheelPickerProps = {
  columns: string[][];
  /** 스크린리더가 읽는 열 이름 */
  labels: string[];
  /** 열마다 고른 칸의 번호 */
  onChange: (picked: number[]) => void;
  /** 처음에 골라 둘 칸. 나중에 바꿔도 바퀴는 따라 움직이지 않는다. */
  initial?: number[];
  /** 한 번에 보이는 칸 수(홀수) */
  visible?: number;
  itemHeight?: number;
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

export function WheelPicker({ columns, labels, onChange, initial, visible = 5, itemHeight = 44 }: WheelPickerProps) {
  const picked = useRef(initial ?? columns.map(() => 0));
  return (
    <View style={[styles.row, { height: itemHeight * visible }]}>
      <View pointerEvents="none" style={[styles.band, { height: itemHeight, top: ((visible - 1) / 2) * itemHeight }]} />
      {columns.map((items, c) => (
        <Wheel
          key={labels[c]}
          items={items}
          label={labels[c]}
          start={picked.current[c]}
          visible={visible}
          height={itemHeight}
          onPick={(i) => {
            picked.current = picked.current.map((x, k) => (k === c ? i : x));
            onChange(picked.current);
          }}
        />
      ))}
    </View>
  );
}

function Wheel({ items, label, start, visible, height, onPick }: { items: string[]; label: string; start: number; visible: number; height: number; onPick: (i: number) => void }) {
  const reduce = useReduceMotion();
  const first = useRef(start).current; // 처음 자리. 다시 그려도 바퀴를 되돌리지 않게 붙들어 둔다.
  const [index, setIndex] = useState(first);
  const now = useRef(first);
  const y = useRef(new Animated.Value(first * height)).current;
  const scroll = useRef<ScrollView>(null);
  const last = items.length - 1;

  const onScroll = useRef(
    Animated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { y } } }], {
      useNativeDriver: true,
      listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => live.current(e.nativeEvent.contentOffset.y),
    }),
  ).current;
  const live = useRef((_y: number) => {});
  live.current = (offset) => {
    const i = Math.max(0, Math.min(last, Math.round(offset / height)));
    if (i === now.current) return;
    now.current = i;
    setIndex(i);
    Haptics.selectionAsync();
    onPick(i);
  };
  // contentOffset 을 모르는 곳(웹)에서도 처음 자리에서 시작하게 한 번 맞춘다
  const placed = useRef(false);
  const place = () => {
    if (placed.current) return;
    placed.current = true;
    if (first > 0) scroll.current?.scrollTo({ y: first * height, animated: false });
  };
  const go = (i: number) => {
    if (i >= 0 && i <= last) scroll.current?.scrollTo({ y: i * height, animated: !reduce });
  };

  return (
    <View
      style={styles.fill}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => go(now.current + (e.nativeEvent.actionName === "increment" ? 1 : -1))}
    >
      <Animated.ScrollView
        ref={scroll}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        decelerationRate="fast"
        scrollEventThrottle={16}
        contentOffset={{ x: 0, y: first * height }}
        onLayout={place}
        onScroll={onScroll}
        contentContainerStyle={{ paddingVertical: ((visible - 1) / 2) * height }}
      >
        {items.map((t, i) => {
          // 가운데에서 멀어질수록 뒤로 말려 들어가며 흐려진다.
          const range = [-2, -1, 0, 1, 2].map((k) => (i + k) * height);
          const of = <T extends string | number>(outputRange: T[]) => y.interpolate({ inputRange: range, outputRange: outputRange as string[] | number[], extrapolate: "clamp" });
          return (
            <Pressable key={t} accessible={false} onPress={() => go(i)} style={[styles.cell, { height }]}>
              <Animated.Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.text,
                  { opacity: of([0.2, 0.45, 1, 0.45, 0.2]) },
                  !reduce && { transform: [{ perspective: 600 }, { rotateX: of(["-42deg", "-21deg", "0deg", "21deg", "42deg"]) }, { scale: of([0.86, 0.93, 1, 0.93, 0.86]) }] },
                ]}
              >
                {t}
              </Animated.Text>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: "rgba(25,31,40,0.06)", borderRadius: 14, left: 0, position: "absolute", right: 0 },
  cell: { alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  fill: { flex: 1 },
  row: { flexDirection: "row", overflow: "hidden" },
  text: { color: "#191F28", fontSize: 18, fontWeight: "600" },
});
