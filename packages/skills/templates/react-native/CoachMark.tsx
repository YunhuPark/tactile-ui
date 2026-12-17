// Tactile · Coach Mark (처음 온 사람 안내 말풍선)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 화면을 어둡게 하고 한 곳만 비춘 뒤 말풍선으로 알려 준다. 비추는 자리는 다음 곳으로
// 스프링을 타고 옮겨 간다(selection, 끝나면 light). 언제든 건너뛸 수 있고, 뒤로 가기로도 닫힌다.
// 한 번 본 사람에게 또 뜨지 않도록, 봤는지를 앱에서 저장해 visible 을 정한다.
//
// const search = useRef<View>(null);   // 비출 View 에 ref={search} collapsable={false} 를 단다
// <CoachMarkHost
//   visible={showGuide}
//   onDone={() => setShowGuide(false)}
//   steps={[{ target: search, title: "찾을 게 있나요?", text: "이름으로 바로 찾을 수 있어요." }]}
// >
//   <HomePage />
// </CoachMarkHost>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AccessibilityInfo, Animated, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";

export type CoachStep = {
  /** 비출 View */
  target: RefObject<View | null>;
  title: string;
  text: string;
};

export type CoachMarkHostProps = {
  children: ReactNode;
  visible: boolean;
  steps: CoachStep[];
  /** 끝까지 봤거나 건너뛰었을 때. 여기서 visible 을 false 로 바꾼다. */
  onDone: () => void;
  /** '다음' 글자 색 */
  color?: string;
  nextLabel?: string;
  skipLabel?: string;
  doneLabel?: string;
  /** 비추는 자리가 대상보다 이만큼 넓다 */
  holePadding?: number;
  holeRadius?: number;
  spring?: { stiffness: number; damping: number; mass?: number };
};

type Rect = { x: number; y: number; w: number; h: number };
type Spot = { step: number; from: Rect; to: Rect; W: number; H: number };

const BUBBLE = 272;
/** 아주 두꺼운 테두리로 구멍 둘레를 어둡게 칠한다 */
const DIM = 1600;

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

