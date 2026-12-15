// Expo Snack 데모 · snapping-sheet — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { SnappingSheet } from "./tactile/SnappingSheet";

export default function App() {
  return (
    <View style={s.page}>
      <View style={s.map}>
        <Text style={s.mapText}>🗺️ 지도 자리</Text>
      </View>
      <SnappingSheet detents={[0.3, 0.6, 0.9]}>
        <View style={s.sheet}>
          <Text style={s.h1}>주변 가게 12곳</Text>
          {["Tactile 분식", "스프링 커피", "햅틱 베이커리", "모션 버거"].map((n) => (
            <Text key={n} style={s.item}>
              {n}
            </Text>
          ))}
        </View>
      </SnappingSheet>
    </View>
  );
}

const s = StyleSheet.create({
  h1: { color: "#191F28", fontSize: 22, fontWeight: "800", marginBottom: 8 },
  item: { borderBottomColor: "#F2F4F6", borderBottomWidth: 1, color: "#191F28", fontSize: 16, paddingVertical: 14 },
  map: { alignItems: "center", backgroundColor: "#E8F3FF", flex: 1, justifyContent: "center" },
  mapText: { color: "#3182F6", fontSize: 18 },
  page: { flex: 1 },
  sheet: { paddingHorizontal: 20 },
});
