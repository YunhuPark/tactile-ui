// Expo Snack 데모 · reorder-list — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ReorderList, moveItem } from "./tactile/ReorderList";

export default function App() {
  const [rows, setRows] = useState(["물 한 잔 마시기", "책 10쪽 읽기", "30분 걷기", "내일 할 일 적기"]);
  return (
    <View style={s.page}>
      <Text style={s.title}>오늘 할 일</Text>
      <ReorderList
        data={rows}
        keyOf={(r) => r}
        labelOf={(r) => r}
        onReorder={(from, to) => setRows((rs) => moveItem(rs, from, to))}
        renderItem={(r, _i, handle) => (
          <View style={s.row}>
            <Text style={s.label}>{r}</Text>
            {handle}
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: "#191F28", flex: 1, fontSize: 17 },
  page: { backgroundColor: "#F2F4F6", flex: 1, justifyContent: "center", padding: 16 },
  row: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", minHeight: 64, paddingLeft: 20, paddingRight: 8 },
  title: { color: "#191F28", fontSize: 26, fontWeight: "700", marginBottom: 16, marginLeft: 4 },
});