export function CoachMarkHost({
  children,
  visible,
  steps,
  onDone,
  color = "#3182F6",
  nextLabel = "다음",
  skipLabel = "건너뛰기",
  doneLabel = "알겠어요",
  holePadding = 6,
  holeRadius = 18,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: CoachMarkHostProps) {
  const reduce = useReduceMotion();
  const host = useRef<View>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const move = useRef(new Animated.Value(0)).current; // 0 = 앞 자리, 1 = 지금 자리
  const fade = useRef(new Animated.Value(0)).current;

  /** i 번째 자리를 비춘다. 화면에 없는 자리는 건너뛴다. */
  const aim = (i: number, before: Rect | null) => {
    if (i >= steps.length) return onDone();
    const target = steps[i].target.current;
    if (!host.current || !target) return aim(i + 1, before);
    host.current.measureInWindow((hx, hy, W, H) => {
      target.measureInWindow((x, y, w, h) => {
        if (!w || !h) return live.current.aim(i + 1, before);
        const to = { x: x - hx - holePadding, y: y - hy - holePadding, w: w + holePadding * 2, h: h + holePadding * 2 };
        const from = before ?? { x: to.x - 24, y: to.y - 24, w: to.w + 48, h: to.h + 48 };
        setSpot({ step: i, from, to, W, H });
        AccessibilityInfo.announceForAccessibility(`${steps[i].title}. ${steps[i].text}`);
        if (reduce) return move.setValue(1);
        move.setValue(0);
        Animated.spring(move, { toValue: 1, ...spring, useNativeDriver: false }).start();
      });
    });
  };
  const live = useRef({ aim, onDone, reduce });
  live.current = { aim, onDone, reduce };

  useEffect(() => {
    const ms = live.current.reduce ? 0 : 200;
    if (!visible) {
      Animated.timing(fade, { toValue: 0, duration: ms, useNativeDriver: false }).start(({ finished }) => finished && setSpot(null));
      return;
    }
    // 첫 화면이 자리를 잡은 다음 프레임에 잰다.
    const id = requestAnimationFrame(() => {
      live.current.aim(0, null);
      Animated.timing(fade, { toValue: 1, duration: ms, useNativeDriver: false }).start();
    });
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      live.current.onDone();
      return true;
    });
    return () => {
      cancelAnimationFrame(id);
      back.remove();
    };
  }, [visible, fade]);

  const covered = visible && !!spot; // 안내가 실제로 떠 있을 때만 뒤쪽을 스크린리더에서 숨긴다
  const last = spot?.step === steps.length - 1;
  const next = () => {
    if (!spot) return;
    if (last) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onDone();
    } else {
      Haptics.selectionAsync();
      aim(spot.step + 1, spot.to);
    }
  };
  const skip = () => {
    Haptics.selectionAsync();
    onDone();
  };

  const overlay = () => {
    if (!spot) return null;
    const { from, to, W, H } = spot;
    const step = steps[spot.step];
    const at = (k: keyof Rect, add: number) => move.interpolate({ inputRange: [0, 1], outputRange: [from[k] + add, to[k] + add] });
    const below = to.y + to.h / 2 < H / 2;
    const width = Math.min(BUBBLE, W - 32);
    const mid = to.x + to.w / 2;
    const left = Math.max(16, Math.min(W - width - 16, mid - width / 2));
    const arrow = Math.max(20, Math.min(width - 20, mid - left));
    return (
      <Animated.View pointerEvents={visible ? "auto" : "none"} accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.clip, { opacity: fade }]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.hole, { borderRadius: DIM + holeRadius, height: at("h", DIM * 2), left: at("x", -DIM), top: at("y", -DIM), width: at("w", DIM * 2) }]}
        />
        <Pressable testID="tactile-coach-backdrop" accessible={false} onPress={next} style={StyleSheet.absoluteFill} />
        <Animated.View
          style={[
            styles.bubble,
            { left, width },
            below ? { top: to.y + to.h + 14 } : { bottom: H - to.y + 14 },
            {
              opacity: move.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" }),
              transform: [
                { translateY: move.interpolate({ inputRange: [0, 1], outputRange: [below ? -10 : 10, 0] }) },
                { scale: move.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
              ],
            },
          ]}
        >
          <View style={[styles.arrow, { left: arrow - 8 }, below ? { top: -6 } : { bottom: -6 }]} />
          <Text style={styles.title} accessibilityRole="header">
            {step.title}
          </Text>
          <Text style={styles.text}>{step.text}</Text>
          <View style={styles.foot}>
            <Text style={styles.count}>
              {spot.step + 1} / {steps.length}
            </Text>
            {!last && (
              <Pressable accessibilityRole="button" accessibilityLabel={skipLabel} onPress={skip} style={styles.button}>
                <Text style={styles.skip}>{skipLabel}</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={last ? doneLabel : nextLabel} onPress={next} style={styles.button}>
              <Text style={[styles.next, { color }]}>{last ? doneLabel : nextLabel}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    );
  };

  return (
    <View ref={host} collapsable={false} style={styles.host}>
      <View style={styles.host} accessibilityElementsHidden={covered} importantForAccessibility={covered ? "no-hide-descendants" : "auto"}>
        {children}
      </View>
      {overlay()}
    </View>
  );
}

const styles = StyleSheet.create({
  arrow: { backgroundColor: "#fff", borderRadius: 3, height: 16, position: "absolute", transform: [{ rotate: "45deg" }], width: 16 },
  bubble: { backgroundColor: "#fff", borderRadius: 20, paddingBottom: 6, paddingLeft: 16, paddingRight: 8, paddingTop: 16, position: "absolute" },
  button: { alignItems: "center", height: 48, justifyContent: "center", minWidth: 48, paddingHorizontal: 12 },
  clip: { overflow: "hidden" },
  count: { color: "#6B7684", flex: 1, fontSize: 13 },
  foot: { alignItems: "center", flexDirection: "row", marginTop: 6 },
  hole: { borderColor: "rgba(8,12,20,0.66)", borderWidth: DIM, position: "absolute" },
  host: { flex: 1 },
  next: { fontSize: 15, fontWeight: "700" },
  skip: { color: "#6B7684", fontSize: 14, fontWeight: "500" },
  text: { color: "#6B7684", fontSize: 14, lineHeight: 21, marginTop: 4, paddingRight: 8 },
  title: { color: "#191F28", fontSize: 16, fontWeight: "700" },
});
