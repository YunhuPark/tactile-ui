// Tactile Starter Kit · Local Commerce & Market
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
// 조립: Parallax Card(동네 장터 배너) + Swipe Action Row(목록에서 밀어 찜·채팅)
//       + Pinch Zoom(상품 사진) + Snapping Sheet(옵션 선택 시트)
// 페르소나: Bouncy & Playful (400/18) — 찜 하트가 통통 튄다.
// 앱 루트는 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸야 한다(expo-router 는 이미 감쌈).
//
// 사용법: npx tactile-ui add local-market  (구성 템플릿 4개가 함께 복사된다)
//   <MarketHomeScreen products={products} onBuy={(p, option) => api.order(p.id, option)} onChat={openChat} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ParallaxCard, ParallaxScrollView } from "./ParallaxCard";
import { PinchZoom } from "./PinchZoom";
import { SnappingSheet, type SnappingSheetHandle } from "./SnappingSheet";
import { SwipeActionRow } from "./SwipeActionRow";

export const MARKET_BRAND = "#FF6F0F";
const BOUNCY = { stiffness: 400, damping: 18 };

export type Product = { id: string; title: string; place: string; price: number; emoji: string; color: string; options?: string[] };
export const won = (v: number) => `${v.toLocaleString("ko-KR")}원`;

export const demoProducts: Product[] = [
  { id: "chair", title: "원목 의자 2개", place: "역삼동 · 3분 전", price: 35000, emoji: "🪑", color: "#FFE9D6", options: ["2개 모두", "1개만"] },
  { id: "plant", title: "몬스테라 화분 (중)", place: "논현동 · 12분 전", price: 18000, emoji: "🪴", color: "#E3F6E8", options: ["화분 포함", "식물만"] },
  { id: "camera", title: "필름 카메라 · 작동 확인", place: "삼성동 · 1시간 전", price: 120000, emoji: "📷", color: "#E8EEFF", options: ["본체만", "필름 3롤 포함"] },
  { id: "bike", title: "접이식 자전거", place: "대치동 · 어제", price: 90000, emoji: "🚲", color: "#FFF2C7" },
  { id: "lamp", title: "단스탠드 조명", place: "역삼동 · 어제", price: 15000, emoji: "💡", color: "#F1E6FF", options: ["전구 포함", "전구 없이"] },
];

/** 찜이 켜질 때 통통 튀는 하트 (Bouncy 400/18) */
function LikeHeart({ liked, size = 22 }: { liked: boolean; size?: number }) {
  const pop = useRef(new Animated.Value(1)).current;
  const prev = useRef(liked);
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r));
  }, []);
  useEffect(() => {
    if (liked && !prev.current && !reduce.current) {
      pop.setValue(0.5);
      Animated.spring(pop, { toValue: 1, ...BOUNCY, mass: 1, useNativeDriver: true }).start();
    }
    prev.current = liked;
  }, [liked, pop]);
  return <Animated.Text style={{ fontSize: size, color: liked ? MARKET_BRAND : "#B0B8C1", transform: [{ scale: pop }] }}>{liked ? "♥" : "♡"}</Animated.Text>;
}

export type MarketHomeScreenProps = {
  products: Product[];
  /** 옵션 시트에서 [구매하기]. 예외를 던지면 시트가 닫히지 않고 안내를 띄운다. */
  onBuy: (p: Product, option: string) => Promise<void>;
  onChat?: (p: Product) => void;
  initialLiked?: string[];
  topInset?: number;
};

