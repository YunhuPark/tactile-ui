// Expo Snack 데모 · undo-snackbar — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { UndoSnackbarHost, type UndoSnackbarHandle } from "./tactile/UndoSnackbar";

export default function App() {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [rows, setRows] = useState(["장보기 목록", "여행 준비물", "읽을 책", "선물 아이디어"]);
  const remove = (row: string) => {
    const at = rows.indexOf(row);
    setRows((rs) => rs.filter((r) => r !== row));
    undo.current?.show(`'${row}'을 지웠어요`, () => setRows((rs) => [...rs.slice(0, at), row, ...rs.slice(at)]));
  };
  return (
    <UndoSnackbarHost ref={undo} bottom={40}>
      <View style={s.page}>
        {rows.map((r) => (
          <View key={r} style={s.row}>
            <Text style={s.label}>{r}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`${r} 지우기`} onPress={() => remove(r)} style={s.button}>
              <Text style={s.remove}>지우기</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </UndoSnackbarHost>
  );
}

const s = StyleSheet.create({
  button: { justifyContent: "center", minHeight: 48, paddingHorizontal: 12 },
  label: { color: "#191F28", flex: 1, fontSize: 17 },
  page: { backgroundColor: "#F2F4F6", flex: 1, gap: 8, justifyContent: "center", padding: 16 },
  remove: { color: "#F04452", fontSize: 15, fontWeight: "600" },
  row: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", minHeight: 64, paddingLeft: 20, paddingRight: 8 },
});
