// Expo Snack 데모 · double-tap-like — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DoubleTapLike } from "./tactile/DoubleTapLike";

export default function App() {
  const [liked, setLiked] = useState(false);
  return (
    <View style={s.page}>
      <View style={s.photo}>
        <DoubleTapLike liked={liked} onChange={setLiked}>
          <View style={s.sky}>
            <Text style={s.emoji}>🌅</Text>
          </View>
        </DoubleTapLike>
      </View>
      <Text style={s.count}>좋아요 {liked ? 129 : 128}개</Text>
    </View>
  );
}

const s = StyleSheet.create({
  count: { fontSize: 16, fontWeight: "600", padding: 20 },
  emoji: { fontSize: 96 },
  page: { backgroundColor: "#fff", flex: 1, paddingTop: 100 },
  photo: { height: 400 },
  sky: { alignItems: "center", backgroundColor: "#FF8A6B", flex: 1, justifyContent: "center" },
});
