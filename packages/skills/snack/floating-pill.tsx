// Expo Snack 데모 · floating-pill — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useEffect, useRef } from "react";
import { Platform, Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { FloatingPillHost, type FloatingPillHandle } from "./tactile/FloatingPill";

const TOP = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24);

export default function App() {
  const pill = useRef<FloatingPillHandle>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const start = () => {
    timers.current.forEach(clearTimeout);
    pill.current?.show({ icon: <Text>🛵</Text>, title: "배달 중", detail: "12분 후 도착", progress: 0.3 });
    timers.current = [
      setTimeout(() => pill.current?.update({ title: "배달 중", detail: "5분 후 도착", progress: 0.7 }), 2000),
      setTimeout(() => pill.current?.complete("도착했어요", "맛있게 드세요!"), 4000),
    ];
  };
  return (
    <FloatingPillHost ref={pill} topInset={TOP}>
      <View style={s.page}>
        <Pressable accessibilityRole="button" onPress={start} style={s.btn}>
          <Text style={s.btnText}>배달 시작</Text>
        </Pressable>
        <Text style={s.hint}>위 알약을 누르면 펼쳐져요</Text>
      </View>
    </FloatingPillHost>
  );
}

const s = StyleSheet.create({
  btn: { backgroundColor: "#00B493", borderRadius: 14, paddingHorizontal: 28, paddingVertical: 16 },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  hint: { color: "#8B95A1", fontSize: 13, marginTop: 16 },
  page: { alignItems: "center", backgroundColor: "#fff", flex: 1, justifyContent: "center" },
});
