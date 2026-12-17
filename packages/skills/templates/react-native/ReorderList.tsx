// Tactile · Reorder List (잡아서 순서 바꾸기)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손잡이를 잡으면 떠오르고(medium), 자리를 바꿀 때마다 selection, 놓으면 스프링으로 안착(light).
// 손잡이만 잡으므로 스크롤·밀기·길게 누르기와 부딪히지 않는다. 스크린리더는 '위로/아래로 옮기기' 동작으로 바꾼다.
//
// <ReorderList
//   data={rows}
//   keyOf={(r) => r.id}
//   onReorder={(from, to) => setRows((rs) => moveItem(rs, from, to))}
//   renderItem={(r, i, handle) => <View style={row}><Text>{r.title}</Text>{handle}</View>}
// />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, PanResponder, StyleSheet, View } from "react-native";

/** from 자리의 것을 빼서 to 자리에 넣은 새 배열. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export type ReorderListProps<T> = {
  data: T[];
  /** 줄마다 겹치지 않는 값. 순서가 바뀌어도 같은 줄은 같은 값이어야 한다. */
  keyOf: (item: T) => string;
  /** handle 을 줄 안 원하는 자리(보통 오른쪽 끝)에 놓는다. */
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  /** to 는 옮긴 뒤의 자리. moveItem(list, from, to) 로 그대로 쓰면 된다. */
  onReorder: (from: number, to: number) => void;
  /** 끌기를 시작하고 끝낼 때. 당겨서 새로고침처럼 같이 움직이는 것을 잠시 끌 때 쓴다. */
  onDragChange?: (dragging: boolean) => void;
  /** 스크린리더가 읽을 줄 이름. */
  labelOf?: (item: T) => string;
  spacing?: number;
  borderRadius?: number;
  handleColor?: string;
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

type Grab = { key: string; from: number; to: number; heights: number[] };

