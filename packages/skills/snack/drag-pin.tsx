// Expo Snack 데모 · drag-pin — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DragPin } from "./tactile/DragPin";

const SPOTS = [
  { x: 140, y: 100, label: "역 1번 출구 앞" },
  { x: 300, y: 228, label: "공원 정문" },
  { x: 430, y: 372, label: "도서관 건너편" },
  { x: 180, y: 380, label: "시장 입구" },
];

export default function App() {
  const [at, setAt] = useState(1);
  return (
    <View style={s.page}>
      <Text style={s.title}>어디서 탈까요</Text>
      <DragPin spots={SPOTS} value={at} onChange={setAt} height={320} />
      <Text style={s.pick}>{SPOTS[at].label}에서 타기</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  pick: { color: "#3182F6", fontSize: 16, fontWeight: "700", marginTop: 16, textAlign: "center" },
});
