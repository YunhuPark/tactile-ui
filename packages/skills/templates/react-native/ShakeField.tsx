// Tactile · Shake Field (잘못 적으면 알려 주는 칸)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3 — 틀린 칸이 스스로 흔들리고(medium) 무엇을 고칠지 바로 아래에 적는다.
// 고치기 시작하면 곧바로 원래대로 돌아온다. '동작 줄이기'면 흔들지 않고 글자와 색으로만 알린다.
//
// const name = useRef<ShakeFieldHandle>(null);
// <ShakeField ref={name} label="이름" validator={(v) => (v.trim() ? null : "이름을 적어 주세요")} />
// if (!name.current?.validate()) return; // 틀리면 흔들리며 그 칸으로 옮겨 간다
import * as Haptics from "expo-haptics";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

export type ShakeFieldHandle = {
  /** 맞으면 true. 틀리면 칸을 흔들고 이유를 적은 뒤 false. */
  validate: () => boolean;
  value: () => string;
};

export type ShakeFieldProps = Omit<TextInputProps, "value" | "defaultValue" | "onChangeText" | "style"> & {
  label: string;
  /** 고쳐야 할 점을 돌려준다. 문제가 없으면 null. */
  validator: (value: string) => string | null;
  initialValue?: string;
  onChange?: (value: string) => void;
  color?: string;
  errorColor?: string;
  /** 흔들림. 뻣뻣하고 감쇠가 작아 짧게 여러 번 떤다. */
  spring?: { stiffness: number; damping: number; mass?: number };
};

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

export const ShakeField = forwardRef<ShakeFieldHandle, ShakeFieldProps>(function ShakeField(
  {
    label,
    validator,
    initialValue = "",
    onChange,
    color = "#3182F6",
    errorColor = "#F04452",
    spring = { stiffness: 1400, damping: 18, mass: 1 },
    ...input
  },
  ref,
) {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const text = useRef<TextInput>(null);
  const x = useRef(new Animated.Value(0)).current;

  useImperativeHandle(ref, () => ({
    value: () => value,
    validate: () => {
      const wrong = validator(value);
      setError(wrong);
      if (!wrong) return true;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      AccessibilityInfo.announceForAccessibility(`${label}, ${wrong}`);
      text.current?.focus();
      // 제자리에서 옆으로 툭 친 것처럼: 시작·목표는 0, 처음 속도만 준다.
      if (!reduce) {
        x.setValue(0);
        Animated.spring(x, { toValue: 0, velocity: 420, ...spring, useNativeDriver: false }).start();
      }
      return false;
    },
  }));

  return (
    <Animated.View style={{ transform: [{ translateX: x }] }}>
      <Text style={[styles.label, error !== null && { color: errorColor }]}>{label}</Text>
      <TextInput
        placeholderTextColor="#B0B8C1"
        {...input}
        ref={text}
        value={value}
        accessibilityLabel={error ? `${label}, ${error}` : label}
        onChangeText={(v) => {
          setValue(v);
          setError(null);
          onChange?.(v);
        }}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          styles.input,
          { borderColor: error ? errorColor : focused ? color : "transparent" },
          error !== null && styles.wrong,
        ]}
      />
      <View style={styles.line}>{error !== null && <Text style={[styles.error, { color: errorColor }]}>{error}</Text>}</View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  label: { color: "#6B7684", fontSize: 13, fontWeight: "600", marginBottom: 6, marginLeft: 4 },
  input: {
    backgroundColor: "#F2F4F6",
    borderRadius: 14,
    borderWidth: 2,
    color: "#191F28",
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  wrong: { backgroundColor: "#FFF0F1" },
  // 글자가 생겨도 아래 내용이 밀리지 않도록 자리를 미리 둔다.
  line: { minHeight: 22, paddingLeft: 4, paddingTop: 4 },
  error: { fontSize: 13 },
});
