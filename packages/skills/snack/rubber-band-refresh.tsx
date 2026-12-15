// Expo Snack 데모 · rubber-band-refresh — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { RubberBandScrollView } from "./tactile/RubberBandRefresh";

export default function App() {
  const [n, setN] = useState(1);
  const refresh = () =>
    new Promise<void>((r) =>
      setTimeout(() => {
        setN((x) => x + 1);
        r();
      }, 1200),
    );
  return (
    <GestureHandlerRootView style={s.page}>
      <RubberBandScrollView onRefresh={refresh}>
        <Text style={s.hint}>맨 위에서 아래로 당겨 보세요 · 새로고침 {n}번째</Text>
        {Array.from({ length: 15 }, (_, i) => (
          <View key={i} style={s.row}>
            <Text style={s.text}>
              소식 {n}-{i + 1}
            </Text>
          </View>
        ))}
      </RubberBandScrollView>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  hint: { color: "#8B95A1", fontSize: 14, padding: 20 },
  page: { backgroundColor: "#fff", flex: 1, paddingTop: 60 },
  row: { borderBottomColor: "#F2F4F6", borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 20 },
  text: { color: "#191F28", fontSize: 16 },
});
