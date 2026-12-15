// Expo Snack 데모 · skeleton-shimmer — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Shimmer, SkeletonBox, SkeletonSwitcher, SkeletonText } from "./tactile/SkeletonShimmer";

export default function App() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <View style={s.page}>
      <SkeletonSwitcher
        loading={loading}
        skeleton={
          <Shimmer>
            <SkeletonBox height={160} radius={20} />
            <View style={{ height: 16 }} />
            <SkeletonText lines={3} />
          </Shimmer>
        }
      >
        <View>
          <View style={s.hero} />
          <Text style={s.title}>오늘의 추천 산책길</Text>
          <Text style={s.body}>한강을 따라 40분, 노을이 가장 예쁜 시간은 오후 6시 20분이에요.</Text>
        </View>
      </SkeletonSwitcher>
      <Pressable accessibilityRole="button" onPress={() => setLoading(true)} style={s.btn}>
        <Text style={s.btnText}>다시 불러오기</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  body: { color: "#4E5968", fontSize: 15, lineHeight: 22, marginTop: 6 },
  btn: { alignSelf: "center", marginTop: 40, padding: 12 },
  btnText: { color: "#3182F6", fontSize: 16, fontWeight: "700" },
  hero: { backgroundColor: "#FFB36B", borderRadius: 20, height: 160, marginBottom: 16 },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "center", padding: 20 },
  title: { color: "#191F28", fontSize: 20, fontWeight: "800" },
});
