// Expo Snack 데모 · spring-toggle — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SpringToggle } from "./tactile/SpringToggle";

const labels = { push: "알림 받기", marketing: "혜택 소식", night: "방해 금지" } as const;
type Key = keyof typeof labels;

export default function App() {
  const [rows, setRows] = useState<Record<Key, boolean>>({ push: true, marketing: false, night: false });
  return (
    <View style={s.page}>
      {(Object.keys(labels) as Key[]).map((k) => (
        <View key={k} style={s.row}>
          <Text style={s.label}>{labels[k]}</Text>
          <SpringToggle value={rows[k]} onValueChange={(v) => setRows((r) => ({ ...r, [k]: v }))} accessibilityLabel={labels[k]} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: "#191F28", fontSize: 17 },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 24 },
  row: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingVertical: 14 },
});
