// Expo Snack 데모 · progress-ring — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ProgressRing } from "./tactile/ProgressRing";

const GOAL = 10000;

export default function App() {
  const [steps, setSteps] = useState(7200);
  return (
    <View style={s.page}>
      <Text style={s.title}>오늘 걸음</Text>
      <View style={s.card}>
        <ProgressRing progress={steps / GOAL} label="걸음 목표" size={168}>
          <Text style={s.value}>{steps.toLocaleString()}</Text>
          <Text style={s.goal}>목표 {GOAL.toLocaleString()}</Text>
        </ProgressRing>
        <Pressable style={s.button} onPress={() => setSteps((v) => v + 1000)}>
          <Text style={s.buttonText}>+1,000걸음</Text>
        </Pressable>
      </View>
      <Text style={s.hint}>버튼을 눌러 링을 채워 보세요. 100%를 넘는 순간 진동이 묵직하게 와요.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { alignItems: "center", backgroundColor: "#fff", borderRadius: 24, padding: 24 },
  value: { fontSize: 30, fontWeight: "800" },
  goal: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
  button: { alignItems: "center", alignSelf: "stretch", backgroundColor: "#3182F6", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 20 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  hint: { color: "rgba(0,0,0,0.45)", fontSize: 14, marginTop: 16 },
});
