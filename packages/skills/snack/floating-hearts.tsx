// Expo Snack 데모 · floating-hearts — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { FloatingHearts } from "./tactile/FloatingHearts";

export default function App() {
  const [n, setN] = useState(1280);
  return (
    <View style={s.page}>
      <Text style={s.title}>응원하기</Text>
      <View style={s.card}>
        <FloatingHearts count={n} label="응원하기" height={170} onTap={() => setN((x) => x + 1)} />
        <Text style={s.count}>{n.toLocaleString()}</Text>
        <Text style={s.sub}>오늘 모인 응원</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { alignItems: "center", backgroundColor: "#fff", borderRadius: 24, padding: 24 },
  count: { fontSize: 22, fontVariant: ["tabular-nums"], fontWeight: "800", marginTop: 12 },
  sub: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
});
