// Expo Snack 데모 · rolling-counter — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { RollingCounter } from "./tactile/RollingCounter";

export default function App() {
  const [v, setV] = useState(1284500);
  return (
    <View style={s.page}>
      <Text style={s.caption}>내 자산</Text>
      <RollingCounter value={v} suffix="원" style={s.num} />
      <View style={s.row}>
        {[10000, 50000, -30000].map((d) => (
          <Pressable key={d} accessibilityRole="button" onPress={() => setV((x) => Math.max(0, x + d))} style={s.btn}>
            <Text style={s.btnText}>{d > 0 ? `+${d / 10000}만` : `${d / 10000}만`}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { backgroundColor: "#F2F4F6", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  btnText: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  caption: { color: "#8B95A1", fontSize: 15 },
  num: { color: "#191F28", fontSize: 36, fontWeight: "800" },
  page: { alignItems: "center", backgroundColor: "#fff", flex: 1, gap: 12, justifyContent: "center" },
  row: { flexDirection: "row", gap: 8, marginTop: 24 },
});
