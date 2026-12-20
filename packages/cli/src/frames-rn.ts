// 분야별 첫 화면 — React Native. 각 화면은 Frame 컴포넌트 하나와 F 로 시작하는 보조 컴포넌트로 이뤄진다.
// 앱 뼈대(AppShell.tsx) 끝에 붙고, 뼈대의 BRAND · SPRING · Haptics 를 그대로 쓴다. 스타일은 fs 에 따로 둔다.
// 기법은 같은 폴더의 Tactile 템플릿을 불러 쓰고(motions 에 적은 것), 템플릿이 없는 손맛은 여기서 직접 그린다.

import type { FrameKind } from "./frames.js";

export type FrameCode = { imports: string[]; motions: string[]; code: string };

/** 템플릿 id → import 줄 */
const IMPORT: Record<string, string> = {
  "confetti-burst": `import { ConfettiBurst, type ConfettiBurstHandle } from "./ConfettiBurst";`,
  "progress-ring": `import { ProgressRing } from "./ProgressRing";`,
  "rolling-counter": `import { RollingCounter } from "./RollingCounter";`,
  "slide-to-act": `import { SlideToAct } from "./SlideToAct";`,
};

const react = (...names: string[]) => `import { ${names.join(", ")} } from "react";`;
const rn = (...names: string[]) => `import { ${names.join(", ")} } from "react-native";`;

const frame = (motions: string[], extra: string[], code: string): FrameCode => ({
  motions,
  imports: [...extra, ...motions.map((m) => IMPORT[m])],
  code,
});

/* ───────────── 공통 조각 ───────────── */

/** 눌렸다가 통통 튀어 오르는 버튼 */
const BOUNCY = `
function FBouncy({ label, onPress, color, ink, shadow, height = 56 }: { label: string; onPress: () => void; color: string; ink: string; shadow: string; height?: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number, bouncy: boolean) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, ...(bouncy ? { stiffness: 700, damping: 9, mass: 1 } : { stiffness: 900, damping: 40, mass: 1 }) }).start();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => to(0.92, false)}
      onPressOut={() => to(1, true)}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Animated.View style={[fs.bouncy, { height, backgroundColor: color, shadowColor: shadow, transform: [{ scale }] }]}>
        <Text style={[fs.bouncyText, { color: ink }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}
`;

/* ───────────── 게임 ───────────── */

