// Expo Snack 데모 · swipe-action-row — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SwipeActionRow } from "./tactile/SwipeActionRow";

export default function App() {
  const [rows, setRows] = useState(["엄마: 저녁 먹었어?", "팀장님: 내일 회의 10시", "택배: 문 앞에 두었습니다", "지우: 주말에 볼래?"]);
  const remove = (r: string) => setRows((x) => x.filter((y) => y !== r));
  return (
    <GestureHandlerRootView style={s.page}>
      <Text style={s.hint}>왼쪽으로 밀어 보세요 · 끝까지 밀면 삭제</Text>
      {rows.map((r) => (
        <SwipeActionRow
          key={r}
          actions={[
            { label: "삭제", color: "#F04452", onPress: () => remove(r) },
            { label: "보관", color: "#8B95A1", onPress: () => remove(r) },
          ]}
        >
          <View style={s.row}>
            <Text style={s.text}>{r}</Text>
          </View>
        </SwipeActionRow>
      ))}
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  hint: { color: "#8B95A1", fontSize: 14, padding: 20 },
  page: { backgroundColor: "#fff", flex: 1, paddingTop: 80 },
  row: { backgroundColor: "#fff", borderBottomColor: "#F2F4F6", borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 22 },
  text: { color: "#191F28", fontSize: 16 },
});
