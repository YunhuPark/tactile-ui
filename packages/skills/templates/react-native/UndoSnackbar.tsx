// Tactile · Undo Snackbar (지운 뒤 되돌리기)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 3·4 — "정말 지울까요?" 확인 창 대신 바로 지우고, 잠깐 되돌릴 기회를 준다.
// 아래에서 스프링으로 올라와 남은 시간을 줄로 보여 주고 사라진다. 아래로 쓸어내리면 바로 닫힌다.
// 스크린리더를 쓰는 동안에는 세 배 오래 떠 있다.
//
// const undo = useRef<UndoSnackbarHandle>(null);
// <UndoSnackbarHost ref={undo}><List /></UndoSnackbarHost>
// undo.current?.show("한 줄을 지웠어요", () => putBack(row));
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";

export type UndoSnackbarHandle = {
  /** 이미 떠 있으면 새 내용으로 바꾸고 시간을 처음부터 다시 잰다. */
  show: (message: string, onUndo: () => void) => void;
  hide: () => void;
};

export type UndoSnackbarHostProps = {
  children: ReactNode;
  undoLabel?: string;
  /** 떠 있는 시간(ms) */
  duration?: number;
  /** 되돌리기 글자와 남은 시간 줄의 색. 바탕이 어두우니 밝은 색을 쓴다. */
  color?: string;
  /** 화면 아래에서 띄우는 거리 */
  bottom?: number;
  spring?: { stiffness: number; damping: number; mass?: number };
};

const HEIGHT = 56;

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

export const UndoSnackbarHost = forwardRef<UndoSnackbarHandle, UndoSnackbarHostProps>(function UndoSnackbarHost(
  { children, undoLabel = "되돌리기", duration = 4000, color = "#90C2FF", bottom = 12, spring = { stiffness: 320, damping: 30, mass: 1 } },
  ref,
) {
  const reduce = useReduceMotion();
  const travel = HEIGHT + bottom + 16;
  const [shown, setShown] = useState<string | null>(null); // 내려가는 동안에도 글자를 그린다
  const y = useRef(new Animated.Value(travel)).current; // 0 = 떠 있음
  const spent = useRef(new Animated.Value(0)).current; // 남은 시간 줄을 그리는 데만 쓴다
  const action = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reader = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((v) => (reader.current = v));
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", (v) => (reader.current = v));
    return () => {
      sub.remove();
      clearTimeout(timer.current);
    };
  }, []);

  const springTo = (toValue: number, velocity = 0) => {
    const done = () => {
      if (!action.current) setShown(null);
    };
    if (reduce) {
      y.setValue(toValue);
      return done();
    }
    Animated.spring(y, { toValue, velocity, ...spring, useNativeDriver: false }).start(({ finished }) => finished && done());
  };

  const hide = (velocity = 0) => {
    if (!action.current) return;
    action.current = null;
    clearTimeout(timer.current);
    spent.stopAnimation();
    springTo(travel, velocity);
  };

  const show = (message: string, onUndo: () => void) => {
    action.current = onUndo;
    setShown(message);
    AccessibilityInfo.announceForAccessibility(`${message}. ${undoLabel} 버튼이 있어요`);
    springTo(0);
    const stay = duration * (reader.current ? 3 : 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => live.current.hide(), stay);
    spent.stopAnimation();
    spent.setValue(0);
    if (!reduce) Animated.timing(spent, { toValue: 1, duration: stay, easing: Easing.linear, useNativeDriver: false }).start();
  };

  const undo = () => {
    const run = action.current;
    if (!run) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    hide();
    run();
  };

  const live = useRef({ hide, springTo });
  live.current = { hide, springTo };
  useImperativeHandle(ref, () => ({ show, hide: () => hide() }));

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_e, g) => y.setValue(Math.max(-3, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (action.current && (g.vy > 0.3 || g.dy > HEIGHT / 2)) live.current.hide(g.vy * 1000);
        else live.current.springTo(action.current ? 0 : HEIGHT * 2);
      },
      onPanResponderTerminate: () => live.current.springTo(action.current ? 0 : HEIGHT * 2),
    }),
  ).current;

  return (
    <View style={styles.host}>
      {children}
      {shown !== null && (
        <Animated.View {...pan.panHandlers} style={[styles.bar, { bottom, transform: [{ translateY: y }] }]}>
          <Text numberOfLines={1} style={styles.message}>
            {shown}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={undoLabel} onPress={undo} style={styles.button}>
            <Text style={[styles.undo, { color }]}>{undoLabel}</Text>
          </Pressable>
          <Animated.View
            style={[styles.left, { backgroundColor: color, width: spent.interpolate({ inputRange: [0, 1], outputRange: ["100%", "0%"] }) }]}
          />
        </Animated.View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  host: { flex: 1, overflow: "hidden" },
  bar: {
    alignItems: "center",
    backgroundColor: "#191F28",
    borderRadius: 16,
    flexDirection: "row",
    height: HEIGHT,
    left: 12,
    overflow: "hidden",
    paddingLeft: 18,
    paddingRight: 6,
    position: "absolute",
    right: 12,
  },
  message: { color: "#fff", flex: 1, fontSize: 15, fontWeight: "500" },
  button: { alignItems: "center", height: 48, justifyContent: "center", minWidth: 72, paddingHorizontal: 12 },
  undo: { fontSize: 15, fontWeight: "700" },
  left: { bottom: 0, height: 3, left: 0, position: "absolute" },
});
