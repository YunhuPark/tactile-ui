// Expo Snack 데모 · hero-card — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { HeroCard } from "./tactile/HeroCard";

const items = [
  { id: "a", title: "제주 3박 4일", color: "#FFB36B" },
  { id: "b", title: "도쿄 미식 여행", color: "#7C5CFF" },
  { id: "c", title: "부산 바다 산책", color: "#00B4D8" },
];

export default function App() {
  return (
    <GestureHandlerRootView style={s.page}>
      {items.map((it) => (
        <HeroCard
          key={it.id}
          radius={20}
          backgroundColor={it.color}
          style={s.card}
          accessibilityLabel={it.title}
          renderDetail={({ close }) => (
            <View style={[s.detail, { backgroundColor: it.color }]}>
              <Text style={s.detailTitle}>{it.title}</Text>
              <Text style={s.body}>카드가 그 자리에서 커져 상세가 됐어요. 아래로 끌어 내려도 닫힙니다.</Text>
              <Pressable accessibilityRole="button" onPress={close} style={s.close}>
                <Text style={s.closeText}>닫기</Text>
              </Pressable>
            </View>
          )}
        >
          <View style={s.inner}>
            <Text style={s.title}>{it.title}</Text>
          </View>
        </HeroCard>
      ))}
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  body: { color: "#fff", fontSize: 16, lineHeight: 24, marginTop: 12 },
  card: { height: 140, marginBottom: 14 },
  close: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 12, marginTop: 24, paddingHorizontal: 18, paddingVertical: 12 },
  closeText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  detail: { flex: 1, padding: 24, paddingTop: 80 },
  detailTitle: { color: "#fff", fontSize: 30, fontWeight: "800" },
  inner: { flex: 1, justifyContent: "flex-end", padding: 20 },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 20 },
  title: { color: "#fff", fontSize: 22, fontWeight: "800" },
});
