// Expo Snack 데모 · confetti-burst — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ConfettiBurst, type ConfettiBurstHandle } from "./tactile/ConfettiBurst";

export default function App() {
  const c = useRef<ConfettiBurstHandle>(null);
  return (
    <ConfettiBurst ref={c}>
      <View style={s.page}>
        <Text style={s.title}>목표 달성!</Text>
        <Pressable accessibilityRole="button" onPress={() => c.current?.burst()} style={s.btn}>
          <Text style={s.btnText}>축하하기 🎉</Text>
        </Pressable>
      </View>
    </ConfettiBurst>
  );
}

const s = StyleSheet.create({
  btn: { backgroundColor: "#3182F6", borderRadius: 14, paddingHorizontal: 28, paddingVertical: 16 },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  page: { alignItems: "center", backgroundColor: "#fff", flex: 1, gap: 24, justifyContent: "center" },
  title: { color: "#191F28", fontSize: 28, fontWeight: "800" },
});
