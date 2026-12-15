// Expo Snack 데모 · pinch-zoom — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PinchZoom } from "./tactile/PinchZoom";

export default function App() {
  return (
    <GestureHandlerRootView style={s.page}>
      <View style={s.frame}>
        <PinchZoom accessibilityLabel="상품 사진" style={{ flex: 1 }}>
          <View style={s.photo}>
            <Text style={s.emoji}>📷</Text>
            <Text style={s.small}>두 손가락으로 벌리거나 두 번 눌러 보세요</Text>
          </View>
        </PinchZoom>
      </View>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  emoji: { fontSize: 140 },
  frame: { aspectRatio: 1, overflow: "hidden", width: "100%" },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center" },
  photo: { alignItems: "center", backgroundColor: "#E8EEFF", flex: 1, justifyContent: "center" },
  small: { color: "#4E5968", fontSize: 11, marginTop: 8 },
});
