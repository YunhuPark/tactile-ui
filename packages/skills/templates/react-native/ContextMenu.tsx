// Tactile · Long-Press Context Menu (길게 눌러 떠오르는 메뉴)
// React Native 0.76+ (Expo SDK 52+) · expo-haptics 외 의존성 0
// MOBILE_ANTI_SLOP 규칙 1·3 — 누르는 동안 살짝 눌려 들어가다가(진행 신호), 길게 누름이 확정되면 mediumImpact 와 함께
// 배경이 어두워지고 요소가 떠오르며 메뉴가 스프링으로 펼쳐진다. 항목을 고르면 selectionClick.
// 스크린리더는 같은 항목을 사용자 지정 동작으로 바로 쓸 수 있다.
// 배경 블러는 expo-blur 가 필요해 기본은 반투명 어둡게. 프로젝트에 expo-blur 가 있으면 backdrop 을 BlurView 로 바꿔 끼운다.
//
// <TactileContextMenu
//   actions={[
//     { label: "답장", onPress: reply },
//     { label: "삭제", onPress: remove, destructive: true },
//   ]}
// >
//   <MessageBubble msg={msg} />
// </TactileContextMenu>
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type AccessibilityActionEvent,
} from "react-native";

export type TactileMenuAction = { label: string; onPress: () => void; icon?: ReactNode; destructive?: boolean };

export type TactileContextMenuHandle = { open: () => void };

export type TactileContextMenuProps = {
  children: ReactNode;
  actions: TactileMenuAction[];
  /** 길게 누름으로 인정하는 시간 */
  delayMs?: number;
  borderRadius?: number;
  menuWidth?: number;
  backdropColor?: string;
  onOpen?: () => void;
  /**
   * "manual" 이면 길게 누름을 직접 받지 않고 ref.open() 으로만 연다.
   * 안에 이미 누르는 카드·버튼이 있으면 안쪽이 터치를 가져가므로, 안쪽 onLongPress 에서 open() 을 부른다.
   */
  trigger?: "longPress" | "manual";
};

type Rect = { x: number; y: number; width: number; height: number };

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

const ITEM_H = 48;

export const TactileContextMenu = forwardRef<TactileContextMenuHandle, TactileContextMenuProps>(function TactileContextMenu(
  { children, actions, delayMs = 450, borderRadius = 16, menuWidth = 220, backdropColor = "rgba(0,0,0,0.35)", onOpen, trigger = "longPress" },
  ref,
) {
  const reduce = useReduceMotion();
  const screen = useWindowDimensions();
  const box = useRef<View>(null);
  const press = useRef(new Animated.Value(1)).current;
  const open = useRef(new Animated.Value(0)).current;
  const [rect, setRect] = useState<Rect | null>(null);

  const pressIn = () => {
    // 누르는 시간 동안 0.95 까지 천천히 — '길게 누르는 중' 이라는 진행 신호
    Animated.timing(press, { toValue: 0.95, duration: reduce ? 0 : delayMs, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  };
  const pressOut = () => {
    if (rect) return;
    Animated.spring(press, { toValue: 1, stiffness: 320, damping: 30, mass: 1, useNativeDriver: true }).start();
  };

  const show = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const go = (r: Rect) => {
      press.setValue(1);
      setRect(r);
      onOpen?.();
      open.setValue(0);
      if (reduce) Animated.timing(open, { toValue: 1, duration: 120, useNativeDriver: true }).start();
      else Animated.spring(open, { toValue: 1, stiffness: 400, damping: 26, mass: 1, useNativeDriver: true }).start();
    };
    if (box.current?.measureInWindow) box.current.measureInWindow((x, y, width, height) => go({ x, y, width, height }));
    else go({ x: 16, y: screen.height / 3, width: screen.width - 32, height: 64 });
  };

  useImperativeHandle(ref, () => ({ open: show }));

  const close = (then?: () => void) => {
    Animated.timing(open, { toValue: 0, duration: reduce ? 0 : 200, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      setRect(null);
      then?.();
    });
  };
  const pick = (a: TactileMenuAction) => {
    Haptics.selectionAsync();
    close(a.onPress);
  };

  const onAccessibilityAction = (e: AccessibilityActionEvent) => {
    const a = actions.find((x) => x.label === e.nativeEvent.actionName);
    a?.onPress();
  };

  // 메뉴는 아래 공간이 넉넉하면 아래, 아니면 위에 띄운다
  const menuH = actions.length * ITEM_H;
  const below = rect ? rect.y + rect.height + 12 + menuH < screen.height - 32 : true;
  const menuTop = rect ? (below ? rect.y + rect.height + 12 : Math.max(32, rect.y - 12 - menuH)) : 0;
  const menuLeft = rect ? Math.min(Math.max(16, rect.x), screen.width - menuWidth - 16) : 0;

  return (
    <>
      {trigger === "manual" ? (
        <View ref={box} collapsable={false} style={{ opacity: rect ? 0 : 1 }}>
          {children}
        </View>
      ) : (
        <Pressable
          ref={box}
          collapsable={false}
          delayLongPress={delayMs}
          onPressIn={pressIn}
          onPressOut={pressOut}
          onLongPress={show}
          accessibilityActions={actions.map((a) => ({ name: a.label, label: a.label }))}
          onAccessibilityAction={onAccessibilityAction}
          accessibilityHint="길게 눌러 메뉴 열기"
        >
          <Animated.View style={{ transform: [{ scale: press }], opacity: rect ? 0 : 1 }}>{children}</Animated.View>
        </Pressable>
      )}
      <Modal visible={!!rect} transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
        <Pressable accessibilityRole="button" accessibilityLabel="메뉴 닫기" style={StyleSheet.absoluteFill} onPress={() => close()}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: backdropColor, opacity: open }]} />
        </Pressable>
        {rect ? (
          <>
            <Animated.View
              pointerEvents="none"
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={{
                position: "absolute",
                left: rect.x,
                top: rect.y,
                width: rect.width,
                borderRadius,
                transform: [{ scale: reduce ? 1 : open.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.04] }) }],
                shadowColor: "#000",
                shadowOpacity: 0.2,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
              }}
            >
              {children}
            </Animated.View>
            <Animated.View
              accessibilityRole="menu"
              style={[
                styles.menu,
                {
                  left: menuLeft,
                  top: menuTop,
                  width: menuWidth,
                  opacity: open,
                  transform: [
                    { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [below ? -menuH / 4 : menuH / 4, 0] }) },
                    { scale: reduce ? 1 : open.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) },
                  ],
                },
              ]}
            >
              {actions.map((a, i) => (
                <Pressable
                  key={a.label}
                  accessibilityRole="menuitem"
                  accessibilityLabel={a.label}
                  onPress={() => pick(a)}
                  style={({ pressed }) => [styles.item, i > 0 && styles.divider, pressed && styles.itemPressed]}
                >
                  <Text style={[styles.label, a.destructive && styles.destructive]}>{a.label}</Text>
                  {a.icon}
                </Pressable>
              ))}
            </Animated.View>
          </>
        ) : null}
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  destructive: { color: "#F04452" },
  divider: { borderTopColor: "#E5E8EB", borderTopWidth: StyleSheet.hairlineWidth },
  item: { alignItems: "center", flexDirection: "row", height: ITEM_H, justifyContent: "space-between", paddingHorizontal: 16 },
  itemPressed: { backgroundColor: "#F2F4F6" },
  label: { color: "#191F28", fontSize: 16 },
  menu: {
    backgroundColor: "#fff",
    borderRadius: 14,
    elevation: 12,
    overflow: "hidden",
    position: "absolute",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
  },
});
