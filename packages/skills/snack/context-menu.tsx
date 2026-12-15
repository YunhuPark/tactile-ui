// Expo Snack 데모 · context-menu — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TactileContextMenu } from "./tactile/ContextMenu";

export default function App() {
  const [msgs, setMsgs] = useState(["오늘 저녁 7시 어때?", "좋아! 어디서 볼까?", "강남역 11번 출구"]);
  const [note, setNote] = useState("말풍선을 길게 눌러 보세요");
  return (
    <View style={s.page}>
      <Text style={s.hint}>{note}</Text>
      {msgs.map((m) => (
        <View key={m} style={s.wrap}>
          <TactileContextMenu
            borderRadius={18}
            actions={[
              { label: "답장", onPress: () => setNote(`"${m}"에 답장`) },
              { label: "삭제", destructive: true, onPress: () => setMsgs((x) => x.filter((y) => y !== m)) },
            ]}
          >
            <View style={s.bubble}>
              <Text style={s.text}>{m}</Text>
            </View>
          </TactileContextMenu>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  bubble: { backgroundColor: "#F2F4F6", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  hint: { color: "#8B95A1", fontSize: 14, marginBottom: 20 },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 20 },
  text: { color: "#191F28", fontSize: 16 },
  wrap: { alignSelf: "flex-start", marginBottom: 10 },
});
