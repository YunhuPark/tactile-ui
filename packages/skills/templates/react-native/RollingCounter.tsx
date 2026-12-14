// Tactile · Rolling Counter (Odometer)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated 만 사용
// MOBILE_ANTI_SLOP 규칙 1 — 숫자를 즉시 교체하지 말고 자릿수별로 굴린다.
// 왼쪽 자리부터 35ms씩 늦게 출발해 오른쪽 자리가 마지막에 멈춘다. '동작 줄이기' 설정이면 바로 바꾼다.
// 스크린리더는 굴러가는 자리 대신 최종 값을 한 번 읽는다.
//
// <RollingCounter value={balance} suffix="원" style={{ fontSize: 32, fontWeight: "800" }} />
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type TextStyle } from "react-native";

export type RollingCounterProps = {
  value: number;
  /** 기본: 천 단위 쉼표 (ko-KR). */
  format?: (v: number) => string;
  prefix?: string;
  suffix?: string;
  style?: TextStyle;
  duration?: number;
  stagger?: number;
};

const DIGITS = "0123456789";
const comma = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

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

export function RollingCounter({ value, format = comma, prefix = "", suffix = "", style, duration = 700, stagger = 35 }: RollingCounterProps) {
  const text = format(value);
  const chars = text.split("");
  const fontSize = style?.fontSize ?? 32;
  const lineHeight = style?.lineHeight ?? Math.round(fontSize * 1.2);
  const label = `${prefix}${text}${suffix}`;

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} accessibilityLiveRegion="polite" style={styles.row}>
      {prefix ? <Text style={[style, { lineHeight }]}>{prefix}</Text> : null}
      {chars.map((ch, i) =>
        DIGITS.includes(ch) ? (
          // 오른쪽 기준 자리 번호를 키로 써서, 자릿수가 늘어도 같은 자리끼리 이어 굴린다.
          <Digit key={`d${chars.length - i}`} digit={Number(ch)} delay={i * stagger} duration={duration} lineHeight={lineHeight} style={style} />
        ) : (
          <Text key={`s${chars.length - i}`} style={[style, { lineHeight }]}>
            {ch}
          </Text>
        ),
      )}
      {suffix ? <Text style={[style, { lineHeight }]}>{suffix}</Text> : null}
    </View>
  );
}

function Digit({ digit, delay, duration, lineHeight, style }: { digit: number; delay: number; duration: number; lineHeight: number; style?: TextStyle }) {
  const reduce = useReduceMotion();
  const y = useRef(new Animated.Value(-digit * lineHeight)).current;

  useEffect(() => {
    const to = -digit * lineHeight;
    if (reduce) {
      y.setValue(to);
      return;
    }
    const a = Animated.timing(y, { toValue: to, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [digit, lineHeight, reduce, delay, duration, y]);

  return (
    <View style={{ height: lineHeight, overflow: "hidden" }}>
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        {DIGITS.split("").map((d) => (
          <Text key={d} style={[style, { lineHeight, height: lineHeight, fontVariant: ["tabular-nums"] }]}>
            {d}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
});
