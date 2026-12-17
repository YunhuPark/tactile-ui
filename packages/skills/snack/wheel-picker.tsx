// Expo Snack 데모 · wheel-picker — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WheelPicker } from "./tactile/WheelPicker";

const days = ["오늘", "내일", "모레", "3일 뒤", "4일 뒤"];
const hours = ["오전 9시", "오전 10시", "오전 11시", "낮 12시", "오후 1시", "오후 2시", "오후 3시"];

export default function App() {
  const [at, setAt] = useState([0, 3]);
  return (
    <View style={s.page}>
      <Text style={s.title}>
        {days[at[0]]} {hours[at[1]]}
      </Text>
      <WheelPicker columns={[days, hours]} labels={["날짜", "시간"]} initial={[0, 3]} onChange={setAt} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1, gap: 32, justifyContent: "center", padding: 24 },
  title: { color: "#3182F6", fontSize: 24, fontWeight: "700", textAlign: "center" },
});
