// Tactile Starter Kit · Fintech & Wallet
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
// 킬러 모션 5종 조립: Collapsing Header + Rolling Counter + Hero Card
//                    + Snapping Sheet + Slide to Act (+ 숨 쉬는 자리표시 로딩, 탭바 햅틱)
// 페르소나: Crisp & Reliable (320/30).
//
// 사용법: npx tactile-ui add fintech-wallet  (구성 템플릿 5개가 함께 복사된다)
//   export default function App() { return <FintechWalletApp topInset={insets.top} />; }
// 실제 앱에서는 <WalletHome balance={…} transactions={…} onSend={…} /> 만 가져다 쓴다.
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Modal, Pressable, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { CollapsingHeaderScrollView } from "./CollapsingHeader";
import { HeroCard } from "./HeroCard";
import { RollingCounter } from "./RollingCounter";
import { SlideToAct } from "./SlideToAct";
import { SnappingSheet } from "./SnappingSheet";

export const WALLET_BRAND = "#3182F6";

export type Tx = { id: string; name: string; amount: number; date: string; emoji: string };

const comma = (v: number) => Math.abs(v).toLocaleString("ko-KR");
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "-" : ""}${comma(v)}원`;

export const demoTransactions: Tx[] = [
  { id: "1", name: "모퉁이카페 역삼점", amount: -6500, date: "오늘", emoji: "☕" },
  { id: "2", name: "월급", amount: 3200000, date: "12월 10일", emoji: "💰" },
  { id: "3", name: "한빛마트", amount: -42800, date: "12월 9일", emoji: "🛍️" },
  { id: "4", name: "김하늘", amount: -30000, date: "12월 8일", emoji: "🙂" },
  { id: "5", name: "골목편의점", amount: -3200, date: "12월 8일", emoji: "🏪" },
  { id: "6", name: "무비플러스", amount: -17000, date: "12월 7일", emoji: "🎬" },
];

/** 데모 앱: 홈 · 혜택 · 전체 탭. 탭을 바꿀 때 selectionClick. */
export function FintechWalletApp({ topInset = 0 }: { topInset?: number }) {
  const [tab, setTab] = useState(0);
  const [balance, setBalance] = useState(1284500);
  const [txs, setTxs] = useState(demoTransactions);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.app}>
      <View style={styles.fill}>
        {tab === 0 ? (
          <WalletHome
            topInset={topInset}
            balance={balance}
            transactions={txs}
            loading={loading}
            onTopUp={() => setBalance((b) => b + 50000)}
            onSend={async (amount) => {
              await new Promise((r) => setTimeout(r, 500)); // 실제 앱: await api.send(amount)
              setBalance((b) => b - amount);
              setTxs((list) => [{ id: `sent-${Date.now()}`, name: "김하늘", amount: -amount, date: "방금", emoji: "🙂" }, ...list]);
            }}
          />
        ) : (
          <View style={[styles.fill, styles.center]}>
            <Text style={styles.muted}>{tab === 1 ? "혜택" : "전체"}</Text>
          </View>
        )}
      </View>
      <TabBar
        tabs={["홈", "혜택", "전체"]}
        index={tab}
        color={WALLET_BRAND}
        onChange={(i) => {
          if (i !== tab) Haptics.selectionAsync();
          setTab(i);
        }}
      />
    </View>
  );
}

export type WalletHomeProps = {
  balance: number;
  transactions: Tx[];
  loading?: boolean;
  topInset?: number;
  onSend: (amount: number) => Promise<void>;
  onTopUp?: () => void;
};

export function WalletHome({ balance, transactions, loading = false, topInset = 0, onSend, onTopUp }: WalletHomeProps) {
  const [sending, setSending] = useState(false);
  return (
    <View style={styles.fill}>
      <CollapsingHeaderScrollView title="내 자산" subtitle="Tactile 뱅크" topInset={topInset} backgroundColor="#F2F4F6" contentStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>입출금 통장</Text>
          {loading ? (
            <Breathing label="잔액 불러오는 중">
              <Block width={200} height={34} />
            </Breathing>
          ) : (
            <RollingCounter value={balance} suffix="원" style={styles.balance} />
          )}
          <View style={styles.row}>
            <Press style={[styles.button, { backgroundColor: WALLET_BRAND }]} label="송금" onPress={() => setSending(true)}>
              <Text style={styles.buttonText}>송금</Text>
            </Press>
            <Press style={[styles.button, styles.tint]} label="5만원 채우기" onPress={() => onTopUp?.()}>
              <Text style={[styles.buttonText, { color: WALLET_BRAND }]}>채우기 +5만</Text>
            </Press>
          </View>
        </View>
        <Text style={styles.section} accessibilityRole="header">
          최근 내역
        </Text>
        {loading ? (
          <TxSkeleton />
        ) : (
          <View style={styles.list}>
            {transactions.map((tx) => (
              <HeroCard
                key={tx.id}
                radius={20}
                backgroundColor="#fff"
                accessibilityLabel={`${tx.name}, ${signed(tx.amount)}, ${tx.date}`}
                renderDetail={({ close }) => <TxDetail tx={tx} onClose={close} topInset={topInset} />}
              >
                <TxRow tx={tx} />
              </HeroCard>
            ))}
          </View>
        )}
      </CollapsingHeaderScrollView>
      <SendSheet
        visible={sending}
        onClose={() => setSending(false)}
        onSend={async (amount) => {
          await onSend(amount);
          setTimeout(() => setSending(false), 700); // 완료 표시를 본 뒤 닫는다
        }}
      />
    </View>
  );
}

function TxRow({ tx }: { tx: Tx }) {
  return (
    <View style={[styles.row, styles.tx]}>
      <View style={styles.avatar}>
        <Text style={styles.emoji}>{tx.emoji}</Text>
      </View>
      <View style={styles.fill}>
        <Text style={styles.txName}>{tx.name}</Text>
        <Text style={styles.txDate}>{tx.date}</Text>
      </View>
      <Text style={[styles.txAmount, tx.amount > 0 && { color: WALLET_BRAND }]}>{signed(tx.amount)}</Text>
    </View>
  );
}

function TxSkeleton() {
  return (
    <Breathing label="내역 불러오는 중">
      <View style={styles.list}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.row, styles.tx, styles.skeletonRow]}>
            <Block circle height={40} />
            <View style={[styles.fill, { gap: 6 }]}>
              <Block width={120} height={14} />
              <Block width={60} height={12} />
            </View>
            <Block width={70} height={16} />
          </View>
        ))}
      </View>
    </Breathing>
  );
}

/** 자리표시 로딩: 회색 블록이 천천히 숨 쉰다(1.2초 주기). 빈 화면·스피너 단독 대신. */
function Breathing({ children, label }: { children: ReactNode; label: string }) {
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: true }),
          Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => loop?.stop();
  }, [o]);
  return (
    <Animated.View style={{ opacity: o }} accessible accessibilityLabel={label} accessibilityRole="progressbar">
      {children}
    </Animated.View>
  );
}

function Block({ width = "100%", height = 16, circle = false }: { width?: DimensionValue; height?: number; circle?: boolean }) {
  return <View style={{ width: circle ? height : width, height, borderRadius: circle ? height / 2 : 8, backgroundColor: "#E5E8EB" }} />;
}

function TxDetail({ tx, onClose, topInset }: { tx: Tx; onClose: () => void; topInset: number }) {
  return (
    <View style={[styles.fill, styles.detail, { paddingTop: topInset + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onClose} hitSlop={12} style={styles.back}>
        <Text style={styles.backText}>‹</Text>
      </Pressable>
      <View style={styles.hero}>
        <View style={[styles.avatar, styles.avatarLg]}>
          <Text style={styles.emojiLg}>{tx.emoji}</Text>
        </View>
        <Text style={styles.heroName}>{tx.name}</Text>
        <Text style={styles.heroAmount}>{signed(tx.amount)}</Text>
      </View>
      {[
        ["거래 일시", tx.date],
        ["거래 유형", "체크카드"],
        ["메모", "없음"],
      ].map(([k, v]) => (
        <View key={k} style={styles.kv} accessible accessibilityLabel={`${k}, ${v}`}>
          <Text style={styles.kvKey}>{k}</Text>
          <Text style={styles.kvValue}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

function SendSheet({ visible, onClose, onSend }: { visible: boolean; onClose: () => void; onSend: (amount: number) => Promise<void> }) {
  const [amount, setAmount] = useState(30000);
  useEffect(() => {
    if (visible) setAmount(30000);
  }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <SnappingSheet detents={[0.6, 0.9]} initialDetent={0} animateIn onDismiss={onClose}>
        <View style={styles.sheet}>
          <Text style={styles.muted}>김하늘님에게</Text>
          <RollingCounter value={amount} suffix="원" style={styles.sendAmount} />
          <View style={[styles.row, styles.chips]}>
            {[10000, 50000, 100000].map((step) => (
              <Pressable
                key={step}
                accessibilityRole="button"
                accessibilityLabel={`${comma(step)}원 더하기`}
                onPress={() => {
                  Haptics.selectionAsync();
                  setAmount((a) => a + step);
                }}
                style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
              >
                <Text style={styles.chipText}>+{comma(step)}</Text>
              </Pressable>
            ))}
          </View>
          {/* 첫 디텐트(60%)에서도 버튼이 보이도록 고정 간격 */}
          <View style={{ height: 28 }} />
          <SlideToAct label="밀어서 송금하기" doneLabel="송금 완료" color={WALLET_BRAND} onComplete={() => onSend(amount)} />
        </View>
      </SnappingSheet>
    </Modal>
  );
}

/** 눌림 스케일 + lightImpact 가 있는 버튼 */
function Press({ children, onPress, label, style }: { children: ReactNode; onPress: () => void; label: string; style: object }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      onPress={onPress}
      style={({ pressed }) => [style, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function TabBar({ tabs, index, color, onChange }: { tabs: string[]; index: number; color: string; onChange: (i: number) => void }) {
  return (
    <View style={styles.tabBar} accessibilityRole="tablist">
      {tabs.map((t, i) => (
        <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: i === index }} onPress={() => onChange(i)} style={styles.tabItem}>
          <Text style={[styles.tabText, i === index && { color, fontWeight: "700" }]}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { backgroundColor: "#F2F4F6", flex: 1 },
  avatar: { alignItems: "center", backgroundColor: "#EAF2FE", borderRadius: 20, height: 40, justifyContent: "center", width: 40 },
  avatarLg: { backgroundColor: "#fff", borderRadius: 28, height: 56, width: 56 },
  back: { height: 44, justifyContent: "center", paddingHorizontal: 16, width: 56 },
  backText: { color: "#191F28", fontSize: 32 },
  balance: { color: "#191F28", fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  button: { alignItems: "center", borderRadius: 14, flex: 1, height: 48, justifyContent: "center" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  card: { backgroundColor: "#fff", borderRadius: 24, gap: 6, marginHorizontal: 16, marginTop: 8, padding: 20 },
  cardLabel: { color: "#8B95A1" },
  center: { alignItems: "center", justifyContent: "center" },
  chip: { backgroundColor: "#F2F4F6", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: "#333D4B", fontWeight: "600" },
  chips: { gap: 8, marginTop: 16 },
  content: { paddingBottom: 32 },
  detail: { backgroundColor: "#fff" },
  emoji: { fontSize: 20 },
  emojiLg: { fontSize: 28 },
  fill: { flex: 1 },
  hero: { alignItems: "center", backgroundColor: "#EEF4FE", borderRadius: 28, gap: 4, margin: 16, padding: 28 },
  heroAmount: { color: "#191F28", fontSize: 28, fontWeight: "800" },
  heroName: { color: "#191F28", fontSize: 17, fontWeight: "600", marginTop: 8 },
  kv: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 14 },
  kvKey: { color: "#4E5968", fontSize: 16 },
  kvValue: { color: "#191F28", fontSize: 16 },
  list: { gap: 8, paddingHorizontal: 16 },
  muted: { color: "#6B7684", fontSize: 15 },
  pressed: { opacity: 0.7 },
  row: { alignItems: "center", flexDirection: "row", gap: 8, marginTop: 10 },
  section: { color: "#191F28", fontSize: 17, fontWeight: "700", paddingBottom: 8, paddingHorizontal: 20, paddingTop: 24 },
  sendAmount: { color: "#191F28", fontSize: 34, fontWeight: "800" },
  sheet: { paddingBottom: 24, paddingHorizontal: 20, paddingTop: 4 },
  skeletonRow: { backgroundColor: "#fff", borderRadius: 20 },
  tabBar: { backgroundColor: "#fff", borderTopColor: "#E5E8EB", borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", paddingBottom: 8 },
  tabItem: { alignItems: "center", flex: 1, minHeight: 52, justifyContent: "center" },
  tabText: { color: "#8B95A1", fontSize: 13 },
  tint: { backgroundColor: "#EAF2FE" },
  tx: { gap: 12, marginTop: 0, padding: 16 },
  txAmount: { color: "#191F28", fontWeight: "700" },
  txDate: { color: "#8B95A1", fontSize: 13 },
  txName: { color: "#191F28", fontWeight: "600" },
});
