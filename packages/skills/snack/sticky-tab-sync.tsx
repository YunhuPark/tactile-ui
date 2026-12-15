// Expo Snack 데모 · sticky-tab-sync — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { StickyTabSync } from "./tactile/StickyTabSync";

const menu = (title: string, n: number) => (
  <View style={s.section}>
    <Text style={s.h}>{title}</Text>
    {Array.from({ length: n }, (_, i) => (
      <Text key={i} style={s.item}>
        {title} {i + 1}
      </Text>
    ))}
  </View>
);

export default function App() {
  return (
    <View style={s.page}>
      <StickyTabSync
        header={
          <View style={s.header}>
            <Text style={s.store}>Tactile 분식</Text>
            <Text style={s.sub}>스크롤하면 탭 밑줄이 따라와요</Text>
          </View>
        }
        sections={[
          { key: "best", title: "인기", content: menu("인기 메뉴", 4) },
          { key: "noodle", title: "면", content: menu("면", 6) },
          { key: "rice", title: "밥", content: menu("밥", 6) },
          { key: "side", title: "사이드", content: menu("사이드", 5) },
          { key: "drink", title: "음료", content: menu("음료", 5) },
        ]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  h: { color: "#191F28", fontSize: 20, fontWeight: "800", marginBottom: 6 },
  header: { padding: 20, paddingTop: 60 },
  item: { borderBottomColor: "#F2F4F6", borderBottomWidth: 1, color: "#191F28", fontSize: 16, paddingVertical: 16 },
  page: { backgroundColor: "#fff", flex: 1 },
  section: { padding: 20 },
  store: { color: "#191F28", fontSize: 28, fontWeight: "800" },
  sub: { color: "#8B95A1", fontSize: 14, marginTop: 4 },
});
