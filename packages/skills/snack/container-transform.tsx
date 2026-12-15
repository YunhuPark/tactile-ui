// Expo Snack 데모 · container-transform — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ContainerTransform } from "./tactile/ContainerTransform";

export default function App() {
  return (
    <View style={s.page}>
      <ContainerTransform
        closedRadius={28}
        closedColor="#F2F4F6"
        openColor="#fff"
        renderClosed={(open) => (
          <Pressable accessibilityRole="search" accessibilityLabel="검색" onPress={open} style={s.bar}>
            <Text style={s.placeholder}>🔍 검색어를 입력하세요</Text>
          </Pressable>
        )}
        renderOpen={(close) => (
          <View style={s.open}>
            <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={close} style={s.back}>
              <Text style={s.backText}>‹ 뒤로</Text>
            </Pressable>
            <Text style={s.h}>최근 검색</Text>
            {["스프링 애니메이션", "햅틱 패턴", "바텀 시트"].map((q) => (
              <Text key={q} style={s.item}>
                {q}
              </Text>
            ))}
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  back: { paddingVertical: 12 },
  backText: { color: "#3182F6", fontSize: 17 },
  bar: { height: 56, justifyContent: "center", paddingHorizontal: 20 },
  h: { color: "#191F28", fontSize: 22, fontWeight: "800", marginBottom: 8, marginTop: 12 },
  item: { color: "#191F28", fontSize: 16, paddingVertical: 12 },
  open: { flex: 1, padding: 20, paddingTop: 60 },
  page: { backgroundColor: "#fff", flex: 1, padding: 20, paddingTop: 100 },
  placeholder: { color: "#8B95A1", fontSize: 16 },
});
