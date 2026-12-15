// Expo Snack 데모 · scrubbing-chart — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ScrubbingChart } from "./tactile/ScrubbingChart";

const points = [
  { label: "월", value: 6420 },
  { label: "화", value: 8120 },
  { label: "수", value: 5310 },
  { label: "목", value: 10250 },
  { label: "금", value: 7480 },
  { label: "토", value: 12890 },
  { label: "일", value: 9030 },
];

export default function App() {
  const [i, setI] = useState<number | null>(null);
  const p = points[i ?? points.length - 1];
  return (
    <GestureHandlerRootView style={s.page}>
      <Text style={s.caption}>{i == null ? "오늘" : `${p.label}요일`} 걸음</Text>
      <Text style={s.value}>{p.value.toLocaleString("ko-KR")}걸음</Text>
      <ScrubbingChart
        points={points}
        height={200}
        format={(v) => `${Math.round(v).toLocaleString("ko-KR")}걸음`}
        accessibilityLabel="이번 주 걸음 수"
        onScrub={setI}
      />
      <Text style={s.hint}>그래프에 손가락을 대고 옆으로 문질러 보세요</Text>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  caption: { color: "#8B95A1", fontSize: 15 },
  hint: { color: "#8B95A1", fontSize: 13, marginTop: 16, textAlign: "center" },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 20 },
  value: { color: "#191F28", fontSize: 30, fontWeight: "800", marginBottom: 20 },
});
