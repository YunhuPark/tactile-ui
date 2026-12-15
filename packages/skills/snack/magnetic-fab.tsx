// Expo Snack 데모 · magnetic-fab — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { MagneticFab } from "./tactile/MagneticFab";

export default function App() {
  const [n, setN] = useState(0);
  return (
    <GestureHandlerRootView style={s.page}>
      <View style={s.center}>
        <Text style={s.text}>버튼을 끌어다 던져 보세요</Text>
        <Text style={s.hint}>새 글 {n}개</Text>
      </View>
      <MagneticFab onPress={() => setN((x) => x + 1)} accessibilityLabel="새 글">
        <Text style={s.icon}>✎</Text>
      </MagneticFab>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  center: { alignItems: "center", flex: 1, justifyContent: "center" },
  hint: { color: "#8B95A1", fontSize: 14, marginTop: 8 },
  icon: { color: "#fff", fontSize: 24 },
  page: { backgroundColor: "#fff", flex: 1 },
  text: { color: "#191F28", fontSize: 17 },
});
