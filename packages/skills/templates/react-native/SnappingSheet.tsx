// Tactile · Multi-Detent Snapping Bottom Sheet
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 2 — 30/60/90% 스냅, 손 뗄 때의 속도로 다음 스냅을 정하고, 도착하면 selectionClick.
// onDismiss 를 주면 가장 낮은 스냅에서 아래로 던졌을 때 내려가며 닫힌다(모달 시트).
// 스크린리더는 손잡이를 조절 가능(adjustable)으로 읽고, 위·아래 쓸기로 한 칸씩 옮긴다.
//
// 부모(화면 전체)를 덮도록 둔다:
// <View style={{ flex: 1 }}>
//   <MapView />
//   <SnappingSheet detents={[0.3, 0.6, 0.9]} onDetentChange={setDetent}><OrderList /></SnappingSheet>
// </View>
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, PanResponder, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";

export type SnappingSheetHandle = { snapTo: (index: number) => void; dismiss: () => Promise<void> };

export type SnappingSheetProps = {
  children: ReactNode;
  /** 부모 높이 대비 비율, 오름차순. */
  detents?: number[];
  initialDetent?: number;
  /** true 면 아래에서 initialDetent 까지 스프링으로 올라온다. */
  animateIn?: boolean;
  /** px/ms. 이보다 빠르게 던지면 위치와 상관없이 그 방향의 다음 스냅으로. */
  flingVelocity?: number;
  onDetentChange?: (index: number) => void;
  /** 주면 모달처럼: 뒤 배경이 어두워지고, 배경 탭·아래로 던지기로 닫힌다. */
  onDismiss?: () => void;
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

export const SnappingSheet = forwardRef<SnappingSheetHandle, SnappingSheetProps>(function SnappingSheet(
  {
    children,
    detents = [0.3, 0.6, 0.9],
    initialDetent = 0,
    animateIn = false,
    flingVelocity = 0.7,
    onDetentChange,
    onDismiss,
    backgroundColor = "#fff",
    spring = { stiffness: 320, damping: 30, mass: 1 },
  },
  ref,
) {
  const reduce = useReduceMotion();
  const [H, setH] = useState(0);
  const y = useRef(new Animated.Value(10_000)).current; // 시트 윗변의 위치(px)
  const index = useRef(initialDetent);
  const [shown, setShown] = useState(initialDetent); // 스크린리더 값 표시용
  const yNow = useRef(10_000);
  useEffect(() => {
    const id = y.addListener(({ value }) => (yNow.current = value));
    return () => y.removeListener(id);
  }, [y]);
  const startY = useRef(0);
  const placed = useRef(false);

  const live = useRef({ H, detents, reduce, spring, flingVelocity, onDetentChange, onDismiss });
  live.current = { H, detents, reduce, spring, flingVelocity, onDetentChange, onDismiss };

  const topOf = (d: number) => live.current.H * (1 - d);
  const current = () => yNow.current;

  const animate = (to: number, velocity = 0) =>
    new Promise<void>((resolve) => {
      if (live.current.reduce) {
        y.setValue(to);
        return resolve();
      }
      Animated.spring(y, { toValue: to, velocity, ...live.current.spring, useNativeDriver: false }).start(() => resolve());
    });

  const snapTo = (i: number, velocity = 0) => {
    const l = live.current;
    const next = Math.max(0, Math.min(l.detents.length - 1, i));
    const changed = next !== index.current;
    index.current = next;
    if (changed) {
      setShown(next);
      Haptics.selectionAsync();
      l.onDetentChange?.(next);
    }
    animate(topOf(l.detents[next]), velocity);
  };

  const dismiss = async (velocity = 0) => {
    await animate(live.current.H, velocity);
    live.current.onDismiss?.();
  };

  useImperativeHandle(ref, () => ({ snapTo: (i) => snapTo(i), dismiss: () => dismiss() }));

  // 높이를 알게 되면 첫 자리에 놓는다.
  useEffect(() => {
    if (!H) return;
    const target = topOf(detents[index.current]);
    if (!placed.current && animateIn && !reduce) {
      y.setValue(H);
      animate(target);
    } else y.setValue(target);
    placed.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        y.stopAnimation();
        startY.current = current();
      },
      onPanResponderMove: (_e, g) => {
        const l = live.current;
        const min = topOf(l.detents[l.detents.length - 1]);
        let next = startY.current + g.dy;
        // 가장 높은 스냅보다 위로는 고무줄처럼 1/3 만 따라온다.
        if (next < min) next = min - (min - next) / 3;
        y.setValue(next);
      },
      onPanResponderRelease: (_e, g) => {
        const l = live.current;
        const vy = g.vy; // px/ms, 아래가 +
        const cur = 1 - current() / l.H;
        let target: number;
        if (vy < -l.flingVelocity) {
          target = l.detents.findIndex((d) => d > cur + 0.02);
          if (target < 0) target = l.detents.length - 1;
        } else if (vy > l.flingVelocity) {
          const below = l.detents.map((d, i) => [d, i] as const).filter(([d]) => d < cur - 0.02);
          if (!below.length && l.onDismiss) return void dismiss(vy * 1000);
          target = below.length ? below[below.length - 1][1] : 0;
        } else {
          if (l.onDismiss && cur < l.detents[0] * 0.55) return void dismiss(vy * 1000);
          target = l.detents.reduce((best, d, i) => (Math.abs(d - cur) < Math.abs(l.detents[best] - cur) ? i : best), 0);
        }
        snapTo(target, vy * 1000);
      },
      onPanResponderTerminate: () => snapTo(index.current),
    }),
  ).current;

  const modal = !!onDismiss;
  return (
    <View
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onLayout={(e: LayoutChangeEvent) => setH(e.nativeEvent.layout.height)}
    >
      {modal ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: "#000",
              opacity: H ? y.interpolate({ inputRange: [topOf(detents[0]), H], outputRange: [0.35, 0], extrapolate: "clamp" }) : 0,
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="시트 닫기" onPress={() => dismiss()} />
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor, height: H || undefined, opacity: H ? 1 : 0, transform: [{ translateY: y }] },
        ]}
      >
        <View
          {...pan.panHandlers}
          style={styles.handleArea}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="시트 높이"
          accessibilityValue={{ text: `${Math.round(detents[shown] * 100)}%` }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => snapTo(index.current + (e.nativeEvent.actionName === "increment" ? 1 : -1))}
        >
          <View style={styles.handle} />
        </View>
        <View style={styles.body}>{children}</View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  handleArea: { alignItems: "center", paddingTop: 10, paddingBottom: 12 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: "#D1D6DB" },
  body: { flex: 1 },
});
