// Tactile · Tactile Keypad & PIN Input (숫자 키패드 + 통통 튀는 PIN 점)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 키를 누르면 깊이감 있게 들어가고(lightImpact), 점은 스프링으로 튀며 채워진다.
// 다 채우면 heavyImpact + onComplete, 틀렸다면 ref.shake() 로 흔들고 지운다(mediumImpact).
//
// const pin = useRef<PinInputHandle>(null);
// <PinInput ref={pin} length={6} onComplete={async (code) => { if (!(await api.verify(code))) pin.current?.shake(); }} />
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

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

export type PinInputHandle = { shake: () => Promise<void>; clear: () => void; code: () => string };

export type PinInputProps = {
  length?: number;
  onComplete: (code: string) => void;
  title?: string;
  color?: string;
  /** 보안 키패드처럼 숫자 위치를 섞는다. */
  shuffle?: boolean;
  /** Bouncy 400/18 — 점이 통통 튀어야 입력이 느껴진다. */
  spring?: Spring;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.9, scaleX 1/0.9. 감속 설정에서는 끈다. */
  squash?: boolean;
};

/** PIN 점 줄 + 키패드를 묶은 완성형 컴포넌트. */
export const PinInput = forwardRef<PinInputHandle, PinInputProps>(function PinInput(
  { length = 6, onComplete, title = "비밀번호를 입력해 주세요", color = "#3182F6", shuffle = false, squash = false, spring = { stiffness: 400, damping: 18, mass: 1 } },
  ref,
) {
  const reduce = useReduceMotion();
  const [code, setCode] = useState("");
  const codeRef = useRef("");
  const shakeX = useRef(new Animated.Value(0)).current;
  const digits = useMemo(() => {
    const d = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
    if (shuffle) for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }, [shuffle]);

  const set = (c: string) => {
    codeRef.current = c;
    setCode(c);
  };

  const shake = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    AccessibilityInfo.announceForAccessibility("비밀번호가 맞지 않아요. 다시 입력해 주세요");
    if (!reduce) {
      await new Promise<void>((resolve) =>
        Animated.sequence(
          [14, -14, 10, -10, 5, 0].map((x) => Animated.timing(shakeX, { toValue: x, duration: 60, useNativeDriver: true })),
        ).start(() => resolve()),
      );
    }
    set("");
  };
  useImperativeHandle(ref, () => ({ shake, clear: () => set(""), code: () => codeRef.current }));

  const input = (d: number) => {
    if (codeRef.current.length >= length) return;
    const next = codeRef.current + d;
    set(next);
    if (next.length === length) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onComplete(next);
    }
  };

  return (
    <View style={styles.pin}>
      <Text style={styles.title}>{title}</Text>
      <Animated.View
        accessible
        accessibilityLabel={`${length}자리 중 ${code.length}자리 입력됨`}
        accessibilityLiveRegion="polite"
        style={[styles.dots, { transform: [{ translateX: shakeX }] }]}
      >
        {Array.from({ length }, (_, i) => (
          <PinDot key={i} filled={i < code.length} color={color} spring={spring} reduce={reduce} />
        ))}
      </Animated.View>
      <TactileKeypad digits={digits} onDigit={input} onDelete={() => codeRef.current && set(codeRef.current.slice(0, -1))} squash={squash} />
    </View>
  );
});

function PinDot({ filled, color, spring, reduce }: { filled: boolean; color: string; spring: Spring; reduce: boolean }) {
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!filled || reduce) return;
    s.setValue(0.5);
    const a = Animated.spring(s, { toValue: 1, ...spring, useNativeDriver: true });
    a.start();
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filled]);
  return (
    <Animated.View
      testID={filled ? "pin-dot-filled" : "pin-dot"}
      style={[styles.dot, { backgroundColor: filled ? color : "#D1D6DB", transform: [{ scale: s }] }]}
    />
  );
}

export type TactileKeypadProps = {
  /** 10개. 마지막이 맨 아래 가운데. */
  digits?: number[];
  onDigit: (d: number) => void;
  onDelete: () => void;
  keyHeight?: number;
  /** Bouncy 페르소나의 부피 보존 눌림: scaleY 0.9, scaleX 1/0.9. 감속 설정에서는 끈다. */
  squash?: boolean;
};

/** 3×4 숫자 키패드 단품. */
export function TactileKeypad({ digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0], onDigit, onDelete, keyHeight = 64, squash = false }: TactileKeypadProps) {
  const cells: (number | "blank" | "del")[] = [...digits.slice(0, 9), "blank", digits[9], "del"];
  return (
    <View style={styles.grid}>
      {cells.map((c, i) =>
        c === "blank" ? (
          <View key={i} style={[styles.cell, { height: keyHeight }]} />
        ) : (
          <Key
            key={i}
            height={keyHeight}
            label={c === "del" ? "⌫" : String(c)}
            accessibilityLabel={c === "del" ? "지우기" : String(c)}
            onPress={() => (c === "del" ? onDelete() : onDigit(c))}
            squash={squash}
          />
        ),
      )}
    </View>
  );
}

function Key({ label, accessibilityLabel, onPress, height, squash }: { label: string; accessibilityLabel: string; onPress: () => void; height: number; squash: boolean }) {
  const reduce = useReduceMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      onPress={onPress}
      style={({ pressed }) => [styles.cell, styles.key, { height, transform: pressed && !(squash && reduce) ? (squash ? [{ scaleY: 0.9 }, { scaleX: 1 / 0.9 }] : [{ scale: 0.9 }]) : [{ scale: 1 }], backgroundColor: pressed ? "#F2F4F6" : "transparent" }]}
    >
      <Text style={styles.keyText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pin: { alignItems: "center", gap: 28 },
  title: { fontSize: 20, fontWeight: "700", color: "#191F28" },
  dots: { flexDirection: "row", gap: 14 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  grid: { flexDirection: "row", flexWrap: "wrap", alignSelf: "stretch" },
  cell: { width: "33.333%", alignItems: "center", justifyContent: "center" },
  key: { borderRadius: 16 },
  keyText: { fontSize: 26, fontWeight: "600", color: "#191F28", fontVariant: ["tabular-nums"] },
});
