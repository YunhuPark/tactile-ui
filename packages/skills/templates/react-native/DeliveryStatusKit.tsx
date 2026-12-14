// Tactile Starter Kit · Delivery & Live Status
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (지도·내비게이션 라이브러리 없음)
// 조립: Morphing Action Button(주문하기 → 로딩 → 완료) + Floating Pill(실시간 진행률)
//       + Snapping Sheet(지도 위 주문 상태 시트)
// 페르소나: Crisp & Reliable (320/30) — 진행 상황은 믿음직하게(단계마다 selectionClick), 도착만 크게(heavyImpact).
//
// 사용법: npx tactile-ui add delivery-status  (구성 템플릿 3개가 함께 복사된다)
//   <DeliveryTrackingScreen onOrder={api.placeOrder} track={(emit) => api.watch(orderId, emit)} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { FloatingPillHost, type FloatingPillHandle } from "./FloatingPill";
import { MorphingActionButton } from "./MorphingActionButton";
import { SnappingSheet, type SnappingSheetHandle } from "./SnappingSheet";

export const DELIVERY_BRAND = "#00B493";

export type DeliveryStage = "ordered" | "accepted" | "cooking" | "onTheWay" | "arrived";
export type DeliveryUpdate = { stage: DeliveryStage; progress: number; detail: string };
const ORDER: DeliveryStage[] = ["ordered", "accepted", "cooking", "onTheWay", "arrived"];
const TITLE: Record<DeliveryStage, string> = { ordered: "주문 전", accepted: "주문 접수", cooking: "조리 중", onTheWay: "배달 중", arrived: "도착했어요" };

/** 데모용 배달 진행 (실제 앱에서는 서버 구독). 구독 해제 함수를 돌려준다. */
export function demoDeliveryTrack(emit: (u: DeliveryUpdate) => void, stepMs = 2000): () => void {
  const steps: DeliveryUpdate[] = [
    { stage: "accepted", progress: 0.1, detail: "가게에서 주문을 확인했어요" },
    { stage: "cooking", progress: 0.3, detail: "18분 후 도착 예정" },
    { stage: "onTheWay", progress: 0.55, detail: "라이더가 출발했어요 · 9분" },
    { stage: "onTheWay", progress: 0.8, detail: "거의 다 왔어요 · 3분" },
    { stage: "arrived", progress: 1, detail: "맛있게 드세요!" },
  ];
  const timers = steps.map((s, i) => setTimeout(() => emit(s), i * stepMs));
  return () => timers.forEach(clearTimeout);
}

export type DeliveryTrackingScreenProps = {
  /** 주문을 넣는다. 예외를 던지면 버튼이 실패로 흔들린다. */
  onOrder: () => Promise<void>;
  /** 주문 뒤 진행 상황을 emit 으로 흘려보내고, 구독 해제 함수를 돌려준다. */
  track: (emit: (u: DeliveryUpdate) => void) => () => void;
  storeName?: string;
  items?: string[];
  total?: string;
  topInset?: number;
};

export function DeliveryTrackingScreen({
  onOrder,
  track,
  storeName = "Tactile 분식",
  items = ["진한 사골 칼국수 × 1", "고기 왕만두 × 1"],
  total = "18,000원",
  topInset = 0,
}: DeliveryTrackingScreenProps) {
  const pill = useRef<FloatingPillHandle>(null);
  const sheet = useRef<SnappingSheetHandle>(null);
  const [status, setStatus] = useState<DeliveryUpdate>({ stage: "ordered", progress: 0, detail: "" });
  const last = useRef<DeliveryStage>("ordered");
  const unsub = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      unsub.current?.();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onUpdate = (u: DeliveryUpdate) => {
    const changed = u.stage !== last.current;
    const first = last.current === "ordered";
    last.current = u.stage;
    setStatus(u);
    const title = TITLE[u.stage];
    if (u.stage === "arrived") {
      pill.current?.complete(title, u.detail); // heavyImpact
      sheet.current?.snapTo(1);
      return;
    }
    if (first) pill.current?.show({ icon: <Text style={styles.pillIcon}>🛵</Text>, title, detail: u.detail, progress: u.progress });
    else pill.current?.update({ title, detail: u.detail, progress: u.progress });
    if (changed) Haptics.selectionAsync();
  };

  const order = async () => {
    await onOrder();
    // 버튼이 체크로 바뀌는 걸 본 뒤 추적을 시작한다
    timer.current = setTimeout(() => {
      unsub.current?.();
      unsub.current = track(onUpdate);
    }, 700);
  };

  const ordered = status.stage !== "ordered";
  return (
    <FloatingPillHost ref={pill} topInset={topInset + 8} accent={DELIVERY_BRAND}>
      <View style={styles.fill}>
        <DeliveryMap progress={ORDER.indexOf(status.stage) >= ORDER.indexOf("onTheWay") ? status.progress : 0} />
        <SnappingSheet ref={sheet} detents={[0.34, 0.62, 0.9]} initialDetent={1}>
          <View style={styles.sheet}>
            <Text style={styles.h1} accessibilityRole="header" accessibilityLiveRegion="polite">
              {ordered ? TITLE[status.stage] : storeName}
            </Text>
            <Text style={styles.sub}>{ordered ? status.detail : "배달 25~35분 · 배달비 무료"}</Text>
            {ordered ? (
              <Timeline stage={status.stage} />
            ) : (
              <>
                {items.map((i) => (
                  <Text key={i} style={styles.item}>
                    {i}
                  </Text>
                ))}
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                  <Text style={styles.sub}>결제 금액</Text>
                  <Text style={styles.total}>{total}</Text>
                </View>
                <View style={{ height: 20 }} />
                <MorphingActionButton label={`${total} 주문하기`} doneLabel="주문 완료" color={DELIVERY_BRAND} onPress={order} />
              </>
            )}
          </View>
        </SnappingSheet>
      </View>
    </FloatingPillHost>
  );
}

