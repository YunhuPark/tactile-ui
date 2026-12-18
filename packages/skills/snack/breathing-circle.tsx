// Expo Snack 데모 · breathing-circle — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BreathingCircle } from "./tactile/BreathingCircle";

export default function App() {
  const [on, setOn] = useState(false);
  const [n, setN] = useState(0);
  return (
    <View style={s.page}>
      <Text style={s.title}>숨 고르기</Text>
      <View style={s.card}>
        <BreathingCircle running={on} size={200} onCycle={setN} />
        <Text style={s.count}>{n}번 쉬었어요</Text>
        <Pressable accessibilityRole="button" onPress={() => setOn((x) => !x)} style={[s.button, { backgroundColor: on ? "#4E5968" : "#3182F6" }]}>
          <Text style={s.buttonText}>{on ? "멈추기" : "시작"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { alignItems: "center", backgroundColor: "#fff", borderRadius: 24, padding: 24 },
  count: { color: "rgba(0,0,0,0.45)", fontSize: 14, marginTop: 12 },
  button: { alignItems: "center", alignSelf: "stretch", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 16 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
