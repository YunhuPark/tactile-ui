// Tactile Starter Kit · Social & Discovery Deck
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
// 조립: Swipe Card Deck(좋아요·패스) + Confetti Burst(서로 좋아요 매칭 축하)
//       + Long-Press Context Menu(매칭 목록에서 메시지·매칭 취소)
// 페르소나: Bouncy & Playful (400/18) — 매칭 배너가 통통 튀며 들어온다.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// 사용법: npx tactile-ui add social-discovery  (구성 템플릿 3개가 함께 복사된다)
//   <SocialDiscoveryScreen profiles={profiles} onLike={async (p) => (await api.like(p.id)).matched} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ConfettiBurst, type ConfettiBurstHandle } from "./ConfettiBurst";
import { TactileContextMenu } from "./ContextMenu";
import { SwipeCardDeck, type SwipeCardDeckHandle, type SwipeDirection } from "./SwipeCardDeck";

export const SOCIAL_BRAND = "#FF4F6D";
const BOUNCY = { stiffness: 400, damping: 18 };

export type Profile = { id: string; name: string; age: number; tags: string; emoji: string; color: string };

export const demoProfiles: Profile[] = [
  { id: "jiwoo", name: "지우", age: 27, tags: "러닝 · 카페 투어", emoji: "🏃‍♀️", color: "#FFE3D3" },
  { id: "minjun", name: "민준", age: 29, tags: "보드게임 · 재즈", emoji: "🎷", color: "#DDE8FF" },
  { id: "seoyeon", name: "서연", age: 26, tags: "사진 · 여행", emoji: "📷", color: "#E5F8EC" },
  { id: "doyun", name: "도윤", age: 31, tags: "요리 · 캠핑", emoji: "🏕️", color: "#F1E6FF" },
  { id: "haeun", name: "하은", age: 28, tags: "필라테스 · 전시", emoji: "🎨", color: "#FFF2C7" },
];

export type SocialDiscoveryScreenProps = {
  profiles: Profile[];
  /** 좋아요를 보내고, 상대도 나를 좋아했으면(매칭) true. */
  onLike: (p: Profile) => Promise<boolean>;
  onPass?: (p: Profile) => void;
  onMessage?: (p: Profile) => void;
};

export function SocialDiscoveryScreen({ profiles, onLike, onPass, onMessage }: SocialDiscoveryScreenProps) {
  const deck = useRef<SwipeCardDeckHandle>(null);
  const confetti = useRef<ConfettiBurstHandle>(null);
  const [matches, setMatches] = useState<Profile[]>([]);
  const [banner, setBanner] = useState<Profile | null>(null);
  const [seen, setSeen] = useState(0);
  const pop = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r));
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const empty = seen >= profiles.length;

  const closeBanner = () => {
    if (timer.current) clearTimeout(timer.current);
    setBanner(null);
  };

  const onSwipe = async (p: Profile, dir: SwipeDirection) => {
    setSeen((n) => n + 1);
    if (dir === "left") {
      onPass?.(p);
      return;
    }
    if (!(await onLike(p))) return;
    // 진동은 덱(heavy) 과 축하 파티클이 이미 낸다 — 여기서 더하지 않는다
    setMatches((m) => [p, ...m]);
    setBanner(p);
    confetti.current?.burst();
    AccessibilityInfo.announceForAccessibility(`${p.name}님과 서로 좋아요! 매칭됐어요`);
    pop.setValue(reduce.current ? 1 : 0);
    if (!reduce.current) Animated.spring(pop, { toValue: 1, ...BOUNCY, mass: 1, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(closeBanner, 2600);
  };

  const unmatch = (p: Profile) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setMatches((m) => m.filter((x) => x.id !== p.id));
  };

  return (
    <ConfettiBurst ref={confetti} colors={[SOCIAL_BRAND, "#FFC53D", "#7C5CFF", "#16C784", "#3182F6"]}>
      <View style={styles.fill}>
        <Text style={styles.h1} accessibilityRole="header">
          발견
        </Text>
        <View style={styles.strip}>
          {matches.length === 0 ? (
            <Text style={styles.hint}>서로 좋아요를 누르면 여기에 모여요</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripList}>
              {matches.map((p) => (
                <TactileContextMenu
                  key={p.id}
                  borderRadius={32}
                  actions={[
                    { label: "메시지 보내기", onPress: () => onMessage?.(p) },
                    { label: "매칭 취소", onPress: () => unmatch(p), destructive: true },
                  ]}
                >
                  <View style={styles.match} accessible accessibilityLabel={`${p.name}, 매칭됨`}>
                    <View style={[styles.matchAvatar, { backgroundColor: p.color }]}>
                      <Text style={styles.matchEmoji}>{p.emoji}</Text>
                    </View>
                    <Text style={styles.matchName}>{p.name}</Text>
                  </View>
                </TactileContextMenu>
              ))}
            </ScrollView>
          )}
        </View>
        <View style={styles.deck}>
          <SwipeCardDeck
            ref={deck}
            items={profiles}
            keyOf={(p) => p.id}
            spring={BOUNCY}
            renderCard={(p) => <ProfileCard p={p} />}
            onSwipe={onSwipe}
            empty={
              <View style={[styles.fill, styles.center]}>
                <Text style={styles.moon}>🌙</Text>
                <Text style={styles.emptyTitle}>오늘의 추천을 모두 봤어요</Text>
                <Text style={styles.hint}>내일 새로운 사람을 보여 드릴게요</Text>
              </View>
            }
          />
        </View>
        <View style={styles.buttons}>
          <RoundButton label="패스" symbol="✕" color="#F04452" disabled={empty} onPress={() => deck.current?.swipe("left")} />
          <RoundButton label="좋아요" symbol="♥" color={SOCIAL_BRAND} disabled={empty} onPress={() => deck.current?.swipe("right")} />
        </View>
        {banner ? (
          <Pressable style={[StyleSheet.absoluteFill, styles.dim]} onPress={closeBanner} accessibilityRole="button" accessibilityLabel="닫기">
            <Animated.View
              style={[styles.banner, { opacity: pop.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: "clamp" }), transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}
              accessible
              accessibilityLiveRegion="polite"
              accessibilityLabel={`${banner.name}님과 서로 좋아요! 매칭됐어요`}
            >
              <View style={styles.pair}>
                <Avatar emoji="🙂" color="#F2F4F6" />
                <Text style={styles.heart}>♥</Text>
                <Avatar emoji={banner.emoji} color={banner.color} />
              </View>
              <Text style={styles.bannerTitle}>서로 좋아요!</Text>
              <Text style={styles.hint}>{banner.name}님과 매칭됐어요</Text>
            </Animated.View>
          </Pressable>
        ) : null}
      </View>
    </ConfettiBurst>
  );
}

