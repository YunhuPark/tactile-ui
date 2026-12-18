// Expo Snack 데모 · hold-compare — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { HoldCompare } from "./tactile/HoldCompare";

export default function App() {
  return (
    <View style={s.page}>
      <Text style={s.title}>보정한 사진</Text>
      <HoldCompare
        label="보정한 사진"
        height={340}
        before={<View style={[s.fill, { backgroundColor: "#7A838C" }]} />}
        after={<View style={[s.fill, { backgroundColor: "#E8577A" }]} />}
      />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  fill: { ...StyleSheet.absoluteFillObject },
});
