// Tactile · Mini Player (작은 재생 막대)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 화면 아래에 붙는 작은 재생 막대. 누르면 같은 자리에서 큰 재생 화면으로 스프링 확장하고,
// 다시 누르면 접힌다. 재생·멈춤은 Light, 펼침·접힘은 Selection 진동. 재생 중에는 아래 막대가 차오른다.
// 동작 줄이기면 펼침이 순간 전환된다.
//
// <MiniPlayer title="새벽 산책" subtitle="잔잔한 밴드" />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type MiniPlayerProps = {
  title: string;
  subtitle: string;
  /** 한 곡(편) 길이(초) */
  seconds?: number;
  color?: string;
  expandedHeight?: number;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };
const COLLAPSED = 64;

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

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function MiniPlayer({ title, subtitle, seconds = 180, color = "#3182F6", expandedHeight = 400, spring = SPRING }: MiniPlayerProps) {
  const reduce = useReduceMotion();
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const h = useRef(new Animated.Value(COLLAPSED)).current;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setAt((x) => (x + 1) % seconds), 1000);
    return () => clearInterval(id);
  }, [playing, seconds]);

  useEffect(() => {
    const to = open ? expandedHeight : COLLAPSED;
    if (reduce) {
      h.setValue(to);
      return;
    }
    const a = Animated.spring(h, { toValue: to, ...spring, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [open, reduce, expandedHeight, spring, h]);

  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPlaying((p) => !p);
  };
  const expand = () => {
    Haptics.selectionAsync();
    setOpen((o) => !o);
  };
  const expandProps = {
    accessibilityRole: "button" as const,
    accessibilityLabel: `${title}, ${playing ? "재생 중" : "멈춤"}. 눌러서 ${open ? "접기" : "펼치기"}`,
    accessibilityState: { expanded: open },
    onPress: expand,
  };
  const progress = `${(at / seconds) * 100}%` as const;
  const play = (size: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={playing ? "멈춤" : "재생"}
      onPress={toggle}
      style={({ pressed }) => [s.play, { backgroundColor: color, borderRadius: size / 2, height: size, width: size, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
    >
      <Text style={[s.playIcon, { fontSize: size * 0.36 }]}>{playing ? "❚❚" : "▶︎"}</Text>
    </Pressable>
  );

  return (
    <Animated.View style={[s.box, { height: h, borderRadius: open ? 28 : 18 }]}>
      {/* 펼치기 버튼과 재생 버튼은 겹치지 않게 나란히 둔다(겹치면 스크린리더가 안쪽 버튼에 닿지 못한다) */}
      {open ? (
        <View style={s.full}>
          <Pressable {...expandProps} style={s.fullInfo}>
            <View style={[s.art, { backgroundColor: color, borderRadius: 20, height: 170, width: 170 }]} />
            <Text style={s.bigTitle}>{title}</Text>
            <Text style={s.sub}>{subtitle}</Text>
          </Pressable>
          <View style={s.track}>
            <View style={[s.trackFill, { backgroundColor: color, width: progress }]} />
          </View>
          <View style={s.times}>
            <Text style={s.time}>{clock(at)}</Text>
            <Text style={s.time}>{clock(seconds)}</Text>
          </View>
          {play(64)}
        </View>
      ) : (
        <View style={s.row}>
          <Pressable {...expandProps} style={s.rowInfo}>
            <View style={[s.art, { backgroundColor: color, borderRadius: 12, height: 44, width: 44 }]} />
            <View style={s.grow}>
              <Text style={s.title} numberOfLines={1}>
                {title}
              </Text>
              <Text style={s.sub} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          </Pressable>
          {play(40)}
          <View style={s.bar}>
            <View style={[s.trackFill, { backgroundColor: color, width: progress }]} />
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: "#fff", elevation: 6, overflow: "hidden", shadowColor: "#0F172A", shadowOffset: { height: 8, width: 0 }, shadowOpacity: 0.18, shadowRadius: 24 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, height: COLLAPSED, paddingLeft: 10, paddingRight: 12 },
  full: { alignItems: "center", gap: 4, paddingHorizontal: 24, paddingTop: 20 },
  fullInfo: { alignItems: "center", alignSelf: "stretch", gap: 4 },
  rowInfo: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12 },
  art: { opacity: 0.9 },
  grow: { flex: 1 },
  title: { color: "#191F28", fontSize: 15, fontWeight: "600" },
  bigTitle: { color: "#191F28", fontSize: 19, fontWeight: "700", marginTop: 12 },
  sub: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
  track: { alignSelf: "stretch", backgroundColor: "rgba(0,0,0,0.1)", borderRadius: 3, height: 6, marginTop: 12, overflow: "hidden" },
  trackFill: { height: "100%" },
  times: { alignSelf: "stretch", flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  time: { color: "rgba(0,0,0,0.45)", fontSize: 12, fontVariant: ["tabular-nums"] },
  play: { alignItems: "center", justifyContent: "center" },
  playIcon: { color: "#fff" },
  bar: { backgroundColor: "rgba(0,0,0,0.05)", bottom: 0, height: 3, left: 0, position: "absolute", right: 0 },
});
