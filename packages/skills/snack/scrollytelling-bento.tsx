// Expo Snack 데모 · scrollytelling-bento — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { ScrollytellingBento } from "./tactile/ScrollytellingBento";

const tile = (emoji: string, color: string) => (
  <View style={[s.tile, { backgroundColor: color }]}>
    <Text style={s.emoji}>{emoji}</Text>
  </View>
);

export default function App() {
  return (
    <ScrollytellingBento
      header={<Text style={s.h}>돈 관리, 세 걸음이면 돼요</Text>}
      steps={[
        { title: "모으기", body: "흩어진 계좌를 한 곳에", tile: tile("🏦", "#E8F3FF") },
        { title: "나누기", body: "목적별 통장으로 자동 분배", tile: tile("🧺", "#FFF2E5") },
        { title: "불리기", body: "남는 돈은 이자로", tile: tile("🌱", "#E6F8F0") },
      ]}
    />
  );
}

const s = StyleSheet.create({
  emoji: { fontSize: 44 },
  h: { color: "#191F28", fontSize: 26, fontWeight: "800", padding: 24, paddingTop: 72 },
  tile: { alignItems: "center", borderRadius: 20, flex: 1, justifyContent: "center" },
});
