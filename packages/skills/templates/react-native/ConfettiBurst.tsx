// Tactile · Confetti & Particle Burst (중력 파티클 축하)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 송금 완료·목표 달성 순간 heavyImpact 와 함께 종이 조각이 중력·공기저항을 받아 흩어진다.
// 궤적은 터뜨릴 때 미리 계산하고, 애니메이션 값 하나(네이티브 드라이버)로 모든 조각을 움직인다 — JS 프레임 루프 없음.
// 터치를 막지 않고(pointerEvents none), '동작 줄이기' 설정이면 터뜨리지 않고 햅틱만.
//
// const confetti = useRef<ConfettiBurstHandle>(null);
// <ConfettiBurst ref={confetti}><Page /></ConfettiBurst>   →   confetti.current?.burst();  // 위쪽 1/3 가운데에서
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from "react-native";

export type ConfettiBurstHandle = {
  /** origin 은 이 컴포넌트 기준 좌표. 생략하면 위쪽 1/3 가운데. */
  burst: (origin?: { x: number; y: number }) => void;
  /** 지금 날고 있는 조각 수 (테스트·디버그용). */
  activeParticles: () => number;
};

export type ConfettiBurstProps = {
  children: ReactNode;
  count?: number;
  colors?: string[];
  /** px/s² */
  gravity?: number;
  /** 조각이 사라지기까지(ms). */
  duration?: number;
};

type Piece = { id: number; color: string; w: number; h: number; round: boolean; xs: number[]; ys: number[]; rs: string[] };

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

const KEYS = 24; // 궤적 샘플 수 — 사이는 선형 보간(60fps 에서도 매끈함)

export const ConfettiBurst = forwardRef<ConfettiBurstHandle, ConfettiBurstProps>(function ConfettiBurst(
  { children, count = 90, colors = ["#3182F6", "#FF6F0F", "#7C5CFF", "#16C784", "#FFC53D"], gravity = 1400, duration = 2400 },
  ref,
) {
  const reduce = useReduceMotion();
  const size = useRef({ w: 375, h: 812 });
  const [pieces, setPieces] = useState<Piece[]>([]);
  const piecesRef = useRef<Piece[]>([]);
  const t = useRef(new Animated.Value(0)).current;
  const seq = useRef(0);
  const run = useRef<Animated.CompositeAnimation | null>(null);

  const make = (o: { x: number; y: number }): Piece[] => {
    const secs = duration / 1000;
    const dt = 1 / 60;
    const steps = Math.ceil(secs / dt);
    return Array.from({ length: count }, () => {
      // 위쪽 부채꼴(-162°~-18°)로 튀어 오른다.
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.8;
      const speed = 500 + Math.random() * 700;
      let vx = Math.cos(a) * speed;
      let vy = Math.sin(a) * speed;
      let x = o.x;
      let y = o.y;
      let r = 0;
      const spin = (Math.random() - 0.5) * 16;
      const xs = [x];
      const ys = [y];
      const rs = ["0rad"];
      for (let i = 1; i <= steps; i++) {
        // 공기저항: 속도에 비례해 줄고, 가벼운 종이라 종단속도가 낮다.
        vx *= Math.pow(0.35, dt);
        vy = vy * Math.pow(0.55, dt) + gravity * dt;
        x += vx * dt;
        y += vy * dt;
        r += spin * dt;
        if (i % Math.ceil(steps / KEYS) === 0 || i === steps) {
          xs.push(x);
          ys.push(y);
          rs.push(`${r}rad`);
        }
      }
      return {
        id: seq.current++,
        color: colors[Math.floor(Math.random() * colors.length)],
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        round: Math.random() < 0.25,
        xs,
        ys,
        rs,
      };
    });
  };

  const finish = () => {
    piecesRef.current = [];
    setPieces([]);
  };

  useImperativeHandle(ref, () => ({
    burst: (origin) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      if (reduce) return;
      const { w, h } = size.current;
      // 연속으로 터뜨리면 새 묶음으로 다시 시작한다.
      run.current?.stop();
      const next = make(origin ?? { x: w / 2, y: h / 3 });
      piecesRef.current = next;
      setPieces(next);
      t.setValue(0);
      run.current = Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
      run.current.start(({ finished }) => finished && finish());
    },
    activeParticles: () => piecesRef.current.length,
  }));

  useEffect(() => () => run.current?.stop(), []);

  return (
    <View style={styles.fill} onLayout={(e: LayoutChangeEvent) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {children}
      {pieces.length ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {pieces.map((p) => {
            const input = p.xs.map((_, i) => i / (p.xs.length - 1));
            return (
              <Animated.View
                key={p.id}
                style={[
                  styles.piece,
                  {
                    width: p.w,
                    height: p.round ? p.w : p.h,
                    marginLeft: -p.w / 2,
                    marginTop: -p.h / 2,
                    borderRadius: p.round ? p.w / 2 : 2,
                    backgroundColor: p.color,
                    opacity: t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                    transform: [
                      { translateX: t.interpolate({ inputRange: input, outputRange: p.xs }) },
                      { translateY: t.interpolate({ inputRange: input, outputRange: p.ys }) },
                      { rotate: t.interpolate({ inputRange: input, outputRange: p.rs }) },
                    ],
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  piece: { position: "absolute", left: 0, top: 0 },
});
