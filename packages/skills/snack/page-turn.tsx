// Expo Snack 데모 · page-turn — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { PageTurn } from "./tactile/PageTurn";

const BOOK = [
  "아침마다 같은 길을 걸었다. 다른 것은 날씨와 내 마음뿐이었는데, 그 둘이 모든 것을 바꾸어 놓곤 했다.",
  "모퉁이 빵집은 늘 같은 시간에 문을 열었다. 나는 그 냄새로 하루가 시작되었다는 것을 알았다.",
  "어느 날 빵집 앞에 작은 의자가 하나 놓였다. 누가 앉으라고 둔 것인지는 끝내 알 수 없었다.",
];

export default function App() {
  return (
    <View style={s.page}>
      <Text style={s.title}>읽던 책</Text>
      <PageTurn pages={BOOK} height={360} label="아침 산책" />
    </View>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, padding: 20, paddingTop: 80 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
});
