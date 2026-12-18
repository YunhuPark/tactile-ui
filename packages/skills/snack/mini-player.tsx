// Expo Snack 데모 · mini-player — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { MiniPlayer } from "./tactile/MiniPlayer";

export default function App() {
  return (
    <View style={s.page}>
      <Text style={s.title}>지금 듣는 곡</Text>
      <View style={s.grow} />
      <MiniPlayer title="새벽 산책" subtitle="잔잔한 밴드" />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingBottom: 40, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700" },
  grow: { flex: 1 },
});
