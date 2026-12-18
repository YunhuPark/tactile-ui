// Tactile · Live Value Flash (실시간 숫자 깜빡임)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 값이 바뀌면 오르면 빨강, 내리면 파랑(국내 시세 관례, up·down 으로 바꿀 수 있음)으로
// 바탕이 번쩍였다 가라앉고 ▲/▼ 와 차이가 잠깐 붙는다. 바뀔 때 Selection 진동.
// 색만으로 알리지 않게 화살표와 글로도 알리고, 스크린리더에는 바뀐 값을 읽어 준다.
//
// <ValueFlash value={price} label="현재가" format={(v) => `${v.toLocaleString()}원`} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";

export type ValueFlashProps = {
  value: number;
  /** 스크린리더가 함께 읽을 이름 */
  label: string;
  format?: (v: number) => string;
  /** 차이를 쓰는 방법. 없으면 format. 예: 등락률이면 (d) => `${d.toFixed(1)}%p` */
  formatDiff?: (d: number) => string;
  up?: string;
  down?: string;
  style?: StyleProp<TextStyle>;
};

export function ValueFlash({ value, label, format = (v) => v.toLocaleString(), formatDiff, up = "#F04452", down = "#3182F6", style }: ValueFlashProps) {
  const prev = useRef(value);
  const diff = formatDiff ?? format;
  const [tick, setTick] = useState<{ dir: 1 | -1; diff: number } | null>(null);
  const flash = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const d = value - prev.current;
    prev.current = value;
    if (d === 0) return;
    const dir = d > 0 ? 1 : -1;
    setTick({ dir, diff: Math.abs(d) });
    Haptics.selectionAsync();
    AccessibilityInfo.announceForAccessibility(`${label} ${format(value)}, ${dir > 0 ? "올라서" : "내려서"} ${diff(Math.abs(d))}`);
    let a: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      flash.setValue(1);
      a = Animated.timing(flash, { toValue: 0, duration: 700, useNativeDriver: true });
      a.start();
    });
    return () => a?.stop();
    // format·label 이 바뀌어도 번쩍이지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const color = tick ? (tick.dir > 0 ? up : down) : undefined;
  const said = tick ? `${label} ${format(value)}, ${tick.dir > 0 ? "올라서" : "내려서"} ${diff(tick.diff)}` : `${label} ${format(value)}`;
  return (
    <View style={s.row} accessible accessibilityLabel={said}>
      {color ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.flash, { backgroundColor: color, opacity: Animated.multiply(flash, 0.28) }]} /> : null}
      <Text style={[style, color ? { color } : null, s.num]}>{format(value)}</Text>
      {tick ? (
        <Text style={[style, { color, fontSize: 13, fontWeight: "600" }]}>
          {tick.dir > 0 ? "▲" : "▼"} {diff(tick.diff)}
        </Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { alignItems: "center", borderRadius: 8, flexDirection: "row", gap: 6, paddingHorizontal: 6, paddingVertical: 2 },
  flash: { borderRadius: 8 },
  num: { fontVariant: ["tabular-nums"] },
});