export function MarketHomeScreen({ products, onBuy, onChat, initialLiked = [], topInset = 0 }: MarketHomeScreenProps) {
  const [liked, setLiked] = useState<Set<string>>(() => new Set(initialLiked));
  const [open, setOpen] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);
  const notify = (msg: string) => {
    setToast(msg);
    AccessibilityInfo.announceForAccessibility(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  };
  const toggleLike = (p: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLiked((s) => {
      const n = new Set(s);
      if (n.has(p.id)) n.delete(p.id);
      else n.add(p.id);
      return n;
    });
  };
  const chat = (p: Product) => {
    onChat?.(p);
    notify(`${p.title} 판매자와 채팅을 시작했어요`);
  };

  return (
    <View style={[styles.fill, styles.white]}>
      <ParallaxScrollView contentContainerStyle={{ paddingTop: topInset, paddingBottom: 32 }}>
        <Text style={styles.h1} accessibilityRole="header">
          역삼동
        </Text>
        <ParallaxCard
          height={160}
          accessibilityLabel="이번 주말 동네 장터, 토요일 10시 역삼 어린이공원"
          background={
            <View style={[styles.fill, styles.banner]}>
              <Text style={styles.basket}>🧺</Text>
            </View>
          }
        >
          <Text style={styles.bannerTitle}>이번 주말 동네 장터</Text>
          <Text style={styles.bannerSub}>토요일 10시 · 역삼 어린이공원</Text>
        </ParallaxCard>
        {products.map((p) => {
          const on = liked.has(p.id);
          return (
            <SwipeActionRow
              key={p.id}
              actions={[
                { label: on ? "찜 해제" : "찜", color: MARKET_BRAND, onPress: () => toggleLike(p) },
                { label: "채팅", color: "#4E5968", onPress: () => chat(p) },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${p.title}, ${won(p.price)}, ${p.place}${on ? ", 찜함" : ""}`}
                onPress={() => setOpen(p)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.thumb, { backgroundColor: p.color }]}>
                  <Text style={styles.thumbEmoji}>{p.emoji}</Text>
                </View>
                <View style={styles.fill}>
                  <Text style={styles.title}>{p.title}</Text>
                  <Text style={styles.place}>{p.place}</Text>
                  <Text style={styles.price}>{won(p.price)}</Text>
                </View>
                <LikeHeart liked={on} size={20} />
              </Pressable>
            </SwipeActionRow>
          );
        })}
      </ParallaxScrollView>
      <Modal visible={open != null} animationType="slide" onRequestClose={() => setOpen(null)}>
        {open ? (
          <ProductDetail
            product={open}
            liked={liked.has(open.id)}
            onLike={() => toggleLike(open)}
            onBack={() => setOpen(null)}
            onBuy={onBuy}
            topInset={topInset}
          />
        ) : null}
      </Modal>
      {toast ? (
        <View pointerEvents="none" style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

type DetailProps = { product: Product; liked: boolean; onLike: () => void; onBack: () => void; onBuy: MarketHomeScreenProps["onBuy"]; topInset: number };

/** 상품 상세: 핀치 줌 사진 + 정보 + 옵션 시트 */
export function ProductDetail({ product: p, liked, onLike, onBack, onBuy, topInset }: DetailProps) {
  const options = p.options ?? ["기본"];
  const sheet = useRef<SnappingSheetHandle>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [option, setOption] = useState(options[0]);
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const openSheet = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError(null);
    setSheetOpen(true);
  };
  const buy = async () => {
    if (buying) return;
    setBuying(true);
    try {
      await onBuy(p, option);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await sheet.current?.dismiss();
      const msg = `${p.title} · ${option} 구매를 요청했어요`;
      setDone(msg);
      AccessibilityInfo.announceForAccessibility(msg);
    } catch {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setError("구매 요청에 실패했어요. 다시 시도해 주세요");
    } finally {
      setBuying(false);
    }
  };

  return (
    <View style={[styles.fill, styles.white]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ height: topInset }} />
        <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onBack} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.square}>
          <PinchZoom accessibilityLabel={`${p.title} 사진`} style={styles.fill}>
            <View style={[styles.fill, styles.center, { backgroundColor: p.color }]}>
              <Text style={styles.photoEmoji}>{p.emoji}</Text>
            </View>
          </PinchZoom>
        </View>
        <View style={styles.info}>
          <Text style={styles.place}>{p.place}</Text>
          <Text style={styles.detailTitle} accessibilityRole="header">
            {p.title}
          </Text>
          <Text style={styles.detailPrice}>{won(p.price)}</Text>
          <Text style={styles.body}>사진을 두 손가락으로 벌리거나 두 번 눌러 자세히 볼 수 있어요. 직거래는 공개된 장소에서 해 주세요.</Text>
          {done ? (
            <Text style={styles.done} accessibilityLiveRegion="polite">
              {done}
            </Text>
          ) : null}
        </View>
      </ScrollView>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? "찜 해제" : "찜하기"} onPress={onLike} hitSlop={8} style={styles.heartButton}>
          <LikeHeart liked={liked} size={28} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={openSheet} style={({ pressed }) => [styles.cta, pressed && { transform: [{ scale: 0.98 }] }]}>
          <Text style={styles.ctaText}>옵션 선택</Text>
        </Pressable>
      </View>
      {sheetOpen ? (
        <SnappingSheet ref={sheet} detents={[0.45, 0.85]} initialDetent={0} animateIn spring={BOUNCY} onDismiss={() => setSheetOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              옵션 선택
            </Text>
            <View accessibilityRole="radiogroup">
              {options.map((o) => (
                <Pressable
                  key={o}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: o === option }}
                  onPress={() => {
                    if (o === option) return;
                    Haptics.selectionAsync();
                    setOption(o);
                  }}
                  style={[styles.option, o === option && styles.optionOn]}
                >
                  <Text style={styles.optionText}>{o}</Text>
                  {o === option ? <Text style={styles.check}>✓</Text> : null}
                </Pressable>
              ))}
            </View>
            {error ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={buying ? "구매 요청 중" : `${won(p.price)} 구매하기`}
              accessibilityState={{ busy: buying, disabled: buying }}
              disabled={buying}
              onPress={buy}
              style={({ pressed }) => [styles.cta, styles.ctaFull, pressed && { transform: [{ scale: 0.98 }] }, buying && { opacity: 0.6 }]}
            >
              <Text style={styles.ctaText}>{buying ? "요청 중…" : `${won(p.price)} 구매하기`}</Text>
            </Pressable>
          </View>
        </SnappingSheet>
      ) : null}
    </View>
  );
}

/** 데모 앱 */
export function LocalMarketApp({ topInset = 0 }: { topInset?: number }) {
  return <MarketHomeScreen topInset={topInset} products={demoProducts} onBuy={() => new Promise((r) => setTimeout(r, 400))} />;
}

const styles = StyleSheet.create({
  back: { height: 44, justifyContent: "center", paddingHorizontal: 16, width: 56 },
  backText: { color: "#191F28", fontSize: 32 },
  banner: { alignItems: "flex-end", backgroundColor: MARKET_BRAND, justifyContent: "center", paddingRight: 28 },
  bannerSub: { color: "#fff", fontSize: 14, marginTop: 2 },
  bannerTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  bar: { alignItems: "center", backgroundColor: "#fff", borderTopColor: "#E5E8EB", borderTopWidth: StyleSheet.hairlineWidth, bottom: 0, flexDirection: "row", gap: 8, left: 0, paddingBottom: 20, paddingHorizontal: 16, paddingTop: 8, position: "absolute", right: 0 },
  basket: { fontSize: 88 },
  body: { color: "#4E5968", fontSize: 15, lineHeight: 22, marginTop: 16 },
  center: { alignItems: "center", justifyContent: "center" },
  check: { color: MARKET_BRAND, fontSize: 18, fontWeight: "800" },
  cta: { alignItems: "center", backgroundColor: MARKET_BRAND, borderRadius: 14, flex: 1, height: 54, justifyContent: "center" },
  ctaFull: { flex: 0, marginTop: 6 },
  ctaText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  detailPrice: { color: "#191F28", fontSize: 20, fontWeight: "800", marginTop: 6 },
  detailTitle: { color: "#191F28", fontSize: 22, fontWeight: "800", marginTop: 6 },
  done: { color: MARKET_BRAND, fontSize: 15, fontWeight: "700", marginTop: 16 },
  error: { color: "#F04452", fontSize: 14, marginBottom: 10 },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 26, fontWeight: "800", paddingBottom: 4, paddingHorizontal: 20, paddingTop: 12 },
  heartButton: { alignItems: "center", height: 48, justifyContent: "center", width: 48 },
  info: { paddingHorizontal: 20, paddingTop: 18 },
  option: { alignItems: "center", borderColor: "#E5E8EB", borderRadius: 14, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", marginBottom: 10, padding: 16 },
  optionOn: { backgroundColor: "#FFF5EE", borderColor: MARKET_BRAND, borderWidth: 2 },
  optionText: { color: "#191F28", fontSize: 16, fontWeight: "600" },
  photoEmoji: { fontSize: 150 },
  place: { color: "#8B95A1", fontSize: 13 },
  pressed: { backgroundColor: "#F9FAFB" },
  price: { color: "#191F28", fontSize: 16, fontWeight: "800", marginTop: 4 },
  row: { alignItems: "center", backgroundColor: "#fff", flexDirection: "row", gap: 14, paddingHorizontal: 20, paddingVertical: 12 },
  sheet: { paddingBottom: 32, paddingHorizontal: 20, paddingTop: 4 },
  sheetTitle: { color: "#191F28", fontSize: 20, fontWeight: "800", marginBottom: 14 },
  square: { aspectRatio: 1, overflow: "hidden" },
  thumb: { alignItems: "center", borderRadius: 14, height: 84, justifyContent: "center", width: 84 },
  thumbEmoji: { fontSize: 40 },
  title: { color: "#191F28", fontSize: 16, fontWeight: "600" },
  toast: { alignSelf: "center", backgroundColor: "#191F28", borderRadius: 12, bottom: 32, paddingHorizontal: 16, paddingVertical: 12, position: "absolute" },
  toastText: { color: "#fff", fontSize: 14 },
  white: { backgroundColor: "#fff" },
});
