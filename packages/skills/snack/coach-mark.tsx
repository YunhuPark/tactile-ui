// Expo Snack 데모 · coach-mark — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CoachMarkHost } from "./tactile/CoachMark";

export default function App() {
  const [show, setShow] = useState(true);
  const search = useRef<View>(null);
  const add = useRef<View>(null);
  return (
    <CoachMarkHost
      visible={show}
      onDone={() => setShow(false)}
      steps={[
        { target: search, title: "찾을 게 있나요?", text: "이름이나 재료로 바로 찾을 수 있어요." },
        { target: add, title: "내 요리 적기", text: "나만의 방법을 적어 두고 다시 꺼내 보세요." },
      ]}
    >
      <View style={s.page}>
        <View ref={search} collapsable={false} style={s.search}>
          <Text style={s.hint}>요리 찾기</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => setShow(true)} style={s.again}>
          <Text style={s.link}>안내 다시 보기</Text>
        </Pressable>
        <View ref={add} collapsable={false} style={s.add}>
          <Text style={s.plus}>+</Text>
        </View>
      </View>
    </CoachMarkHost>
  );
}

const s = StyleSheet.create({
  add: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 28, bottom: 48, height: 56, justifyContent: "center", position: "absolute", right: 24, width: 56 },
  again: { alignItems: "center", height: 48, justifyContent: "center", marginTop: 24 },
  hint: { color: "#8B95A1", fontSize: 15 },
  link: { color: "#3182F6", fontSize: 15, fontWeight: "600" },
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 100 },
  plus: { color: "#fff", fontSize: 28 },
  search: { backgroundColor: "#fff", borderRadius: 16, height: 52, justifyContent: "center", paddingHorizontal: 18 },
});
