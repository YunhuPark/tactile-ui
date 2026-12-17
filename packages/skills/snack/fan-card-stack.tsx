// Expo Snack 데모 · fan-card-stack — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { FanCardStack } from "./tactile/FanCardStack";

const CARDS = [
  { id: "blue", label: "파랑 카드", sub: "생활비 · 1234", color: "#3182F6" },
  { id: "mint", label: "민트 카드", sub: "교통 · 5678", color: "#00A661" },
  { id: "coral", label: "코랄 카드", sub: "쇼핑 · 9012", color: "#F04452" },
  { id: "violet", label: "보라 카드", sub: "여행 · 3456", color: "#7C3AED" },
  { id: "amber", label: "노랑 카드", sub: "저축 · 7890", color: "#FF9500" },
];

export default function App() {
  const [picked, setPicked] = useState(2);
  return (
    <View style={s.page}>
      <Text style={s.title}>결제 카드</Text>
      <Text style={s.line}>{CARDS[picked].label}로 결제해요</Text>
      <View style={s.center}>
        <FanCardStack
          items={CARDS}
          keyOf={(c) => c.id}
          labelOf={(c) => c.label}
          selected={picked}
          onSelect={setPicked}
          renderCard={(card) => (
            <View style={[s.card, { backgroundColor: card.color }]}>
              <Text style={s.cardName}>{card.label}</Text>
              <View>
                <Text style={s.cardSub}>{card.sub}</Text>
                <Text style={s.cardNum}>•••• {card.sub.slice(-4)}</Text>
              </View>
            </View>
          )}
        />
      </View>
      <Text style={s.hint}>카드 더미를 눌러 부채꼴로 펼친 뒤 다른 카드를 골라 보세요.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 4 },
  line: { color: "rgba(0,0,0,0.5)", fontSize: 15, marginBottom: 8 },
  center: { alignItems: "center" },
  card: { borderRadius: 24, flex: 1, justifyContent: "space-between", padding: 20 },
  cardName: { color: "#fff", fontSize: 15, fontWeight: "700" },
  cardSub: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  cardNum: { color: "#fff", fontSize: 17, fontWeight: "700", letterSpacing: 2, marginTop: 4 },
  hint: { color: "rgba(0,0,0,0.45)", fontSize: 14, marginTop: 12 },
});
