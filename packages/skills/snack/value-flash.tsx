// Expo Snack 데모 · value-flash — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ValueFlash } from "./tactile/ValueFlash";

const ROWS = ["우리 팀 승리", "무승부", "상대 팀 승리"];

export default function App() {
  const [v, setV] = useState([54, 18, 28]);
  const nudge = (d: number) => setV((x) => x.map((n, i) => (i === 0 ? n + d : i === 2 ? n - d : n)));
  return (
    <View style={s.page}>
      <Text style={s.title}>실시간 예측</Text>
      <View style={s.card}>
        {ROWS.map((name, i) => (
          <View key={name} style={s.row}>
            <Text style={s.name}>{name}</Text>
            <ValueFlash value={v[i]} label={name} format={(n) => `${n}%`} style={s.value} />
          </View>
        ))}
      </View>
      <View style={s.buttons}>
        <Pressable accessibilityRole="button" onPress={() => nudge(3)} style={[s.button, { backgroundColor: "#F04452" }]}>
          <Text style={s.buttonText}>오르기</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => nudge(-3)} style={[s.button, { backgroundColor: "#3182F6" }]}>
          <Text style={s.buttonText}>내리기</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 20 },
  row: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingVertical: 10 },
  name: { fontSize: 16 },
  value: { fontSize: 17, fontWeight: "700" },
  buttons: { flexDirection: "row", gap: 8, marginTop: 16 },
  button: { alignItems: "center", borderRadius: 14, flex: 1, height: 48, justifyContent: "center" },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