export function ReorderList<T>({
  data,
  keyOf,
  renderItem,
  onReorder,
  onDragChange,
  labelOf,
  spacing = 8,
  borderRadius = 20,
  handleColor = "#B0B8C1",
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: ReorderListProps<T>) {
  const reduce = useReduceMotion();
  const [lifted, setLifted] = useState<string | null>(null);
  const grab = useRef<Grab | null>(null);
  const settling = useRef(false);
  const drag = useRef(new Animated.Value(0)).current;
  const heights = useRef(new Map<string, number>()).current;
  const shifts = useRef(new Map<string, Animated.Value>()).current;

  const keys = data.map(keyOf);
  const live = useRef({ keys, reduce, spring, spacing, onReorder, onDragChange });
  live.current = { keys, reduce, spring, spacing, onReorder, onDragChange };

  const shiftOf = (key: string) => {
    let v = shifts.get(key);
    if (!v) shifts.set(key, (v = new Animated.Value(0)));
    return v;
  };
  const topOf = (g: Grab, i: number) => g.heights.slice(0, i).reduce((y, h) => y + h + live.current.spacing, 0);

  const finish = () => {
    const g = grab.current;
    if (!g) return;
    grab.current = null;
    settling.current = false;
    // 순서와 움직인 거리를 한 번에 바꿔야 줄이 깜빡이지 않는다: 떠 있는 줄이 없으면 아래에서 거리를 0 으로 그린다.
    setLifted(null);
    live.current.onDragChange?.(false);
    if (g.from !== g.to) live.current.onReorder(g.from, g.to);
  };

  // 끄는 동안 줄이 지워지거나 새로고침되면 끌기를 멈춘다.
  const count = keys.length;
  useEffect(() => {
    if (!grab.current || grab.current.heights.length === count) return;
    grab.current = null;
    settling.current = false;
    setLifted(null);
    live.current.onDragChange?.(false);
  }, [count]);

  const start = (key: string) => {
    if (grab.current) return; // 앞의 줄이 안착하는 중
    const from = live.current.keys.indexOf(key);
    grab.current = { key, from, to: from, heights: live.current.keys.map((k) => heights.get(k) ?? 0) };
    drag.setValue(0);
    for (const v of shifts.values()) {
      v.stopAnimation();
      v.setValue(0);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLifted(key);
    live.current.onDragChange?.(true);
  };

  const move = (key: string, dy: number) => {
    const g = grab.current;
    if (!g || g.key !== key || settling.current) return;
    const { heights: h, from } = g;
    const last = h.length - 1;
    const base = topOf(g, from);
    const y = Math.max(-base, Math.min(topOf(g, last) + h[last] - base - h[from], dy));
    drag.setValue(y);

    // 끌고 있는 줄의 앞쪽 가장자리가 이웃의 가운데를 넘으면 자리를 바꾼다.
    let to = from;
    for (let j = from + 1; j <= last; j++) if (base + y + h[from] > topOf(g, j) + h[j] / 2) to = j;
    for (let j = from - 1; j >= 0; j--) if (base + y < topOf(g, j) + h[j] / 2) to = j;
    if (to === g.to) return;
    g.to = to;
    Haptics.selectionAsync();
    const step = h[from] + live.current.spacing;
    live.current.keys.forEach((k, i) => {
      if (i === from) return;
      const toValue = i > from && i <= to ? -step : i < from && i >= to ? step : 0;
      if (live.current.reduce) shiftOf(k).setValue(toValue);
      else Animated.spring(shiftOf(k), { toValue, ...live.current.spring, useNativeDriver: false }).start();
    });
  };

  const end = (key: string, velocity: number) => {
    const g = grab.current;
    if (!g || g.key !== key || settling.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (live.current.reduce) return finish();
    const gap = live.current.spacing;
    let toValue = 0;
    for (let j = g.from + 1; j <= g.to; j++) toValue += g.heights[j] + gap;
    for (let j = g.to; j < g.from; j++) toValue -= g.heights[j] + gap;
    settling.current = true;
    Animated.spring(drag, {
      toValue,
      velocity: Math.max(-1500, Math.min(1500, velocity * 1000)),
      ...live.current.spring,
      useNativeDriver: false,
    }).start(finish);
  };

  const nudge = (key: string, by: number) => {
    const from = live.current.keys.indexOf(key);
    const to = from + by;
    if (grab.current || to < 0 || to >= live.current.keys.length) return;
    Haptics.selectionAsync();
    live.current.onReorder(from, to);
  };

  return (
    <View>
      {data.map((item, i) => {
        const key = keys[i];
        const up = lifted === key;
        return (
          <Animated.View
            key={key}
            onLayout={(e) => heights.set(key, e.nativeEvent.layout.height)}
            style={[
              { borderRadius, marginBottom: i < count - 1 ? spacing : 0 },
              lifted === null ? styles.still : { transform: [{ translateY: up ? drag : shiftOf(key) }, { scale: up ? 1.03 : 1 }] },
              up && styles.lifted,
            ]}
          >
            {renderItem(
              item,
              i,
              <Handle
                label={labelOf ? `${labelOf(item)} 순서 바꾸기` : "순서 바꾸기"}
                color={handleColor}
                first={i === 0}
                last={i === count - 1}
                onStart={() => start(key)}
                onMove={(dy) => move(key, dy)}
                onEnd={(v) => end(key, v)}
                onNudge={(by) => nudge(key, by)}
              />,
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

type HandleProps = {
  label: string;
  color: string;
  first: boolean;
  last: boolean;
  onStart: () => void;
  onMove: (dy: number) => void;
  onEnd: (velocity: number) => void;
  onNudge: (by: number) => void;
};

function Handle(props: HandleProps) {
  const live = useRef(props);
  live.current = props;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false, // 스크롤이 손가락을 빼앗지 못하게
      onPanResponderGrant: () => live.current.onStart(),
      onPanResponderMove: (_e, g) => live.current.onMove(g.dy),
      onPanResponderRelease: (_e, g) => live.current.onEnd(g.vy),
      onPanResponderTerminate: () => live.current.onEnd(0),
    }),
  ).current;
  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityLabel={props.label}
      accessibilityActions={[
        ...(props.first ? [] : [{ name: "up", label: "위로 옮기기" }]),
        ...(props.last ? [] : [{ name: "down", label: "아래로 옮기기" }]),
      ]}
      onAccessibilityAction={(e) => props.onNudge(e.nativeEvent.actionName === "up" ? -1 : 1)}
      style={styles.handle}
    >
      <View style={[styles.grip, { backgroundColor: props.color }]} />
      <View style={[styles.grip, { backgroundColor: props.color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  still: { transform: [{ translateY: 0 }, { scale: 1 }] },
  lifted: {
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    zIndex: 1,
  },
  handle: { alignItems: "center", gap: 4, height: 44, justifyContent: "center", width: 44 },
  grip: { borderRadius: 1, height: 2, width: 18 },
});
