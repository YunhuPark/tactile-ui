// Expo Snack 데모 · gooey-segmented — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GooeySegmentedControl } from "./tactile/GooeySegmented";

const PERIODS = ["오늘", "이번 주", "이번 달"];
const LINES = ["오늘 걸음 8,240보", "이번 주 걸음 52,310보", "이번 달 걸음 214,900보"];

export default function App() {
  const [tab, setTab] = useState(0);
  return (
    <View style={s.page}>
      <Text style={s.title}>걸음 수</Text>
      <GooeySegmentedControl labels={PERIODS} selected={tab} onChange={setTab} />
      <View style={s.card}>
        <Text style={s.line}>{LINES[tab]}</Text>
        <Text style={s.hint}>탭을 바꿔 보세요. 선택 표시가 끈적하게 늘어나며 따라와요.</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 20, gap: 6, marginTop: 16, padding: 20 },
  hint: { color: "rgba(0,0,0,0.45)", fontSize: 14 },
  line: { fontSize: 20, fontWeight: "700" },
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 100 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
});
