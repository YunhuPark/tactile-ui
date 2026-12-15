// Tactile Starter Kit · Health & Habit Tracker
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (차트·SVG 라이브러리 없음)
// 조립: Sticky Tab Sync(걸음·수면·습관 탭) + Scrubbing Chart(주간 그래프)
//       + Spring Toggle(습관 체크리스트) + 오늘 습관을 모두 지키면 링이 차오르는 축하(heavyImpact)
// 페르소나: Fluid & Editorial (180/24) — 숫자와 링이 부드럽게 흐른다.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// 사용법: npx tactile-ui add health-habit  (구성 템플릿 3개가 함께 복사된다)
//   <HealthDashboard steps={steps} sleep={sleep} habits={habits} onHabitChanged={api.saveHabit} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import { ScrubbingChart, type ChartPoint } from "./ScrubbingChart";
import { SpringToggle } from "./SpringToggle";
import { StickyTabSync } from "./StickyTabSync";

export const HEALTH_BRAND = "#12B886";
const FLUID = { stiffness: 180, damping: 24 };

export type Habit = { id: string; label: string; emoji: string };

export const demoSteps: ChartPoint[] = [
  { label: "월", value: 6420 },
  { label: "화", value: 8120 },
  { label: "수", value: 5310 },
  { label: "목", value: 10250 },
  { label: "금", value: 7480 },
  { label: "토", value: 12890 },
  { label: "일", value: 9030 },
];
export const demoSleep: ChartPoint[] = [
  { label: "월", value: 6.5 },
  { label: "화", value: 7.2 },
  { label: "수", value: 5.8 },
  { label: "목", value: 7.9 },
  { label: "금", value: 6.1 },
  { label: "토", value: 8.4 },
  { label: "일", value: 7.6 },
];
export const demoHabits: Habit[] = [
  { id: "water", label: "물 8잔 마시기", emoji: "💧" },
  { id: "stretch", label: "아침 스트레칭 10분", emoji: "🧘" },
  { id: "walk", label: "점심 산책", emoji: "🚶" },
  { id: "vitamin", label: "비타민 챙기기", emoji: "💊" },
  { id: "phone", label: "자기 전 휴대폰 내려놓기", emoji: "📵" },
];

const comma = (v: number) => Math.round(v).toLocaleString("ko-KR");
const hours = (v: number) => {
  const h = Math.floor(v);
  const m = Math.round((v - h) * 60);
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
};

export type HealthDashboardProps = {
  steps: ChartPoint[];
  sleep: ChartPoint[];
  habits: Habit[];
  initialDone?: string[];
  onHabitChanged?: (h: Habit, done: boolean) => void;
  stepGoal?: number;
  topInset?: number;
};

export function HealthDashboard({ steps, sleep, habits, initialDone = [], onHabitChanged, stepGoal = 10000, topInset = 0 }: HealthDashboardProps) {
  const [done, setDone] = useState<Set<string>>(() => new Set(initialDone));
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [sleepIndex, setSleepIndex] = useState<number | null>(null);
  const allDone = habits.length > 0 && done.size === habits.length;

  const toggle = (h: Habit, v: boolean) => {
    const next = new Set(done);
    if (v) next.add(h.id);
    else next.delete(h.id);
    setDone(next);
    onHabitChanged?.(h, v);
    // 토글 자체는 SpringToggle 이 진동한다. 마지막 하나를 채운 순간만 크게.
    if (habits.length > 0 && next.size === habits.length && !allDone) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      AccessibilityInfo.announceForAccessibility("오늘 습관을 모두 지켰어요");
    }
  };

  const step = stepIndex == null ? steps[steps.length - 1] : steps[stepIndex];
  const night = sleepIndex == null ? sleep[sleep.length - 1] : sleep[sleepIndex];

  return (
    <StickyTabSync
      color={HEALTH_BRAND}
      backgroundColor="#F7F8FA"
      spring={FLUID}
      header={
        <View style={[styles.header, { paddingTop: topInset + 12 }]}>
          <View style={styles.fill}>
            <Text style={styles.h1} accessibilityRole="header">
              요약
            </Text>
            <Text style={styles.muted}>이번 주 기록</Text>
          </View>
          <HabitRing done={done.size} total={habits.length} />
        </View>
      }
      sections={[
        {
          key: "steps",
          title: "걸음",
          content: (
            <Card
              title={stepIndex == null ? "오늘 걸음" : `${step.label}요일 걸음`}
              value={`${comma(step.value)}걸음`}
              caption={step.value >= stepGoal ? "목표 달성 🎉" : `목표까지 ${comma(stepGoal - step.value)}걸음`}
            >
              <ScrubbingChart points={steps} color={HEALTH_BRAND} height={180} format={(v) => `${comma(v)}걸음`} accessibilityLabel="이번 주 걸음 수" onScrub={setStepIndex} />
            </Card>
          ),
        },
        {
          key: "sleep",
          title: "수면",
          content: (
            <Card title={sleepIndex == null ? "지난밤 수면" : `${night.label}요일 수면`} value={hours(night.value)} caption={night.value >= 7 ? "충분히 잤어요" : "조금 부족해요"}>
              <ScrubbingChart points={sleep} color="#7C5CFF" height={180} format={hours} accessibilityLabel="이번 주 수면 시간" onScrub={setSleepIndex} />
            </Card>
          ),
        },
        {
          key: "habits",
          title: "습관",
          content: (
            <Card
              title="오늘의 습관"
              value={`${done.size} / ${habits.length}`}
              caption={allDone ? "오늘 습관을 모두 지켰어요 🎉" : `남은 습관 ${habits.length - done.size}개`}
              liveCaption
            >
              {habits.map((h) => {
                const on = done.has(h.id);
                return (
                  <View key={h.id} style={styles.habit}>
                    <Text style={styles.habitEmoji}>{h.emoji}</Text>
                    <Text style={[styles.habitText, on && styles.habitDone]}>{h.label}</Text>
                    <SpringToggle value={on} activeColor={HEALTH_BRAND} accessibilityLabel={h.label} onValueChange={(v) => toggle(h, v)} />
                  </View>
                );
              })}
            </Card>
          ),
        },
      ]}
    />
  );
}

