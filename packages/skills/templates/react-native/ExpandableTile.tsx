// Tactile · Expandable Tile (펼치고 접기)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 누른 자리에서 스프링으로 펼쳐져 보던 위치를 잃지 않는다. 여닫을 때 selection.
// 접힌 내용은 스크린리더가 읽지 않고, 펼침/접힘 상태를 알려 준다.
//
// <ExpandableTile title="배송은 얼마나 걸리나요?">
//   <Text>보통 이틀 안에 도착해요.</Text>
// </ExpandableTile>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";

export type ExpandableTileProps = {
  title: string;
  /** 펼쳤을 때 보이는 내용 */
  children: ReactNode;
  initiallyExpanded?: boolean;
  onChange?: (open: boolean) => void;
  backgroundColor?: string;
  borderRadius?: number;
  /** 접혔을 때 높이. 누르기 쉽도록 48 이상을 권한다. */
  minHeight?: number;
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

export function ExpandableTile({
  title,
  children,
  initiallyExpanded = false,
  onChange,
  backgroundColor = "#fff",
  borderRadius = 16,
  minHeight = 56,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: ExpandableTileProps) {
  const reduce = useReduceMotion();
  const [open, setOpen] = useState(initiallyExpanded);
  const [mounted, setMounted] = useState(initiallyExpanded); // 다 접히면 내용을 뺀다
  const [height, setHeight] = useState<number | null>(null);
  const c = useRef(new Animated.Value(initiallyExpanded ? 1 : 0)).current; // 0 = 접힘, 1 = 펼침
  const wanted = useRef(initiallyExpanded);

  const toggle = () => {
    const next = !wanted.current;
    wanted.current = next;
    Haptics.selectionAsync();
    setOpen(next);
    if (next) setMounted(true);
    const done = () => {
      if (!wanted.current) setMounted(false);
    };
    if (reduce) {
      c.setValue(next ? 1 : 0);
      done();
    } else {
      Animated.spring(c, { toValue: next ? 1 : 0, ...spring, useNativeDriver: false }).start(({ finished }) => finished && done());
    }
    onChange?.(next);
  };

  // 내용의 실제 높이를 잰 뒤 그만큼 펼친다. 처음부터 펼친 칸은 재기 전까지 원래 높이대로 둔다.
  const auto = height === null && initiallyExpanded;
  return (
    <View style={[styles.tile, { backgroundColor, borderRadius }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        onPress={toggle}
        style={[styles.header, { minHeight }]}
      >
        <Text style={styles.title}>{title}</Text>
        <Animated.View style={{ transform: [{ rotate: c.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
          <View style={styles.chevron} />
        </Animated.View>
      </Pressable>
      {mounted && (
        <Animated.View
          style={[
            styles.clip,
            { opacity: c.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }) },
            !auto && { height: c.interpolate({ inputRange: [0, 1], outputRange: [0, height ?? 0], extrapolateLeft: "clamp" }) },
          ]}
        >
          <View style={[styles.body, !auto && styles.measured]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
            {children}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: "hidden" },
  header: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 16 },
  title: { color: "#191F28", flex: 1, fontSize: 16, fontWeight: "500" },
  chevron: {
    borderBottomWidth: 2,
    borderColor: "#B0B8C1",
    borderRightWidth: 2,
    height: 9,
    marginHorizontal: 6,
    transform: [{ translateY: -2 }, { rotate: "45deg" }],
    width: 9,
  },
  clip: { overflow: "hidden" },
  body: { paddingBottom: 18, paddingHorizontal: 16 },
  measured: { left: 0, position: "absolute", right: 0, top: 0 },
});
