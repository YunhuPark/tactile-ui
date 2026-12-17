// Expo Snack 데모 · filter-chips — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { FilterChips, FilterFade } from "./tactile/FilterChips";

const places = [
  { name: "모퉁이카페", tags: [0, 2] },
  { name: "한빛서점", tags: [1] },
  { name: "초록공원", tags: [2] },
  { name: "골목빵집", tags: [0] },
];

export default function App() {
  const [on, setOn] = useState<number[]>([]);
  const shown = places.filter((p) => !on.length || on.some((x) => p.tags.includes(x)));
  return (
    <View style={s.page}>
      <FilterChips labels={["먹을거리", "책", "조용한 곳"]} selected={on} onChange={setOn} />
      <FilterFade trigger={on.join()}>
        <View style={s.list}>
          {shown.map((p) => (
            <View key={p.name} style={s.row}>
              <Text style={s.name}>{p.name}</Text>
            </View>
          ))}
        </View>
      </FilterFade>
    </View>
  );
}

const s = StyleSheet.create({
  list: { gap: 8, padding: 16 },
  name: { fontSize: 16, fontWeight: "600" },
  page: { backgroundColor: "#F2F4F6", flex: 1, paddingTop: 100 },
  row: { backgroundColor: "#fff", borderRadius: 20, height: 64, justifyContent: "center", paddingHorizontal: 20 },
});
