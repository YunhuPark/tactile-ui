// Tactile · Swipeable Action Row (밀어서 삭제·보관)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 3·4 — 왼쪽으로 밀면 액션이 스프링으로 걸리고, 끝까지 밀면(전체 스와이프)
// 첫 번째 액션 실행: 임계점 mediumImpact, 실행 heavyImpact. 스크린리더는 사용자 지정 동작으로 실행.
//
// <SwipeActionRow actions={[{ label: "삭제", color: "#F04452", onPress: remove }]}>
//   <MessageRow />
// </SwipeActionRow>
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";

export type SwipeAction = { label: string; color: string; icon?: ReactNode; onPress: () => void };
export type SwipeActionRowHandle = { open: () => void; close: () => void };

export type SwipeActionRowProps = {
  children: ReactNode;
  /** 오른쪽 끝부터 이 순서로 놓인다. 전체 스와이프는 첫 번째 액션을 실행한다. */
  actions: SwipeAction[];
  actionWidth?: number;
  fullSwipe?: boolean;
  /** 행 너비 대비 이만큼 밀면 전체 스와이프가 걸린다. */
  fullSwipeThreshold?: number;
  backgroundColor?: string;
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

export const SwipeActionRow = forwardRef<SwipeActionRowHandle, SwipeActionRowProps>(function SwipeActionRow(
  {
    children,
    actions,
    actionWidth = 76,
    fullSwipe = true,
    fullSwipeThreshold = 0.6,
    backgroundColor = "#fff",
    spring = { stiffness: 320, damping: 30, mass: 1 },
  },
  ref,
) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(1);
  const [armed, setArmed] = useState(false);
  const dx = useRef(new Animated.Value(0)).current; // 행이 왼쪽으로 밀린 거리(px, 0 이하)
  const dxNow = useRef(0);
  const start = useRef(0);
  const armedRef = useRef(false);
  useEffect(() => {
    const id = dx.addListener(({ value }) => (dxNow.current = value));
    return () => dx.removeListener(id);
  }, [dx]);

  const openX = -actionWidth * actions.length;
  const live = useRef({ width, openX, actions, fullSwipe, fullSwipeThreshold, reduce, spring });
  live.current = { width, openX, actions, fullSwipe, fullSwipeThreshold, reduce, spring };

  const springTo = (to: number, velocity = 0) => {
    if (live.current.reduce) return dx.setValue(to);
    Animated.spring(dx, { toValue: to, velocity, ...live.current.spring, useNativeDriver: false }).start();
  };
  const setArm = (v: boolean) => {
    armedRef.current = v;
    setArmed(v);
  };
  const close = () => {
    setArm(false);
    springTo(0);
  };
  const run = (a: SwipeAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    a.onPress();
  };
  useImperativeHandle(ref, () => ({ open: () => springTo(live.current.openX), close }));

  const pan = useRef(
    PanResponder.create({
      // 가로로 확실히 밀 때만 가져온다(세로 스크롤 방해 금지).
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => {
        dx.stopAnimation();
        start.current = dxNow.current;
      },
      onPanResponderMove: (_e, g) => {
        const l = live.current;
        let next = start.current + g.dx;
        // 오른쪽으로는 고무줄처럼 조금만, 액션 끝을 넘어서도(전체 스와이프 없음) 저항.
        if (next > 0) next = next * 0.2;
        if (!l.fullSwipe && next < l.openX) next = l.openX + (next - l.openX) * 0.25;
        dx.setValue(Math.max(-l.width, Math.min(24, next)));
        if (!l.fullSwipe) return;
        const over = -next >= l.width * l.fullSwipeThreshold;
        if (over !== armedRef.current) {
          setArm(over);
          if (over) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      },
      onPanResponderRelease: (_e, g) => {
        const l = live.current;
        const v = g.vx; // px/ms
        if (l.fullSwipe && armedRef.current) {
          setArm(false);
          springTo(-l.width, v * 1000);
          run(l.actions[0]);
          return;
        }
        const shouldOpen = v < -0.4 || (v <= 0.4 && dxNow.current < l.openX / 2);
        springTo(shouldOpen ? l.openX : 0, v * 1000);
      },
      onPanResponderTerminate: () => springTo(0),
    }),
  ).current;

  // 드러난 폭만큼 액션 영역이 자란다.
  const revealed = dx.interpolate({ inputRange: [-10000, 0, 1], outputRange: [10000, 0, 0] });

  return (
    <View
      style={styles.clip}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
      onAccessibilityAction={(e) => {
        const a = actions.find((x) => x.label === e.nativeEvent.actionName);
        if (a) run(a);
      }}
    >
      <Animated.View style={[styles.actions, { width: revealed }]}>
        {actions.map((a, i) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            onPress={() => {
              run(a);
              close();
            }}
            style={[
              styles.action,
              { backgroundColor: a.color },
              // 전체 스와이프가 걸리면 첫 액션이 전부 차지한다.
              armed ? (i === 0 ? { flex: 1 } : { flex: 0, width: 0 }) : { flex: 1 },
            ]}
          >
            {a.icon}
            <Text numberOfLines={1} style={styles.label}>
              {a.label}
            </Text>
          </Pressable>
        ))}
      </Animated.View>
      <Animated.View {...pan.panHandlers} style={{ backgroundColor, transform: [{ translateX: dx }] }}>
        {children}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  actions: { position: "absolute", right: 0, top: 0, bottom: 0, flexDirection: "row" },
  action: { alignItems: "center", justifyContent: "center", overflow: "hidden", gap: 4 },
  label: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
