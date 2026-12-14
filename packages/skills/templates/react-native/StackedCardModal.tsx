// Tactile · Stacked Card Sheet Modal (뒤 화면이 물러나는 카드형 모달)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated + react-native-gesture-handler + expo-haptics
// MOBILE_ANTI_SLOP 규칙 2·3·4 — 모달이 스프링으로 올라오는 동안 뒤 화면은 살짝 작아지며 모서리가 둥글어진다.
// 손잡이를 아래로 끌면 손가락을 따라 내려가고(뒤 화면도 함께 돌아옴), 놓을 때 속도·거리로 닫을지 정한다.
// 열 때 lightImpact, 닫힘 임계점에서 mediumImpact. 스크린리더는 손잡이의 '닫기' 버튼으로 닫는다.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// 뒤 화면 효과를 쓰려면 물러날 페이지를 감싼다:
// <StackedCardScope><HomePage /></StackedCardScope>
// const modal = useStackedCardModal();
// modal.open((close) => <EditProfile onDone={close} />);
import * as Haptics from "expo-haptics";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

type Render = ReactNode | ((close: () => void) => ReactNode);
type Ctx = { open: (content: Render) => void; close: () => void };
const ModalCtx = createContext<Ctx | null>(null);

export function useStackedCardModal(): Ctx {
  const ctx = useContext(ModalCtx);
  if (!ctx) throw new Error("useStackedCardModal 은 <StackedCardScope> 안에서 써야 합니다");
  return ctx;
}

export type StackedCardScopeProps = {
  children: ReactNode;
  /** 화면 위쪽에 남길 틈(상태 표시줄 포함) */
  topGap?: number;
  /** 닫힘 임계: 열린 정도가 이 값보다 작아지면(=시트 높이의 30% 이상 내리면) 닫는다 */
  dismissAt?: number;
  sheetColor?: string;
  spring?: { stiffness: number; damping: number };
  onClose?: () => void;
};

export function StackedCardScope({
  children,
  topGap = 56,
  dismissAt = 0.7,
  sheetColor = "#fff",
  spring = { stiffness: 320, damping: 30 },
  onClose,
}: StackedCardScopeProps) {
  const reduce = useReducedMotion();
  const screen = useWindowDimensions();
  const sheetH = screen.height - topGap;
  const [content, setContent] = useState<Render | null>(null);
  const p = useSharedValue(0); // 0 = 닫힘, 1 = 열림
  const armed = useSharedValue(0);
  const closing = useRef(false);

  const finish = useCallback(() => {
    closing.current = false;
    setContent(null);
    onClose?.();
  }, [onClose]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    p.value = withTiming(0, { duration: reduce ? 120 : 260 }, (done) => {
      "worklet";
      if (done) runOnJS(finish)();
    });
  }, [finish, p, reduce]);

  const open = useCallback(
    (c: Render) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      closing.current = false;
      armed.value = 0;
      setContent(() => c);
      p.value = 0;
      p.value = reduce ? withTiming(1, { duration: 150 }) : withSpring(1, { ...spring, mass: 1 });
    },
    [armed, p, reduce, spring],
  );

  const ctx = useMemo(() => ({ open, close }), [open, close]);

  const warn = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  const pan = Gesture.Pan()
    .withTestId("tactile-sheet-dismiss")
    .activeOffsetY(8)
    .failOffsetX([-20, 20])
    .onUpdate((e) => {
      const next = 1 - Math.max(e.translationY, 0) / sheetH;
      p.value = next;
      const a = next < dismissAt ? 1 : 0;
      if (a !== armed.value) {
        armed.value = a;
        if (a) runOnJS(warn)();
      }
    })
    .onEnd((e) => {
      if (armed.value || e.velocityY > 1000) runOnJS(close)();
      else {
        armed.value = 0;
        p.value = withSpring(1, { ...spring, mass: 1, velocity: -e.velocityY / sheetH });
      }
    });

  const page = useAnimatedStyle(() =>
    reduce
      ? { transform: [{ scale: 1 }], borderRadius: 0 }
      : { transform: [{ scale: 1 - p.value * 0.08 }], borderRadius: p.value * 12 },
  );
  const dim = useAnimatedStyle(() => ({ opacity: p.value * 0.4 }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * sheetH }] }));

  return (
    <ModalCtx.Provider value={ctx}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.page, page]}>{children}</Animated.View>
      </View>
      <Modal visible={content != null} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
        <GestureHandlerRootView style={styles.fill}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
          <Pressable style={{ height: topGap }} onPress={close} accessible={false} />
          <Animated.View style={[styles.sheet, { height: sheetH, backgroundColor: sheetColor }, sheet]} accessibilityViewIsModal>
            <GestureDetector gesture={pan}>
              <View style={styles.handleArea}>
                <Pressable accessibilityRole="button" accessibilityLabel="닫기" accessibilityHint="아래로 끌어도 닫혀요" onPress={close} hitSlop={12} style={styles.handleHit}>
                  <View style={styles.handle} />
                </Pressable>
              </View>
            </GestureDetector>
            <View style={styles.fill}>{typeof content === "function" ? content(close) : content}</View>
          </Animated.View>
        </GestureHandlerRootView>
      </Modal>
    </ModalCtx.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "#000", flex: 1 },
  dim: { backgroundColor: "#000" },
  fill: { flex: 1 },
  handle: { backgroundColor: "#D1D6DB", borderRadius: 3, height: 5, width: 40 },
  handleArea: { alignItems: "center", paddingVertical: 10 },
  handleHit: { alignItems: "center", justifyContent: "center", minHeight: 24, minWidth: 64 },
  page: { flex: 1, overflow: "hidden" },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: "hidden" },
});
