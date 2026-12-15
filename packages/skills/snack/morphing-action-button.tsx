// Expo Snack 데모 · morphing-action-button — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MorphingActionButton } from "./tactile/MorphingActionButton";

export default function App() {
  const n = useRef(0);
  return (
    <View style={s.page}>
      <Text style={s.hint}>두 번에 한 번은 실패해요 (흔들림 + mediumImpact)</Text>
      <MorphingActionButton
        label="결제하기"
        doneLabel="결제 완료"
        onPress={() => new Promise<void>((ok, fail) => setTimeout(() => (++n.current % 2 === 0 ? fail(new Error("demo")) : ok()), 1200))}
      />
    </View>
  );
}

const s = StyleSheet.create({
  hint: { color: "#8B95A1", fontSize: 14, marginBottom: 20, textAlign: "center" },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 24 },
});
