import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SCREENS } from "./tactile/gallery";

/** 분야별 첫 화면을 골라 띄운다. 폰 브라우저에서 손짓을 직접 시험하는 용도 */
export default function App() {
  const [open, setOpen] = useState<number | null>(null);
  const Screen = open === null ? null : SCREENS[open].App;
  // 목록은 숨겨 둔 채 살려 두어, 돌아오면 보던 자리 그대로다.
  return (
    <View style={s.fill}>
      <ScrollView style={[s.fill, open !== null && s.hidden]} contentContainerStyle={s.list}>
        <Text style={s.title}>RN · 분야 {SCREENS.length}개</Text>
        {SCREENS.map((x, i) => (
          <Pressable key={x.name} onPress={() => setOpen(i)} style={s.row} accessibilityRole="button">
            <Text style={s.rowText}>{x.name}</Text>
            <Text style={s.chev}>›</Text>
          </Pressable>
        ))}
      </ScrollView>
      {Screen && open !== null && (
        <View style={s.fill}>
          <Pressable onPress={() => setOpen(null)} style={s.bar} accessibilityRole="button">
            <Text style={s.barText}>‹ 목록 · {SCREENS[open].name}</Text>
          </Pressable>
          <View style={s.fill}>
            <Screen key={open} topInset={0} bottomInset={0} />
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#fff" },
  list: { paddingTop: 24, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "800", paddingHorizontal: 20, paddingBottom: 12, color: "#191F28" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#E5E8EB" },
  rowText: { flex: 1, fontSize: 16, color: "#191F28" },
  chev: { fontSize: 20, color: "#B0B8C1" },
  hidden: { display: "none" },
  bar: { height: 34, justifyContent: "center", paddingHorizontal: 14, backgroundColor: "#F2F4F6" },
  barText: { color: "#4E5968", fontSize: 13, fontWeight: "700" },
});
