// Expo Snack 데모 · live-tracker — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LiveTracker } from "./tactile/LiveTracker";

const STEPS = ["주문 접수", "준비 중", "가는 중", "도착"];
const ETA = ["약 25분 남음", "약 18분 남음", "약 6분 남음", ""];

export default function App() {
  const [at, setAt] = useState(0);
  return (
    <View style={s.page}>
      <Text style={s.title}>주문 현황</Text>
      <View style={s.card}>
        <LiveTracker steps={STEPS} current={at} eta={ETA[at]} />
      </View>
      <Pressable style={s.button} onPress={() => setAt((v) => (v + 1) % STEPS.length)}>
        <Text style={s.buttonText}>다음 단계</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 20 },
  button: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 16 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
