// Expo Snack 데모 · snap-carousel — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { SnapCarousel } from "./tactile/SnapCarousel";

const photos = [
  { id: "sea", title: "바다가 보이는 방", color: "#4DABF7" },
  { id: "wood", title: "숲속 작은 집", color: "#51CF66" },
  { id: "night", title: "별이 쏟아지는 밤", color: "#5C4DFF" },
];

export default function App() {
  return (
    <View style={s.page}>
      <SnapCarousel
        data={photos}
        keyOf={(p) => p.id}
        height={360}
        renderItem={(p) => (
          <View style={[s.photo, { backgroundColor: p.color }]}>
            <Text style={s.title}>{p.title}</Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center" },
  photo: { flex: 1, justifyContent: "flex-end", padding: 20 },
  title: { color: "#fff", fontSize: 22, fontWeight: "700" },
});
