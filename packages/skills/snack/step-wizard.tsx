// Expo Snack 데모 · step-wizard — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StepWizard } from "./tactile/StepWizard";

const KINDS = ["커트", "염색", "펌"];
const TIMES = ["오늘 오후 2시", "오늘 오후 4시", "내일 오전 11시"];

function Chips({ list, value, set }: { list: string[]; value: number | null; set: (i: number) => void }) {
  return (
    <View style={s.chips}>
      {list.map((x, i) => (
        <Pressable key={x} onPress={() => set(i)} style={[s.chip, value === i && s.chipOn]} accessibilityState={{ selected: value === i }}>
          <Text style={[s.chipText, value === i && s.chipTextOn]}>{x}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function App() {
  const [kind, setKind] = useState<number | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  return (
    <View style={s.page}>
      <Text style={s.title}>예약하기</Text>
      <View style={s.card}>
        <StepWizard
          steps={[
            { title: "어떤 걸 받으세요?", ready: kind !== null, content: <Chips list={KINDS} value={kind} set={setKind} /> },
            { title: "언제 갈까요?", ready: time !== null, content: <Chips list={TIMES} value={time} set={setTime} /> },
            { title: "이대로 예약할까요?", content: <Text style={s.sum}>{kind !== null && time !== null ? `${KINDS[kind]} · ${TIMES[time]}` : "-"}</Text> },
          ]}
          finish={
            <Pressable style={[s.button, done && { backgroundColor: "#00A661" }]} onPress={() => setDone(true)}>
              <Text style={s.buttonText}>{done ? "예약했어요" : "예약하기"}</Text>
            </Pressable>
          }
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  card: { backgroundColor: "#fff", borderRadius: 24, padding: 20 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: "rgba(0,0,0,0.05)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  chipOn: { backgroundColor: "#3182F6" },
  chipText: { fontSize: 15, fontWeight: "600" },
  chipTextOn: { color: "#fff" },
  sum: { backgroundColor: "rgba(0,0,0,0.04)", borderRadius: 16, fontSize: 15, padding: 16 },
  button: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 14, height: 48, justifyContent: "center" },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
