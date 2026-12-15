// Expo Snack 데모 · parallax-card — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { ParallaxCard, ParallaxScrollView } from "./tactile/ParallaxCard";

const places = [
  { id: "a", name: "제주 협재", emoji: "🏝️", color: "#00B4D8" },
  { id: "b", name: "설악산", emoji: "⛰️", color: "#12B886" },
  { id: "c", name: "경주 야경", emoji: "🏯", color: "#7C5CFF" },
  { id: "d", name: "부산 광안리", emoji: "🌉", color: "#FF6F91" },
  { id: "e", name: "전주 한옥", emoji: "🏘️", color: "#FFB36B" },
];

export default function App() {
  return (
    <ParallaxScrollView style={{ backgroundColor: "#fff" }} contentContainerStyle={{ gap: 16, padding: 16, paddingTop: 72 }}>
      {places.map((p) => (
        <ParallaxCard
          key={p.id}
          height={220}
          background={
            <View style={[s.bg, { backgroundColor: p.color }]}>
              <Text style={s.emoji}>{p.emoji}</Text>
            </View>
          }
        >
          <Text style={s.name}>{p.name}</Text>
        </ParallaxCard>
      ))}
    </ParallaxScrollView>
  );
}

const s = StyleSheet.create({
  bg: { alignItems: "center", flex: 1, justifyContent: "center" },
  emoji: { fontSize: 100 },
  name: { color: "#fff", fontSize: 24, fontWeight: "800" },
});
