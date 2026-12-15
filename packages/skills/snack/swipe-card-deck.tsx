// Expo Snack 데모 · swipe-card-deck — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SwipeCardDeck, type SwipeCardDeckHandle } from "./tactile/SwipeCardDeck";

const people = [
  { id: "1", name: "지우", age: 27, color: "#FFB36B" },
  { id: "2", name: "민준", age: 29, color: "#7C5CFF" },
  { id: "3", name: "서연", age: 26, color: "#00B4D8" },
  { id: "4", name: "하준", age: 31, color: "#12B886" },
];

export default function App() {
  const deck = useRef<SwipeCardDeckHandle>(null);
  return (
    <GestureHandlerRootView style={s.page}>
      <View style={s.deck}>
        <SwipeCardDeck
          ref={deck}
          items={people}
          keyOf={(p) => p.id}
          onSwipe={() => {}}
          empty={<Text style={s.empty}>오늘의 추천을 모두 봤어요</Text>}
          renderCard={(p) => (
            <View style={[s.card, { backgroundColor: p.color }]}>
              <Text style={s.name}>
                {p.name} {p.age}
              </Text>
            </View>
          )}
        />
      </View>
      <View style={s.row}>
        <Pressable accessibilityRole="button" onPress={() => deck.current?.swipe("left")} style={s.btn}>
          <Text style={s.btnText}>패스</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => deck.current?.swipe("right")} style={[s.btn, s.like]}>
          <Text style={[s.btnText, { color: "#fff" }]}>좋아요</Text>
        </Pressable>
      </View>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  btn: { alignItems: "center", backgroundColor: "#F2F4F6", borderRadius: 16, flex: 1, paddingVertical: 16 },
  btnText: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  card: { borderRadius: 24, flex: 1, justifyContent: "flex-end", padding: 24 },
  deck: { flex: 1, marginBottom: 20 },
  empty: { color: "#8B95A1", fontSize: 16, textAlign: "center" },
  like: { backgroundColor: "#FF5A79" },
  name: { color: "#fff", fontSize: 30, fontWeight: "800" },
  page: { backgroundColor: "#fff", flex: 1, padding: 20, paddingBottom: 40, paddingTop: 80 },
  row: { flexDirection: "row", gap: 12 },
});