const game = () =>
  frame(
    ["confetti-burst", "rolling-counter"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
/** 분야 화면 — 첫 탭. 보상 상자를 흔들어 열면 코인이 튄다. */
function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const lid = useRef(new Animated.Value(0)).current;
  const [coins, setCoins] = useState(1240);
  const [open, setOpen] = useState(false);
  const busy = useRef(false);
  const openBox = () => {
    if (busy.current || open) return;
    busy.current = true;
    const wiggle = (n: number) =>
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start(() => {
        if (n < 2) {
          Haptics.selectionAsync();
          wiggle(n + 1);
          return;
        }
        busy.current = false;
        setOpen(true);
        setCoins((c) => c + 120);
        Animated.spring(lid, { toValue: 1, useNativeDriver: true, stiffness: 260, damping: 12, mass: 1 }).start();
        confetti.current?.burst(); // 터질 때 heavyImpact 가 함께 울린다
      });
    Haptics.selectionAsync();
    wiggle(0);
  };
  const again = () => {
    setOpen(false);
    lid.setValue(0);
  };
  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ["-12deg", "12deg"] });
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.fill, { backgroundColor: "#24206B", paddingTop: topInset + 8 }]}>
        <View style={fs.gameTop}>
          <View style={fs.coinPill}>
            <Text style={fs.coinIcon}>●</Text>
            <RollingCounter value={coins} style={fs.coinText} />
          </View>
          <Text style={fs.white}>레벨 12</Text>
        </View>
        <Text style={fs.gameTitle}>{open ? "+120 코인!" : "오늘의 보상 상자"}</Text>
        <Text style={fs.gameSub}>{open ? "내일 또 열 수 있어요" : "눌러서 열어 보세요"}</Text>
        <View style={fs.center}>
          <Pressable accessibilityRole="button" accessibilityLabel="보상 상자 열기" onPress={openBox}>
            <Animated.View style={[fs.box, { transform: [{ rotate }] }]}>
              <View style={fs.boxBody}>
                <View style={fs.band} />
              </View>
              <Animated.View
                style={[
                  fs.boxLid,
                  {
                    transform: [
                      { translateY: lid.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }) },
                      { rotate: lid.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-30deg"] }) },
                    ],
                  },
                ]}
              >
                <View style={fs.band} />
              </Animated.View>
              {open &&
                [0, 1, 2, 3, 4].map((j) => (
                  <Animated.Text
                    key={j}
                    style={[
                      fs.coinPop,
                      {
                        transform: [
                          { translateX: lid.interpolate({ inputRange: [0, 1], outputRange: [0, (j - 2) * 44] }) },
                          { translateY: lid.interpolate({ inputRange: [0, 1], outputRange: [0, -90 - (j % 2) * 30] }) },
                        ],
                      },
                    ]}
                  >
                    {j === 2 ? "◆" : "●"}
                  </Animated.Text>
                ))}
            </Animated.View>
          </Pressable>
        </View>
        <View style={fs.gameButtons}>
          <FBouncy label="모험 떠나기" height={62} color="#FCD34D" ink="#1E1B4B" shadow="#B45309" onPress={again} />
          <View style={fs.row}>
            {["상점", "가방", "친구"].map((t) => (
              <View key={t} style={fs.fill}>
                <FBouncy label={t} color="rgba(255,255,255,0.16)" ink="#fff" shadow="#000" onPress={() => {}} />
              </View>
            ))}
          </View>
        </View>
      </View>
    </ConfettiBurst>
  );
}
${BOUNCY}
const fs = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: "row", gap: 10 },
  center: { alignItems: "center", flex: 1, justifyContent: "center" },
  white: { color: "#fff", fontSize: 15, fontWeight: "800" },
  gameTop: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16 },
  coinPill: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 99, flexDirection: "row", gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  coinIcon: { color: "#FCD34D", fontSize: 14 },
  coinText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  gameTitle: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 28, textAlign: "center" },
  gameSub: { color: "rgba(255,255,255,0.6)", marginTop: 4, textAlign: "center" },
  box: { height: 210, width: 220 },
  boxBody: { alignItems: "center", backgroundColor: "#D97706", borderColor: "#92400E", borderRadius: 18, borderWidth: 4, bottom: 0, height: 120, left: 16, position: "absolute", right: 16 },
  boxLid: { alignItems: "center", backgroundColor: "#F59E0B", borderColor: "#92400E", borderRadius: 16, borderWidth: 4, height: 56, left: 4, position: "absolute", right: 4, top: 40 },
  band: { backgroundColor: "#FCD34D", height: "100%", width: 24 },
  coinPop: { color: "#FCD34D", fontSize: 28, left: 96, position: "absolute", top: 90 },
  gameButtons: { gap: 12, paddingBottom: 20, paddingHorizontal: 16 },
  bouncy: { alignItems: "center", borderRadius: 18, elevation: 4, justifyContent: "center", shadowOffset: { height: 5, width: 0 }, shadowOpacity: 1, shadowRadius: 0 },
  bouncyText: { fontSize: 17, fontWeight: "800" },
});
`,
  );

/* ───────────── 근태 ───────────── */

const clock = () =>
  frame(
    ["slide-to-act", "progress-ring"],
    [react("useEffect", "useState"), rn("Pressable", "StyleSheet", "Text", "View")],
    `
