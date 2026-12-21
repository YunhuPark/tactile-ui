// Tactile · Sticky Section & Tab Sync (스크롤과 맞물리는 고정 탭)
// React Native 0.76+ (Expo SDK 52+) · react-native-reanimated (3.16+ / 4, 검증 4.1) + expo-haptics
// MOBILE_ANTI_SLOP 규칙 1·3 — 탭 바가 위에 붙어 있고, 스크롤하면 지금 보이는 섹션의 탭으로 밑줄이
// 스프링처럼 미끄러진다(selectionClick). 탭을 누르면 그 섹션으로 부드럽게 스크롤(도중 섹션에선 햅틱 없음).
// 탭 줄도 따라 움직여 선택된 탭이 늘 보인다. 스크린리더는 탭마다 selected 상태를 읽는다.
//
// <StickyTabSync
//   header={<StoreHeader />}
//   sections={[{ key: "menu", title: "메뉴", content: <Menu /> }, { key: "review", title: "리뷰", content: <Reviews /> }]}
// />
import * as Haptics from "expo-haptics";
import { useRef, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";

export type TabSection = { key: string; title: string; content: ReactNode };

export type StickyTabSyncProps = {
  sections: TabSection[];
  /** 탭 바 위에 있다가 스크롤되어 사라지는 영역 (가게 정보 등) */
  header?: ReactNode;
  color?: string;
  backgroundColor?: string;
  tabHeight?: number;
  onSectionChange?: (index: number) => void;
  spring?: { stiffness: number; damping: number; mass?: number };
};

export function StickyTabSync({
  sections,
  header,
  color = "#191F28",
  backgroundColor = "#fff",
  tabHeight = 48,
  onSectionChange,
  spring = { stiffness: 320, damping: 30, mass: 1 },
}: StickyTabSyncProps) {
  const reduce = useReducedMotion();
  const scroll = useRef<Animated.ScrollView>(null);
  const tabScroll = useRef<ScrollView>(null);
  const [active, setActive] = useState(0);

  // 섹션 시작 위치(스크롤 좌표) — 스크롤 핸들러가 UI 스레드에서 읽는다.
  const starts = useSharedValue<number[]>(sections.map(() => Number.MAX_SAFE_INTEGER));
  const current = useSharedValue(0);
  // 탭을 눌러 이동하는 동안에는 지나가는 섹션마다 햅틱을 내지 않는다(-1 = 잠금 없음).
  const lock = useSharedValue(-1);
  const tabs = useRef<{ x: number; w: number }[]>([]);
  const ix = useSharedValue(0);
  const iw = useSharedValue(0);

  const moveIndicator = (i: number) => {
    const t = tabs.current[i];
    if (!t) return;
    ix.value = reduce ? t.x : withSpring(t.x, spring);
    iw.value = reduce ? t.w : withSpring(t.w, spring);
    tabScroll.current?.scrollTo({ x: Math.max(0, t.x - 24), animated: !reduce });
  };

  const select = (i: number, haptic: boolean) => {
    setActive(i);
    moveIndicator(i);
    if (haptic) Haptics.selectionAsync();
    onSectionChange?.(i);
  };

  const onScroll = useAnimatedScrollHandler((e) => {
    // 탭 바 바로 아래에 걸친 섹션이 현재 섹션
    const probe = e.contentOffset.y + 1;
    let i = 0;
    for (let k = 0; k < starts.value.length; k++) if (starts.value[k] <= probe) i = k;
    if (lock.value !== -1) {
      if (i !== lock.value) return;
      lock.value = -1;
    }
    if (i !== current.value) {
      current.value = i;
      runOnJS(select)(i, true);
    }
  });

  const jump = (i: number) => {
    if (i === current.value) return;
    current.value = i;
    lock.value = i;
    select(i, true);
    scroll.current?.scrollTo({ y: starts.value[i], animated: !reduce });
  };

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: ix.value + 10 }], width: Math.max(0, iw.value - 20) }));

  return (
    <Animated.ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16} stickyHeaderIndices={[header ? 1 : 0]} style={{ backgroundColor }}>
      {header ? <View>{header}</View> : null}

      <View style={[styles.tabBar, { height: tabHeight, backgroundColor }]}>
        <ScrollView ref={tabScroll} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={styles.tabs}>
          {sections.map((s, i) => (
            <Pressable
              key={s.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === active }}
              onPress={() => jump(i)}
              onLayout={(e: LayoutChangeEvent) => {
                const { x, width } = e.nativeEvent.layout;
                tabs.current[i] = { x, w: width };
                if (i === active) {
                  ix.value = x;
                  iw.value = width;
                }
              }}
              style={[styles.tab, { height: tabHeight }]}
            >
              <Text style={[styles.tabText, { color: i === active ? color : "#8B95A1" }]}>{s.title}</Text>
            </Pressable>
          ))}
          <Animated.View style={[styles.indicator, { backgroundColor: color }, indicator]} />
        </ScrollView>
        <View style={styles.line} />
      </View>

      {sections.map((s, i) => (
        <View
          key={s.key}
          onLayout={(e: LayoutChangeEvent) => {
            // 섹션 맨 위가 탭 바 바로 아래에 오도록 탭 바 높이만큼 뺀다.
            const next = starts.value.slice();
            next[i] = e.nativeEvent.layout.y - tabHeight;
            starts.value = next;
          }}
        >
          {s.content}
        </View>
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  tabBar: { justifyContent: "center" },
  tabs: { paddingHorizontal: 8 },
  tab: { paddingHorizontal: 14, justifyContent: "center" },
  tabText: { fontSize: 15, fontWeight: "700" },
  indicator: { position: "absolute", left: 0, bottom: 0, height: 3, borderRadius: 1.5 },
  line: { position: "absolute", left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: "#E5E8EB" },
});
