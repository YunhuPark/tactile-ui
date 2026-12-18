// Tactile · Filter Chips (골라 보는 필터 버튼)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 켜면 체크가 스프링으로 밀고 들어오며 이웃 버튼이 비켜선다(selection).
// 여러 개를 함께 켤 수 있고, 모두 끄면 '전체'. 결과 목록은 FilterFade 로 감싸면 새 결과가 떠오르며 자리 잡는다.
//
// <FilterChips labels={["새로운", "저장한"]} selected={picked} onChange={setPicked} />
// <FilterFade trigger={picked.join()}>{list}</FilterFade>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type FilterChipsProps = {
  labels: string[];
  /** 켜진 버튼의 번호. 비어 있으면 '전체'. */
  selected: number[];
  onChange: (selected: number[]) => void;
  allLabel?: string;
  /** 켜진 버튼의 바탕색 */
  color?: string;
  /** 줄 양끝 여백 */
  inset?: number;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.95, scaleX 1/0.95. 감속 설정에서는 끈다. */
  squash?: boolean;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };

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

export function FilterChips({ labels, selected, onChange, allLabel = "전체", color = "#3182F6", inset = 16, squash = false, spring = SPRING }: FilterChipsProps) {
  const toggle = (i: number) => onChange(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort((a, b) => a - b));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bar} contentContainerStyle={{ paddingHorizontal: inset - 4 }}>
      <Chip label={allLabel} on={selected.length === 0} check={false} color={color} squash={squash} spring={spring} onPress={() => selected.length > 0 && onChange([])} />
      {labels.map((l, i) => (
        <Chip key={l} label={l} on={selected.includes(i)} check color={color} squash={squash} spring={spring} onPress={() => toggle(i)} />
      ))}
    </ScrollView>
  );
}

function Chip({ label, on, check, color, squash, spring, onPress }: { label: string; on: boolean; check: boolean; color: string; squash: boolean; spring: Spring; onPress: () => void }) {
  const reduce = useReduceMotion();
  const open = useRef(new Animated.Value(on ? 1 : 0)).current; // 0 = 체크가 접힘, 1 = 펼쳐짐
  const { stiffness, damping, mass = 1 } = spring;
  useEffect(() => {
    if (reduce) open.setValue(on ? 1 : 0);
    else Animated.spring(open, { toValue: on ? 1 : 0, stiffness, damping, mass, useNativeDriver: false }).start();
  }, [on, reduce, open, stiffness, damping, mass]);
  const ink = on ? "#fff" : "#4E5968";
  return (
    // 보이는 높이는 36, 손가락이 닿는 높이는 44
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={styles.touch}
    >
      {({ pressed }) => (
        <View style={[styles.chip, { backgroundColor: on ? color : "#fff", transform: pressed && !reduce ? (squash ? [{ scaleY: 0.95 }, { scaleX: 1 / 0.95 }] : [{ scale: 0.95 }]) : [{ scale: 1 }] }]}>
          {check && (
            <Animated.View style={[styles.check, { opacity: open, transform: [{ scale: open }], width: open.interpolate({ inputRange: [0, 1], outputRange: [0, 20], extrapolateLeft: "clamp" }) }]}>
              <Text style={[styles.tick, { color: ink }]}>✓</Text>
            </Animated.View>
          )}
          <Text style={[styles.label, { color: ink }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** 고른 필터(trigger)가 바뀔 때마다 새 결과가 아래에서 살짝 떠오르며 자리 잡는다. */
export function FilterFade({ trigger, children, spring = SPRING }: { trigger: string; children: ReactNode; spring?: Spring }) {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(1)).current;
  const last = useRef(trigger);
  const { stiffness, damping, mass = 1 } = spring;
  useEffect(() => {
    if (last.current === trigger) return;
    last.current = trigger;
    if (reduce) return;
    v.setValue(0);
    Animated.spring(v, { toValue: 1, stiffness, damping, mass, useNativeDriver: true }).start();
  }, [trigger, reduce, v, stiffness, damping, mass]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  bar: { flexGrow: 0 },
  check: { alignItems: "flex-start", overflow: "hidden" },
  chip: { alignItems: "center", borderRadius: 18, flexDirection: "row", minHeight: 36, paddingHorizontal: 14 },
  label: { fontSize: 14, fontWeight: "600" },
  tick: { fontSize: 14, fontWeight: "800", width: 16 },
  touch: { justifyContent: "center", minHeight: 44, paddingHorizontal: 4 },
});
