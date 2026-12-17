// Expo Snack 데모 · shake-field — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ShakeField, type ShakeFieldHandle } from "./tactile/ShakeField";

export default function App() {
  const name = useRef<ShakeFieldHandle>(null);
  const [done, setDone] = useState(false);
  return (
    <View style={s.page}>
      <ShakeField
        ref={name}
        label="모임 이름"
        placeholder="예: 토요일 아침 달리기"
        validator={(v) => (v.trim().length >= 2 ? null : "두 글자 넘게 적어 주세요")}
        onChange={() => setDone(false)}
      />
      <Pressable accessibilityRole="button" onPress={() => setDone(name.current?.validate() ?? false)} style={s.button}>
        <Text style={s.label}>{done ? "만들었어요" : "만들기"}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  button: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 16, height: 56, justifyContent: "center" },
  label: { color: "#fff", fontSize: 17, fontWeight: "700" },
  page: { backgroundColor: "#fff", flex: 1, gap: 8, padding: 24, paddingTop: 140 },
});
