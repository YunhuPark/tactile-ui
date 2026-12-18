// Tactile · Drag Map Pin (지도 끌어 위치 고르기)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated·PanResponder + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 핀은 가운데 고정하고 지도를 끈다. 끄는 동안 핀이 들려 그림자가 커지고(Light),
// 놓으면 가장 가까운 장소가 핀 아래로 스프링 이동한 뒤 핀이 내려앉는다(Medium).
// 스크린리더는 위·아래로 쓸어 장소를 하나씩 옮긴다(adjustable). 지도 그림은 자리만 그려 두었으니 실제 앱에서는 map 으로 넘긴다.
//
// <DragPin spots={[{ x: 140, y: 100, label: "역 1번 출구 앞" }, ...]} value={at} onChange={setAt} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };
export type PinSpot = { x: number; y: number; label: string };

export type DragPinProps = {
  spots: PinSpot[];
  value: number;
  onChange: (i: number) => void;
  height?: number;
  /** 지도 한 변 길이. spots 의 x·y 는 이 지도 위 좌표 */
  mapSize?: number;
  color?: string;
  /** 지도 그림. 없으면 길과 블록을 그린 자리 그림 */
  map?: ReactNode;
  liftedLabel?: string;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => alive && setReduce(v),
    );
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduce,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function DragPin({
  spots,
  value,
  onChange,
  height = 220,
  mapSize = 520,
  color = "#3182F6",
  map,
  liftedLabel = "놓으면 가까운 곳으로 맞춰요",
  spring = SPRING,
}: DragPinProps) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [lifted, setLifted] = useState(false);
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const lift = useRef(new Animated.Value(0)).current;
  // PanResponder 는 한 번 만들어지므로 바뀌는 값은 ref 로 읽는다
  const live = useRef({ width, value, reduce, spots, onChange });
  live.current = { width, value, reduce, spots, onChange };

  const centerOn = (i: number, w = live.current.width) => ({
    x: w / 2 - live.current.spots[i].x,
    y: height / 2 - live.current.spots[i].y,
  });
  const go = (i: number) => {
    const c = centerOn(i);
    if (live.current.reduce) pos.setValue(c);
    else
      Animated.spring(pos, {
        toValue: c,
        ...spring,
        useNativeDriver: false,
      }).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (i !== live.current.value) live.current.onChange(i);
  };
  const setLift = (up: boolean) => {
    setLifted(up);
    if (live.current.reduce) lift.setValue(up ? 1 : 0);
    else
      Animated.spring(lift, {
        toValue: up ? 1 : 0,
        ...spring,
        useNativeDriver: true,
      }).start();
  };

  const base = useRef({ x: 0, y: 0 });
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) + Math.abs(g.dy) > 4,
      // 지도를 끄는 동안 바깥 스크롤이 가로채지 않게
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        // 움직이던 중이면 그 자리에서 잡는다
        pos.stopAnimation((v) => (base.current = v));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setLift(true);
      },
      onPanResponderMove: (_, g) =>
        pos.setValue({ x: base.current.x + g.dx, y: base.current.y + g.dy }),
      onPanResponderRelease: (_, g) => {
        setLift(false);
        const { width: w, spots: list } = live.current;
        // 지금 핀 아래에 있는 지도 좌표
        const px = w / 2 - (base.current.x + g.dx);
        const py = height / 2 - (base.current.y + g.dy);
        let best = 0;
        list.forEach((p, i) => {
          if (
            Math.hypot(p.x - px, p.y - py) <
            Math.hypot(list[best].x - px, list[best].y - py)
          )
            best = i;
        });
        go(best);
      },
      onPanResponderTerminate: () => {
        setLift(false);
        go(live.current.value);
      },
    }),
  ).current;

  useEffect(() => {
    if (width) pos.setValue(centerOn(value, width));
    // 처음 너비를 알았을 때만 맞춘다. 이후는 go 가 움직인다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const n = spots.length;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="장소 고르기"
      accessibilityValue={{ text: spots[value].label }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        go(
          e.nativeEvent.actionName === "increment"
            ? (value + 1) % n
            : (value - 1 + n) % n,
        )
      }
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[s.box, { height }]}
    >
      {/* 끌기는 안쪽 판이 받는다. 바깥은 스크린리더용 조절 칸 */}
      <View style={StyleSheet.absoluteFill} {...pan.panHandlers}>
        <Animated.View
          style={{
            height: mapSize,
            left: 0,
            position: "absolute",
            top: 0,
            transform: pos.getTranslateTransform(),
            width: mapSize,
          }}
        >
          {map ?? (
            <View style={StyleSheet.absoluteFill}>
              {[0.18, 0.42, 0.7].map((k) => (
                <View
                  key={`h${k}`}
                  style={[
                    s.road,
                    { height: 14, top: mapSize * k, width: mapSize },
                  ]}
                />
              ))}
              {[0.25, 0.55, 0.82].map((k) => (
                <View
                  key={`v${k}`}
                  style={[
                    s.road,
                    { height: mapSize, left: mapSize * k, width: 14 },
                  ]}
                />
              ))}
              <View
                style={[
                  s.park,
                  {
                    height: mapSize * 0.18,
                    left: mapSize * 0.6,
                    top: mapSize * 0.48,
                    width: mapSize * 0.18,
                  },
                ]}
              />
            </View>
          )}
          {spots.map((p, i) => (
            <View
              key={p.label}
              style={[
                s.spot,
                {
                  backgroundColor: i === value ? color : "#8B95A1",
                  left: p.x - 6,
                  top: p.y - 6,
                },
              ]}
            />
          ))}
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[
            s.shadow,
            {
              left: width / 2 - 10,
              top: height / 2 - 3,
              opacity: lift.interpolate({
                inputRange: [0, 1],
                outputRange: [0.25, 0.12],
              }),
              transform: [
                {
                  scaleX: lift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.8],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            s.pin,
            {
              left: width / 2 - 16,
              top: height / 2 - 44,
              transform: [
                {
                  translateY: lift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -14],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[s.pinHead, { backgroundColor: color }]}>
            <View style={s.pinDot} />
          </View>
          <View style={[s.pinStem, { backgroundColor: color }]} />
        </Animated.View>
      </View>
      <View pointerEvents="none" style={s.label}>
        <Text style={s.labelText}>
          {lifted ? liftedLabel : spots[value].label}
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: "#E9EEF3", borderRadius: 24, overflow: "hidden" },
  road: { backgroundColor: "#fff", position: "absolute" },
  park: { backgroundColor: "#CFE8D4", borderRadius: 12, position: "absolute" },
  spot: {
    borderColor: "#fff",
    borderRadius: 6,
    borderWidth: 2,
    height: 12,
    position: "absolute",
    width: 12,
  },
  shadow: {
    backgroundColor: "#000",
    borderRadius: 4,
    height: 5,
    position: "absolute",
    width: 20,
  },
  pin: { alignItems: "center", height: 44, position: "absolute", width: 32 },
  pinHead: {
    alignItems: "center",
    borderColor: "#fff",
    borderRadius: 16,
    borderWidth: 3,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  pinDot: { backgroundColor: "#fff", borderRadius: 4, height: 8, width: 8 },
  pinStem: { height: 12, width: 3 },
  label: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    bottom: 12,
    left: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: "absolute",
    right: 12,
  },
  labelText: { color: "#191F28", fontSize: 14, fontWeight: "600" },
});
