// Expo Snack 데모 · scan-frame — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ScanFrame } from "./tactile/ScanFrame";

export default function App() {
  const [state, setState] = useState<"idle" | "scan" | "found">("idle");
  useEffect(() => {
    if (state !== "scan") return;
    const t = setTimeout(() => setState("found"), 1800);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <View style={s.page}>
      <Text style={s.title}>잎 사진으로 찾기</Text>
      <ScanFrame found={state === "found"} hint={state === "idle" ? "잎을 틀 안에 맞춰 주세요" : "찾는 중…"} foundLabel="몬스테라 같아요" height={320}>
        <View style={s.leaf}>
          <Text style={s.leafText}>🌿</Text>
        </View>
      </ScanFrame>
      <Pressable accessibilityRole="button" onPress={() => setState(state === "found" ? "idle" : "scan")} style={s.button}>
        <Text style={s.buttonText}>{state === "found" ? "다시 찍기" : state === "scan" ? "찾는 중…" : "찍기"}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  leaf: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  leafText: { fontSize: 110, opacity: 0.8 },
  button: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 16 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
