// Expo Snack 데모 · stacked-card-modal — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StackedCardScope, useStackedCardModal } from "./tactile/StackedCardModal";

function Home() {
  const modal = useStackedCardModal();
  return (
    <View style={s.page}>
      <Text style={s.h}>내 프로필</Text>
      <Pressable
        accessibilityRole="button"
        style={s.btn}
        onPress={() =>
          modal.open((close) => (
            <View style={s.sheet}>
              <Text style={s.h}>프로필 수정</Text>
              <Text style={s.body}>손잡이를 아래로 끌어 닫아 보세요. 뒤 화면이 함께 돌아와요.</Text>
              <Pressable accessibilityRole="button" style={s.btn} onPress={close}>
                <Text style={s.btnText}>완료</Text>
              </Pressable>
            </View>
          ))
        }
      >
        <Text style={s.btnText}>프로필 수정</Text>
      </Pressable>
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#000" }}>
      <StackedCardScope>
        <Home />
      </StackedCardScope>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  body: { color: "#4E5968", fontSize: 15, lineHeight: 22, marginVertical: 12 },
  btn: { alignItems: "center", backgroundColor: "#3182F6", borderRadius: 14, marginTop: 20, paddingVertical: 16 },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  h: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  page: { backgroundColor: "#fff", flex: 1, padding: 24, paddingTop: 100 },
  sheet: { padding: 24 },
});