/** 분야 화면 — 첫 탭. 밀어서 출근하면 상태와 링이 그 자리에서 바뀐다. */
function Frame({ topInset }: { topInset: number }) {
  const [sec, setSec] = useState(8 * 3600 + 57 * 60 + 12);
  const [state, setState] = useState<"before" | "working" | "done">("before");
  const [worked, setWorked] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setSec((s) => s + 1);
      if (state === "working") setWorked((w) => w + 12); // 미리보기라 12배 빠르게 흐른다
    }, 1000);
    return () => clearInterval(id);
  }, [state]);
  const color = { before: "#868E96", working: "#12B886", done: "#4263EB" }[state];
  const status = { before: "출근 전", working: \`근무 중 · \${Math.floor(worked / 3600)}시간 \${Math.floor((worked % 3600) / 60)}분\`, done: "퇴근했어요" }[state];
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
      <Text style={fs.muted}>12월 18일 목요일 · 본사</Text>
      <View style={fs.ringBox}>
        <ProgressRing progress={Math.min(1, worked / (8 * 3600))} label="오늘 근무 시간" size={230} strokeWidth={14} color={color} spring={SPRING}>
          <Text style={fs.clock}>{\`\${two(Math.floor(sec / 3600) % 24)}:\${two(Math.floor(sec / 60) % 60)}\`}</Text>
          <View style={[fs.status, { backgroundColor: color }]}>
            <Text style={fs.statusText}>{status}</Text>
          </View>
        </ProgressRing>
      </View>
      <View style={fs.bars}>
        {[8.2, 9.1, 7.8, 8.5, -1].map((h, j) => (
          <View key={j} style={fs.barCol}>
            <View style={[fs.bar, { height: h < 0 ? Math.max(4, Math.min(90, (worked / 3600) * 9)) : h * 9, backgroundColor: h < 0 ? color : "#DEE2E6" }]} />
            <Text style={fs.barLabel}>{["월", "화", "수", "목", "오늘"][j]}</Text>
          </View>
        ))}
      </View>
      <View style={fs.fill} />
      {state === "done" ? (
        <Pressable accessibilityRole="button" onPress={() => setState("before")} style={fs.again}>
          <Text style={fs.againText}>내일 또 만나요</Text>
        </Pressable>
      ) : (
        <SlideToAct
          key={state}
          label={state === "before" ? "밀어서 출근하기" : "밀어서 퇴근하기"}
          doneLabel={state === "before" ? "출근 완료" : "퇴근 완료"}
          color={state === "before" ? "#12B886" : "#4263EB"}
          spring={SPRING}
          onComplete={async () => {
            await new Promise((r) => setTimeout(r, 500));
            if (state === "before") setWorked(2 * 3600 + 13 * 60);
            setState(state === "before" ? "working" : "done");
          }}
        />
      )}
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#fff", paddingBottom: 20, paddingHorizontal: 20 },
  muted: { color: "rgba(0,0,0,0.45)", fontWeight: "600" },
  ringBox: { alignItems: "center", marginTop: 24 },
  clock: { color: "#191F28", fontSize: 44, fontVariant: ["tabular-nums"], fontWeight: "800" },
  status: { borderRadius: 99, marginTop: 4, paddingHorizontal: 12, paddingVertical: 5 },
  statusText: { color: "#fff", fontWeight: "700" },
  bars: { alignItems: "flex-end", flexDirection: "row", height: 110, marginTop: 28 },
  barCol: { alignItems: "center", flex: 1, gap: 4, justifyContent: "flex-end" },
  bar: { borderTopLeftRadius: 6, borderTopRightRadius: 6, width: 24 },
  barLabel: { color: "rgba(0,0,0,0.45)", fontSize: 11 },
  again: { alignItems: "center", height: 56, justifyContent: "center" },
  againText: { color: "#6B7684", fontSize: 15, fontWeight: "700" },
});
`,
  );

const FRAMES: Partial<Record<FrameKind, (name: string) => FrameCode>> = {
  game,
  clock,
};

export const RN_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function rnFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`React Native 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
