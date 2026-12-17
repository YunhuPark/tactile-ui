// Expo Snack 데모 · onboarding-intro — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { OnboardingIntro } from "./tactile/OnboardingIntro";

const art = (emoji: string, backgroundColor: string) => (
  <View style={[s.art, { backgroundColor }]}>
    <Text style={s.emoji}>{emoji}</Text>
  </View>
);

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <View style={s.page}>
      <Text style={s.title}>반가워요!</Text>
      <Pressable accessibilityRole="button" onPress={() => setShow(true)} style={s.again}>
        <Text style={s.link}>소개 다시 보기</Text>
      </Pressable>
      {show && (
        <OnboardingIntro
          onDone={() => setShow(false)}
          pages={[
            { art: art("🌱", "#D3F9D8"), title: "하루 한 줄이면 충분해요", text: "오늘 기분만 남겨 보세요." },
            { art: art("📅", "#D0EBFF"), title: "지난 날이 한눈에", text: "그날의 마음을 다시 꺼내 볼 수 있어요." },
            { art: art("🔒", "#E5DBFF"), title: "나만 볼 수 있어요", text: "적은 글은 이 휴대폰 안에만 남아요." },
          ]}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  again: { height: 48, justifyContent: "center" },
  art: { alignItems: "center", borderRadius: 72, height: 220, justifyContent: "center", width: 220 },
  emoji: { fontSize: 96 },
  link: { color: "#3182F6", fontSize: 15, fontWeight: "600" },
  page: { alignItems: "center", backgroundColor: "#fff", flex: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "700" },
});
