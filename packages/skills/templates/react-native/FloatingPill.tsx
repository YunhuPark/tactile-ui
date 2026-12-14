// Tactile · Dynamic Island / Floating Pill (상단 진행 상황 알약)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 배달·업로드·타이머 같은 진행 상황이 화면 위 알약에 머문다.
// 크기는 스프링으로 늘었다 줄고(작게 ↔ 펼침), 탭하면 펼쳐지며 lightImpact, 완료되면 heavyImpact.
// 크기(width·height) 스프링은 레이아웃 값이라 Reanimated 로 UI 스레드에서 돌린다.
// 스크린리더에는 상태 문장을 바뀔 때마다 읽어 준다.
//
// const pill = useRef<FloatingPillHandle>(null);
// <FloatingPillHost ref={pill} topInset={insets.top}><App /></FloatingPillHost>
// pill.current?.show({ icon: <Text>🛵</Text>, title: "배달 중", detail: "12분 후 도착", progress: 0.4 });
// pill.current?.update({ progress: 0.8, detail: "3분 후 도착" });  pill.current?.complete("도착했어요");  pill.current?.hide();
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

export type PillContent = { title: string; detail?: string; icon?: ReactNode; progress?: number };

export type FloatingPillHandle = {
  show: (content: PillContent) => void;
  update: (patch: Partial<PillContent>) => void;
  complete: (title: string, detail?: string) => void;
  hide: () => void;
};

export type FloatingPillHostProps = {
  children: ReactNode;
  topInset?: number;
  color?: string;
  accent?: string;
  /** 완료 후 자동으로 사라지기까지 */
  autoHideMs?: number;
  spring?: { stiffness: number; damping: number };
};

const COLLAPSED = { w: 168, h: 40 };
const EXPANDED_H = 88;

export const FloatingPillHost = forwardRef<FloatingPillHandle, FloatingPillHostProps>(function FloatingPillHost(
  { children, topInset = 12, color = "#191F28", accent = "#3182F6", autoHideMs = 2500, spring = { stiffness: 400, damping: 26 } },
  ref,
) {
  const reduce = useReducedMotion();
  const screen = useWindowDimensions();
  const [content, setContent] = useState<PillContent | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [done, setDone] = useState(false);
  const w = useSharedValue(COLLAPSED.w);
  const h = useSharedValue(COLLAPSED.h);
  const shown = useSharedValue(0);
  const progress = useSharedValue(0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = (v: number) => (reduce ? withTiming(v, { duration: 0 }) : withSpring(v, { ...spring, mass: 1 }));
  const resize = (open: boolean) => {
    w.value = go(open ? screen.width - 24 : COLLAPSED.w);
    h.value = go(open ? EXPANDED_H : COLLAPSED.h);
  };
  const announce = (c: PillContent) => AccessibilityInfo.announceForAccessibility([c.title, c.detail].filter(Boolean).join(", "));

  const hide = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    shown.value = withTiming(0, { duration: reduce ? 0 : 200 });
    hideTimer.current = setTimeout(() => {
      setContent(null);
      setExpanded(false);
      setDone(false);
      resize(false);
    }, reduce ? 0 : 220);
  };

  useImperativeHandle(ref, () => ({
    show: (c) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setContent(c);
      setDone(false);
      progress.value = withTiming(c.progress ?? 0, { duration: reduce ? 0 : 300 });
      shown.value = go(1);
      announce(c);
    },
    update: (patch) => {
      setContent((c) => {
        if (!c) return c;
        const next = { ...c, ...patch };
        if (patch.title || patch.detail) announce(next);
        return next;
      });
      if (patch.progress != null) progress.value = withTiming(patch.progress, { duration: reduce ? 0 : 300 });
    },
    complete: (title, detail) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setDone(true);
      progress.value = withTiming(1, { duration: reduce ? 0 : 200 });
      setContent((c) => ({ ...(c ?? { title }), title, detail }));
      setExpanded(true);
      resize(true);
      announce({ title, detail });
      if (hideTimer.current) clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(hide, autoHideMs);
    },
    hide,
  }));

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  const toggle = () => {
    const next = !expanded;
    if (next) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpanded(next);
    resize(next);
  };

  const pill = useAnimatedStyle(() => ({
    width: w.value,
    height: h.value,
    borderRadius: Math.min(h.value / 2, 28),
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * -24 }, { scale: reduce ? 1 : 0.7 + shown.value * 0.3 }],
  }));
  const bar = useAnimatedStyle(() => ({ width: `${Math.round(progress.value * 100)}%` }));

  return (
    <View style={styles.fill}>
      {children}
      {content ? (
        <View pointerEvents="box-none" style={[styles.anchor, { top: topInset }]}>
          <Animated.View style={[styles.pill, { backgroundColor: color }, pill]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={[content.title, content.detail].filter(Boolean).join(", ")}
              accessibilityState={{ expanded }}
              accessibilityHint={expanded ? "눌러서 접기" : "눌러서 자세히 보기"}
              accessibilityLiveRegion="polite"
              onPress={toggle}
              style={styles.press}
            >
              <View style={styles.row}>
                {done ? <Text style={[styles.icon, { color: accent }]}>✓</Text> : content.icon}
                <Text numberOfLines={1} style={styles.title}>
                  {content.title}
                </Text>
              </View>
              {expanded ? (
                <>
                  {content.detail ? (
                    <Text numberOfLines={1} style={styles.detail}>
                      {content.detail}
                    </Text>
                  ) : null}
                  {content.progress != null || done ? (
                    <View style={styles.track}>
                      <Animated.View style={[styles.bar, { backgroundColor: accent }, bar]} />
                    </View>
                  ) : null}
                </>
              ) : null}
            </Pressable>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  anchor: { alignItems: "center", left: 0, position: "absolute", right: 0 },
  bar: { borderRadius: 2, height: 4 },
  detail: { color: "#B0B8C1", fontSize: 13, marginTop: 4 },
  fill: { flex: 1 },
  icon: { fontSize: 16, fontWeight: "700" },
  pill: { overflow: "hidden" },
  press: { flex: 1, justifyContent: "center", paddingHorizontal: 18 },
  row: { alignItems: "center", flexDirection: "row", gap: 8 },
  title: { color: "#fff", flexShrink: 1, fontSize: 15, fontWeight: "600" },
  track: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 2, height: 4, marginTop: 10, overflow: "hidden" },
});