function Timeline({ stage }: { stage: DeliveryStage }) {
  const now = ORDER.indexOf(stage);
  return (
    <View style={styles.timeline}>
      {ORDER.slice(1).map((s) => {
        const i = ORDER.indexOf(s);
        const done = i <= now;
        return (
          <View key={s} style={styles.tlRow} accessible accessibilityLabel={`${TITLE[s]}, ${done ? "완료" : "대기"}`}>
            <View style={[styles.tlDot, { backgroundColor: done ? DELIVERY_BRAND : "#E5E8EB" }]}>{done ? <Text style={styles.tlCheck}>✓</Text> : null}</View>
            <Text style={[styles.tlText, { color: done ? "#191F28" : "#B0B8C1", fontWeight: s === stage ? "700" : "500" }]}>{TITLE[s]}</Text>
          </View>
        );
      })}
    </View>
  );
}

// 경로 (화면 비율 좌표): 가게 → 꺾이는 길 → 집. 시트가 기본 62% 를 덮으므로 위쪽 38% 안에 둔다.
const ROUTE = [
  [0.16, 0.1],
  [0.16, 0.2],
  [0.6, 0.2],
  [0.6, 0.3],
  [0.84, 0.3],
];

/** 간단한 지도: 길과 경로, 진행률만큼 움직이는 라이더 (지도 라이브러리 없이 View 로) */
function DeliveryMap({ progress }: { progress: number }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const p = useRef(new Animated.Value(0)).current;
  const reduce = useRef(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r));
  }, []);
  useEffect(() => {
    Animated.timing(p, { toValue: progress, duration: reduce.current ? 0 : 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [progress, p]);

  const pts = ROUTE.map(([x, y]) => [x * size.w, y * size.h]);
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0) || 1;
  // 진행률 → 좌표: 꺾이는 점마다 입력 구간을 나눠 선형 보간
  const stops = [0];
  lens.forEach((l) => stops.push(stops[stops.length - 1] + l / total));
  const ready = size.w > 0;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.map]}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessible
      accessibilityLabel={`배달 지도, 진행 ${Math.round(progress * 100)}%`}
    >
      {ready
        ? pts.slice(1).map((q, i) => {
            const [x1, y1] = pts[i];
            const horizontal = y1 === q[1];
            return (
              <View
                key={i}
                style={[
                  styles.route,
                  horizontal
                    ? { left: Math.min(x1, q[0]), top: y1 - 3, width: Math.abs(q[0] - x1) + 6, height: 6 }
                    : { left: x1 - 3, top: Math.min(y1, q[1]), width: 6, height: Math.abs(q[1] - y1) + 6 },
                ]}
              />
            );
          })
        : null}
      {ready ? (
        <>
          <Text style={[styles.pin, { left: pts[0][0] - 14, top: pts[0][1] - 32 }]}>🏪</Text>
          <Text style={[styles.pin, { left: pts[pts.length - 1][0] - 14, top: pts[pts.length - 1][1] - 32 }]}>🏠</Text>
          <Animated.View
            style={[
              styles.rider,
              {
                transform: [
                  { translateX: p.interpolate({ inputRange: stops, outputRange: pts.map((q) => q[0] - 18) }) },
                  { translateY: p.interpolate({ inputRange: stops, outputRange: pts.map((q) => q[1] - 18) }) },
                ],
              },
            ]}
          >
            <Text style={styles.riderEmoji}>🛵</Text>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

/** 데모 앱 */
export function DeliveryStatusApp({ topInset = 0 }: { topInset?: number }) {
  return <DeliveryTrackingScreen topInset={topInset} onOrder={() => new Promise((r) => setTimeout(r, 1200))} track={(emit) => demoDeliveryTrack(emit)} />;
}

const styles = StyleSheet.create({
  divider: { backgroundColor: "#E5E8EB", height: StyleSheet.hairlineWidth, marginVertical: 14 },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 24, fontWeight: "800" },
  item: { color: "#191F28", fontSize: 16, paddingVertical: 8 },
  map: { backgroundColor: "#EEF1F4" },
  pillIcon: { fontSize: 16 },
  pin: { fontSize: 26, position: "absolute" },
  rider: { alignItems: "center", backgroundColor: "#fff", borderColor: DELIVERY_BRAND, borderRadius: 18, borderWidth: 2, height: 36, justifyContent: "center", left: 0, position: "absolute", top: 0, width: 36 },
  riderEmoji: { fontSize: 18 },
  route: { backgroundColor: "#C9D1D9", borderRadius: 3, position: "absolute" },
  sheet: { paddingBottom: 32, paddingHorizontal: 20, paddingTop: 4 },
  sub: { color: "#6B7684", fontSize: 15, marginBottom: 16, marginTop: 4 },
  timeline: { gap: 4 },
  tlCheck: { color: "#fff", fontSize: 14, fontWeight: "800" },
  tlDot: { alignItems: "center", borderRadius: 13, height: 26, justifyContent: "center", width: 26 },
  tlRow: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  tlText: { fontSize: 16 },
  total: { color: "#191F28", fontSize: 20, fontWeight: "800" },
  totalRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
});
