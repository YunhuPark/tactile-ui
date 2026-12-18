// Expo Snack 데모 · streaming-text — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StreamingText } from "./tactile/StreamingText";

const ANSWER = "좋아요. 이번 주 일정을 세 줄로 정리했어요. 월요일엔 발표 준비, 수요일엔 팀 점심, 금요일엔 보고서 마감이 있어요.";

export default function App() {
  const [k, setK] = useState(0);
  return (
    <View style={s.page}>
      <Text style={s.title}>물어보기</Text>
      <View style={s.me}>
        <Text style={s.meText}>이번 주 일정 정리해 줘</Text>
      </View>
      <View style={s.bot}>
        <StreamingText key={k} text={ANSWER} style={s.botText} />
      </View>
      <Pressable accessibilityRole="button" onPress={() => setK((x) => x + 1)} style={s.button}>
        <Text style={s.buttonText}>다시 쓰기</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, gap: 12, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 4 },
  me: { alignSelf: "flex-end", backgroundColor: "#3182F6", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12 },
  meText: { color: "#fff", fontSize: 15 },
  bot: { backgroundColor: "#fff", borderRadius: 20, minHeight: 132, paddingHorizontal: 16, paddingVertical: 12 },
  botText: { fontSize: 15, lineHeight: 24 },
  button: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 14, height: 48, justifyContent: "center" },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