function ProfileCard({ p }: { p: Profile }) {
  return (
    <View style={styles.card}>
      <View style={[styles.photo, { backgroundColor: p.color }]}>
        <Text style={styles.bigEmoji}>{p.emoji}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>
          {p.name}
          <Text style={styles.age}>  {p.age}</Text>
        </Text>
        <Text style={styles.tags}>{p.tags}</Text>
      </View>
    </View>
  );
}

function Avatar({ emoji, color }: { emoji: string; color: string }) {
  return (
    <View style={[styles.avatar, { backgroundColor: color }]}>
      <Text style={styles.avatarEmoji}>{emoji}</Text>
    </View>
  );
}

function RoundButton({ label, symbol, color, onPress, disabled }: { label: string; symbol: string; color: string; onPress: () => void; disabled: boolean }) {
  // 넘길 때 덱이 heavyImpact 를 내므로 여기선 진동하지 않는다
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { transform: [{ scale: pressed ? 0.92 : 1 }] }]}
    >
      <Text style={[styles.roundSymbol, { color: disabled ? "#D1D6DB" : color }]}>{symbol}</Text>
    </Pressable>
  );
}

/** 데모 앱: 짝수 번째 사람은 이미 나를 좋아한다. */
export function SocialDiscoveryApp({ topInset = 0 }: { topInset?: number }) {
  return (
    <View style={[styles.app, { paddingTop: topInset }]}>
      <SocialDiscoveryScreen profiles={demoProfiles} onLike={async (p) => demoProfiles.indexOf(p) % 2 === 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  age: { color: "#8B95A1", fontSize: 20, fontWeight: "400" },
  app: { backgroundColor: "#F7F7F9", flex: 1 },
  avatar: { alignItems: "center", borderRadius: 32, height: 64, justifyContent: "center", width: 64 },
  avatarEmoji: { fontSize: 30 },
  banner: { alignItems: "center", backgroundColor: "#fff", borderRadius: 28, paddingBottom: 24, paddingHorizontal: 24, paddingTop: 28, width: 280 },
  bannerTitle: { color: SOCIAL_BRAND, fontSize: 24, fontWeight: "900", marginBottom: 6, marginTop: 16 },
  bigEmoji: { fontSize: 96 },
  buttons: { flexDirection: "row", gap: 28, justifyContent: "center", paddingVertical: 18 },
  card: { backgroundColor: "#fff", borderRadius: 28, elevation: 4, flex: 1, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 24 },
  center: { alignItems: "center", justifyContent: "center" },
  deck: { flex: 1, paddingHorizontal: 20, paddingTop: 8 },
  dim: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center" },
  emptyTitle: { color: "#191F28", fontSize: 17, fontWeight: "700", marginBottom: 4, marginTop: 8 },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 28, fontWeight: "800", paddingBottom: 8, paddingHorizontal: 20, paddingTop: 12 },
  heart: { color: SOCIAL_BRAND, fontSize: 28, marginHorizontal: 8 },
  hint: { color: "#8B95A1", fontSize: 14 },
  info: { padding: 20 },
  match: { alignItems: "center", gap: 4 },
  matchAvatar: { alignItems: "center", borderColor: SOCIAL_BRAND, borderRadius: 28, borderWidth: 2, height: 56, justifyContent: "center", width: 56 },
  matchEmoji: { fontSize: 26 },
  matchName: { color: "#191F28", fontSize: 12, fontWeight: "600" },
  moon: { fontSize: 44 },
  name: { color: "#191F28", fontSize: 24, fontWeight: "800" },
  pair: { alignItems: "center", flexDirection: "row" },
  photo: { alignItems: "center", flex: 1, justifyContent: "center" },
  round: { alignItems: "center", backgroundColor: "#fff", borderRadius: 32, elevation: 2, height: 64, justifyContent: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6, width: 64 },
  roundSymbol: { fontSize: 28, fontWeight: "700" },
  strip: { height: 84, justifyContent: "center" },
  stripList: { gap: 12, paddingHorizontal: 20 },
  tags: { color: "#6B7684", fontSize: 15, marginTop: 4 },
});
