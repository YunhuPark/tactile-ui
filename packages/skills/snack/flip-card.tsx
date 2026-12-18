// Expo Snack 데모 · flip-card — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { FlipCard } from "./tactile/FlipCard";

export default function App() {
  return (
    <View style={s.page}>
      <Text style={s.title}>오늘의 카드</Text>
      <FlipCard
        label="오늘의 카드"
        height={300}
        front={
          <View style={[s.face, s.front]}>
            <Text style={s.star}>✦</Text>
            <Text style={s.frontText}>눌러서 뒤집기</Text>
          </View>
        }
        back={
          <View style={[s.face, s.back]}>
            <Text style={s.small}>오늘의 한 줄</Text>
            <Text style={s.big}>작은 행운이 찾아와요</Text>
          </View>
        }
      />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  face: { borderRadius: 24, flex: 1, justifyContent: "center", padding: 24 },
  front: { alignItems: "center", backgroundColor: "#3182F6" },
  star: { color: "#fff", fontSize: 40 },
  frontText: { color: "#fff", fontSize: 17, fontWeight: "700", marginTop: 8 },
  back: { backgroundColor: "#fff" },
  small: { color: "rgba(0,0,0,0.45)", fontSize: 14 },
  big: { fontSize: 24, fontWeight: "800", marginTop: 8 },
});
