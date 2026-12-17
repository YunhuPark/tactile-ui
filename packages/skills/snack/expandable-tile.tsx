// Expo Snack 데모 · expandable-tile — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { ExpandableTile } from "./tactile/ExpandableTile";

const items = [
  ["배송은 얼마나 걸리나요?", "보통 주문한 다음 날부터 이틀 안에 도착해요. 제주와 섬 지역은 하루 더 걸릴 수 있어요."],
  ["바꾸거나 돌려보낼 수 있나요?", "받은 날부터 7일 안에 신청하면 돼요."],
  ["영수증은 어디서 보나요?", "주문 내역에서 주문을 누르면 아래쪽에 있어요."],
];

export default function App() {
  return (
    <View style={s.page}>
      {items.map(([q, a]) => (
        <ExpandableTile key={q} title={q}>
          <Text style={s.body}>{a}</Text>
        </ExpandableTile>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  body: { color: "#4E5968", fontSize: 15, lineHeight: 23 },
  page: { backgroundColor: "#F2F4F6", flex: 1, gap: 8, justifyContent: "center", padding: 16 },
});