function Card({ title, value, caption, children, liveCaption = false }: { title: string; value: string; caption: string; children: ReactNode; liveCaption?: boolean }) {
  return (
    <View style={styles.card}>
      <Text style={styles.muted}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.caption} accessibilityLiveRegion={liveCaption ? "polite" : "none"}>
        {caption}
      </Text>
      <View style={{ height: 14 }} />
      {children}
    </View>
  );
}

/**
 * 습관 완료율 링 (SVG 없이): 습관 수만큼 원을 따라 놓인 칸이 Fluid 스프링으로 차오르고,
 * 모두 채우면 링 전체가 한 번 통통 커진다.
 */
function HabitRing({ done, total }: { done: number; total: number }) {
  const SIZE = 64;
  const fill = useRef(new Animated.Value(total ? done / total : 0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const reduce = useRef(false);
  const prevAll = useRef(total > 0 && done === total);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r));
  }, []);
  useEffect(() => {
    const ratio = total ? done / total : 0;
    if (reduce.current) fill.setValue(ratio);
    else Animated.spring(fill, { toValue: ratio, ...FLUID, mass: 1, useNativeDriver: false }).start();
    const all = total > 0 && done === total;
    if (all && !prevAll.current && !reduce.current) {
      pop.setValue(1.15);
      Animated.spring(pop, { toValue: 1, ...FLUID, mass: 1, useNativeDriver: true }).start();
    }
    prevAll.current = all;
  }, [done, total, fill, pop]);

  const segs = Math.max(total, 1);
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`오늘 습관 ${total}개 중 ${done}개 완료`}
      style={{ width: SIZE, height: SIZE, transform: [{ scale: pop }] }}
    >
      {Array.from({ length: segs }, (_, i) => {
        const angle = (i / segs) * 360;
        return (
          <View key={i} style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${angle}deg` }] }]}>
            <Animated.View
              style={[
                styles.seg,
                {
                  left: SIZE / 2 - 4,
                  backgroundColor: fill.interpolate({
                    inputRange: [i / segs, (i + 1) / segs],
                    outputRange: ["rgba(18,184,134,0.15)", HEALTH_BRAND],
                    extrapolate: "clamp",
                  }),
                },
              ]}
            />
          </View>
        );
      })}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.ringText}>{total === 0 ? "-" : `${Math.round((done / total) * 100)}%`}</Text>
      </View>
    </Animated.View>
  );
}

/** 데모 앱 */
export function HealthHabitApp({ topInset = 0 }: { topInset?: number }) {
  return <HealthDashboard topInset={topInset} steps={demoSteps} sleep={demoSleep} habits={demoHabits} initialDone={["water"]} />;
}

const styles = StyleSheet.create({
  caption: { color: HEALTH_BRAND, fontSize: 14, fontWeight: "600" },
  card: { backgroundColor: "#fff", borderRadius: 24, marginBottom: 4, marginHorizontal: 16, marginTop: 12, paddingBottom: 16, paddingHorizontal: 20, paddingTop: 18 },
  center: { alignItems: "center", justifyContent: "center" },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 28, fontWeight: "800" },
  habit: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  habitDone: { color: "#8B95A1", textDecorationLine: "line-through" },
  habitEmoji: { fontSize: 22 },
  habitText: { color: "#191F28", flex: 1, fontSize: 16 },
  header: { alignItems: "center", flexDirection: "row", paddingBottom: 8, paddingHorizontal: 20 },
  muted: { color: "#8B95A1", fontSize: 14, marginTop: 2 },
  ringText: { color: "#191F28", fontSize: 14, fontWeight: "800" },
  seg: { borderRadius: 4, height: 14, position: "absolute", top: 1, width: 8 },
  value: { color: "#191F28", fontSize: 30, fontVariant: ["tabular-nums"], fontWeight: "800", marginTop: 2 },
});
