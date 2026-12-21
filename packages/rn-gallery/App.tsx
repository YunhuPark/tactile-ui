import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SCREENS } from "./tactile/gallery";

/** 분야별 첫 화면을 골라 띄운다. 폰 브라우저에서 손짓을 직접 시험하는 용도 */
export default function App() {
  const [open, setOpen] = useState<number | null>(null);
  if (open !== null) {
    const Screen = SCREENS[open].App;
    return (
      <View style={s.fill}>
        <Screen key={open} topInset={8} bottomInset={0} />
        <Pressable onPress={() => setOpen(null)} style={s.back} accessibilityRole="button">
          <Text style={s.backText}>목록</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <ScrollView style={s.fill} contentContainerStyle={s.list}>
      <Text style={s.title}>RN · 분야 {SCREENS.length}개</Text>
      {SCREENS.map((x, i) => (
        <Pressable key={x.name} onPress={() => setOpen(i)} style={s.row} accessibilityRole="button">
          <Text style={s.rowText}>{x.name}</Text>
          <Text style={s.chev}>›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#fff" },
  list: { paddingTop: 24, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "800", paddingHorizontal: 20, paddingBottom: 12, color: "#191F28" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#E5E8EB" },
  rowText: { flex: 1, fontSize: 16, color: "#191F28" },
  chev: { fontSize: 20, color: "#B0B8C1" },
  back: { position: "absolute", right: 10, bottom: 96, backgroundColor: "rgba(0,0,0,.55)", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  backText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
