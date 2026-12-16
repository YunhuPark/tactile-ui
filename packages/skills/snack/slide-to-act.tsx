// Expo Snack 데모 · slide-to-act — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { SlideToAct } from "./tactile/SlideToAct";

export default function App() {
  return (
    <View style={s.page}>
      <Text style={s.title}>김하늘님에게{"\n"}50,000원 보낼게요</Text>
      <SlideToAct label="밀어서 송금하기" doneLabel="송금 완료" onComplete={() => new Promise<void>((r) => setTimeout(r, 1200))} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1, padding: 24, paddingBottom: 56 },
  title: { color: "#191F28", flex: 1, fontSize: 26, fontWeight: "800", marginTop: 120 },
});
