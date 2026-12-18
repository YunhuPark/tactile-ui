// Tactile · Scan Frame (카메라 찾기 틀)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 카메라 위에 얹는 찾기 틀. 찾는 동안 네 모서리가 숨 쉬듯 오므렸다 펴지고 빛줄이 오르내린다.
// 찾으면 모서리가 스프링으로 조여지며 색이 바뀌고 Medium 진동. 스크린리더에는 상태 문장을 읽어 준다.
// 동작 줄이기면 빛줄·숨쉬기 없이 모서리만 바뀐다. 카메라 화면은 children 으로 넘긴다.
//
// <ScanFrame found={found} hint="잎을 틀 안에 맞춰 주세요" foundLabel="몬스테라 같아요"><CameraView … /></ScanFrame>
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type ScanFrameProps = {
  found: boolean;
  hint?: string;
  foundLabel?: string;
  height?: number;
  color?: string;
  children?: ReactNode;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };
const LOOSE = 34;
const TIGHT = 22;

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

export function ScanFrame({ found, hint = "틀 안에 맞춰 주세요", foundLabel = "찾았어요", height = 260, color = "#3182F6", children, spring = SPRING }: ScanFrameProps) {
  const reduce = useReduceMotion();
  const inset = useRef(new Animated.Value(found ? TIGHT : LOOSE)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const was = useRef(found);

  useEffect(() => {
    if (found && !was.current) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    was.current = found;
    const to = found ? TIGHT : LOOSE;
    if (reduce) {
      inset.setValue(to);
      return;
    }
    const a = Animated.spring(inset, { toValue: to, ...spring, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [found, reduce, spring, inset]);

  useEffect(() => {
    if (found || reduce) {
      sweep.setValue(0);
      return;
    }
    const a = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: false }));
    a.start();
    return () => a.stop();
  }, [found, reduce, sweep]);

  // 한 바퀴에 빛줄은 위→아래→위, 모서리는 두 번 숨 쉰다
  const breathe = sweep.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 4, 0, 4, 0] });
  const at = Animated.add(inset, breathe);
  const edge = found ? color : "rgba(255,255,255,0.9)";
  const corner = (pos: "tl" | "tr" | "bl" | "br") => {
    const top = pos[0] === "t";
    const left = pos[1] === "l";
    return (
      <Animated.View
        key={pos}
        style={[
          s.corner,
          {
            borderColor: edge,
            [top ? "top" : "bottom"]: at,
            [left ? "left" : "right"]: at,
            [top ? "borderTopWidth" : "borderBottomWidth"]: 4,
            [left ? "borderLeftWidth" : "borderRightWidth"]: 4,
            [`border${top ? "Top" : "Bottom"}${left ? "Left" : "Right"}Radius`]: 14,
          },
        ]}
      />
    );
  };
  return (
    <View style={[s.box, { height }]}>
      {children}
      {corner("tl")}
      {corner("tr")}
      {corner("bl")}
      {corner("br")}
      {!found && !reduce ? (
        <Animated.View
          pointerEvents="none"
          style={[s.line, { backgroundColor: color, shadowColor: color, top: sweep.interpolate({ inputRange: [0, 0.5, 1], outputRange: [height * 0.18, height * 0.82, height * 0.18] }) }]}
        />
      ) : null}
      <View style={s.status}>
        <Text accessibilityLiveRegion="polite" style={[s.pill, { backgroundColor: found ? color : "rgba(0,0,0,0.45)" }]}>
          {found ? foundLabel : hint}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: "#0F1620", borderRadius: 24, overflow: "hidden" },
  corner: { height: 36, position: "absolute", width: 36 },
  line: { borderRadius: 1, elevation: 4, height: 2, left: 40, position: "absolute", right: 40, shadowOffset: { height: 0, width: 0 }, shadowOpacity: 0.9, shadowRadius: 8 },
  status: { alignItems: "center", bottom: 12, left: 0, position: "absolute", right: 0 },
  pill: { borderRadius: 999, color: "#fff", fontSize: 13, fontWeight: "600", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 },
});
