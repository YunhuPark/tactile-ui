// Expo Snack 데모 · collapsing-sliver-header — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Platform, StatusBar, StyleSheet, Text, View } from "react-native";
import { CollapsingHeaderScrollView } from "./tactile/CollapsingHeader";

const TOP = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24);

export default function App() {
  return (
    <CollapsingHeaderScrollView title="내 자산" subtitle="Tactile 뱅크" topInset={TOP}>
      {Array.from({ length: 20 }, (_, i) => (
        <View key={i} style={s.row}>
          <Text style={s.name}>거래 {i + 1}</Text>
          <Text style={s.amount}>-{((i + 1) * 3700).toLocaleString("ko-KR")}원</Text>
        </View>
      ))}
    </CollapsingHeaderScrollView>
  );
}

const s = StyleSheet.create({
  amount: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  name: { color: "#191F28", fontSize: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 18 },
});
