// Expo Snack 데모 · haptic-slider — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { HapticSlider, HapticStepper } from "./tactile/HapticSlider";

export default function App() {
  const [amount, setAmount] = useState(30000);
  const [count, setCount] = useState(2);
  return (
    <View style={s.page}>
      <Text style={s.label}>충전 금액</Text>
      <HapticSlider
        value={amount}
        onValueChange={setAmount}
        min={0}
        max={100000}
        step={5000}
        format={(v) => `${v.toLocaleString("ko-KR")}원`}
        accessibilityLabel="충전 금액"
      />
      <Text style={s.value}>{amount.toLocaleString("ko-KR")}원</Text>
      <Text style={[s.label, { marginTop: 40 }]}>수량</Text>
      <HapticStepper value={count} onValueChange={setCount} min={1} max={10} accessibilityLabel="수량" />
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: "#8B95A1", fontSize: 15, marginBottom: 12 },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 24 },
  value: { color: "#191F28", fontSize: 28, fontWeight: "800", marginTop: 16 },
});
