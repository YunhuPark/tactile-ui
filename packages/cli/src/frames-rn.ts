// 분야별 첫 화면 — React Native. 각 화면은 Frame 컴포넌트 하나와 F 로 시작하는 보조 컴포넌트로 이뤄진다.
// 앱 뼈대(AppShell.tsx) 끝에 붙는다. 뼈대의 이름과 겹치지 않게 맨 바깥 이름은 모두 F 로 시작한다(F_상수 · fHelper · FComponent).
// 뼈대의 BRAND · SPRING · Haptics 를 그대로 쓰고, 스타일은 fs 에 따로 둔다.
// 기법은 같은 폴더의 Tactile 템플릿을 불러 쓰고(motions 에 적은 것), 템플릿이 없는 손맛은 여기서 직접 그린다.

import { bookFrame, type FrameKind } from "./frames.js";

export type FrameCode = { imports: string[]; motions: string[]; code: string };

/** 템플릿 id → import 줄 */
const IMPORT: Record<string, string> = {
  "rolling-counter": `import { RollingCounter } from "./RollingCounter";`,
  "slide-to-act": `import { SlideToAct } from "./SlideToAct";`,
  "snapping-sheet": `import { SnappingSheet, type SnappingSheetHandle } from "./SnappingSheet";`,
  "collapsing-sliver-header": `import { CollapsingHeaderScrollView } from "./CollapsingHeader";`,
  "hero-card": `import { HeroCard } from "./HeroCard";`,
  "swipe-action-row": `import { SwipeActionRow, type SwipeAction, type SwipeActionRowHandle } from "./SwipeActionRow";`,
  "morphing-action-button": `import { MorphingActionButton } from "./MorphingActionButton";`,
  "spring-toggle": `import { SpringToggle } from "./SpringToggle";`,
  "rubber-band-refresh": `import { RubberBandScrollView } from "./RubberBandRefresh";`,
  "tactile-keypad": `import { PinInput, TactileKeypad, type PinInputHandle } from "./TactileKeypad";`,
  "haptic-slider": `import { HapticSlider, HapticStepper } from "./HapticSlider";`,
  "scrubbing-chart": `import { ScrubbingChart, type ChartPoint } from "./ScrubbingChart";`,
  "confetti-burst": `import { ConfettiBurst, type ConfettiBurstHandle } from "./ConfettiBurst";`,
  "swipe-card-deck": `import { SwipeCardDeck, type SwipeDirection, type SwipeCardDeckHandle } from "./SwipeCardDeck";`,
  "context-menu": `import { TactileContextMenu, type TactileMenuAction, type TactileContextMenuHandle } from "./ContextMenu";`,
  "floating-pill": `import { FloatingPillHost, type PillContent, type FloatingPillHandle } from "./FloatingPill";`,
  "magnetic-fab": `import { MagneticFab } from "./MagneticFab";`,
  "skeleton-shimmer": `import { Shimmer, SkeletonBox, SkeletonText, SkeletonSwitcher } from "./SkeletonShimmer";`,
  "container-transform": `import { ContainerTransform } from "./ContainerTransform";`,
  "sticky-tab-sync": `import { StickyTabSync, type TabSection } from "./StickyTabSync";`,
  "pinch-zoom": `import { PinchZoom } from "./PinchZoom";`,
  "scrollytelling-bento": `import { ScrollytellingBento, type BentoStep } from "./ScrollytellingBento";`,
  "parallax-card": `import { ParallaxScrollView, ParallaxCard } from "./ParallaxCard";`,
  "stacked-card-modal": `import { useStackedCardModal, StackedCardScope } from "./StackedCardModal";`,
  "reorder-list": `import { moveItem, ReorderList } from "./ReorderList";`,
  "undo-snackbar": `import { UndoSnackbarHost, type UndoSnackbarHandle } from "./UndoSnackbar";`,
  "expandable-tile": `import { ExpandableTile } from "./ExpandableTile";`,
  "shake-field": `import { ShakeField, type ShakeFieldHandle } from "./ShakeField";`,
  "snap-carousel": `import { SnapCarousel } from "./SnapCarousel";`,
  "filter-chips": `import { FilterChips, FilterFade } from "./FilterChips";`,
  "wheel-picker": `import { WheelPicker } from "./WheelPicker";`,
  "double-tap-like": `import { DoubleTapLike } from "./DoubleTapLike";`,
  "coach-mark": `import { CoachMarkHost, type CoachStep } from "./CoachMark";`,
  "onboarding-intro": `import { OnboardingIntro, type IntroPage } from "./OnboardingIntro";`,
  "gooey-segmented": `import { GooeySegmentedControl } from "./GooeySegmented";`,
  "fan-card-stack": `import { FanCardStack } from "./FanCardStack";`,
  "progress-ring": `import { ProgressRing } from "./ProgressRing";`,
  "live-tracker": `import { LiveTracker } from "./LiveTracker";`,
  "step-wizard": `import { StepWizard, type WizardStep } from "./StepWizard";`,
  "flip-card": `import { FlipCard } from "./FlipCard";`,
  "streaming-text": `import { StreamingText } from "./StreamingText";`,
  "value-flash": `import { ValueFlash } from "./ValueFlash";`,
  "breathing-circle": `import { BreathingCircle } from "./BreathingCircle";`,
  "floating-hearts": `import { FloatingHearts } from "./FloatingHearts";`,
  "mini-player": `import { MiniPlayer } from "./MiniPlayer";`,
  "drag-pin": `import { DragPin, type PinSpot } from "./DragPin";`,
  "scan-frame": `import { ScanFrame } from "./ScanFrame";`,
  "hold-compare": `import { HoldCompare } from "./HoldCompare";`,
  "page-turn": `import { PageTurn } from "./PageTurn";`,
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
      <Animated.View style={[fs.bouncy, { height, backgroundColor: color, boxShadow: \`0 6px 0 \${shadow}\`, transform: [{ scale }] }]}>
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
const F_PEEK: Record<string, string> = { 모험: "🗺️ 별숲으로 출발! 도착하면 알려 드려요", 상점: "🛒 오늘의 특가 3개 · 자정에 바뀌어요", 가방: "🧪 물약 2 · 🗝️ 열쇠 1 · 🪙 코인", 친구: "🟢 지금 접속 중 2명 · 함께 모험 가능" };

function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const lid = useRef(new Animated.Value(0)).current;
  const [coins, setCoins] = useState(1240);
  const [open, setOpen] = useState(false);
  const [peek, setPeek] = useState<string | null>(null);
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
    setPeek((p) => (p === "모험" ? null : "모험")); // 실제 앱: 모험 화면으로 넘어간다
  };
  const rotate = shake.interpolate({ inputRange: [-1, 1], outputRange: ["-12deg", "12deg"] });
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.fill, gradient("#312E81", "#1E1B4B", 180), { paddingTop: topInset + 8 }]}>
        <View style={fs.gameTop}>
          <View style={fs.coinPill}>
            <Text style={fs.coinIcon}>🪙</Text>
            <RollingCounter value={coins} style={fs.coinText} />
          </View>
          <View style={fs.level}>
            <Text style={fs.levelText}>레벨 12</Text>
            <View style={fs.levelTrack}>
              <View style={fs.levelFill} />
            </View>
          </View>
        </View>
        <Text style={fs.gameTitle}>{open ? "+120 코인!" : "오늘의 보상 상자"}</Text>
        <Text style={fs.gameSub}>{open ? "내일 또 열 수 있어요" : "눌러서 열어 보세요"}</Text>
        <View style={fs.boxArea}>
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
                    {["🪙", "💎", "⭐", "🪙", "🪙"][j]}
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
                <FBouncy label={t} color={peek === t ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.16)"} ink="#fff" shadow="#000" onPress={() => setPeek((p) => (p === t ? null : t))} />
              </View>
            ))}
          </View>
          {peek && <Text style={fs.peek}>{F_PEEK[peek]}</Text>}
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
  level: { alignItems: "center", flexDirection: "row", gap: 8 },
  levelText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  levelTrack: { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 4, height: 8, overflow: "hidden", width: 80 },
  levelFill: { backgroundColor: "#FCD34D", height: 8, width: "66%" },
  gameTop: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16 },
  coinPill: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 99, flexDirection: "row", gap: 6, paddingHorizontal: 12, paddingVertical: 6 },
  coinIcon: { fontSize: 15 },
  coinText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  gameTitle: { color: "#fff", fontSize: 22, fontWeight: "800", marginTop: 24, textAlign: "center" },
  gameSub: { color: "rgba(255,255,255,0.6)", marginTop: 4, textAlign: "center" },
  boxArea: { alignItems: "center", flex: 1, paddingTop: 16 },
  box: { height: 210, width: 220 },
  boxBody: { alignItems: "center", backgroundColor: "#D97706", borderColor: "#92400E", borderRadius: 18, borderWidth: 4, bottom: 0, height: 120, left: 16, position: "absolute", right: 16 },
  boxLid: { alignItems: "center", backgroundColor: "#F59E0B", borderColor: "#92400E", borderRadius: 16, borderWidth: 4, height: 56, left: 4, position: "absolute", right: 4, top: 40 },
  band: { backgroundColor: "#FCD34D", height: "100%", width: 24 },
  coinPop: { color: "#FCD34D", fontSize: 28, left: 96, position: "absolute", top: 90 },
  gameButtons: { gap: 12, paddingBottom: 20, paddingHorizontal: 16 },
  peek: { backgroundColor: "rgba(0,0,0,0.25)", borderRadius: 14, color: "#fff", fontSize: 14, fontWeight: "600", overflow: "hidden", paddingHorizontal: 16, paddingVertical: 12 },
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
          <Text style={fs.clock}>
            {\`\${two(Math.floor(sec / 3600) % 24)}:\${two(Math.floor(sec / 60) % 60)}\`}
            <Text style={fs.sec}>:{two(sec % 60)}</Text>
          </Text>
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
          color={BRAND}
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
  sec: { color: "rgba(0,0,0,0.35)", fontSize: 20 },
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

/* ───────────── 승부 예측 ───────────── */

const match = () =>
  frame(
    ["value-flash", "confetti-burst"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
const F_GOALS: Record<number, 0 | 1> = { 23: 0, 61: 1, 84: 0 };
const F_TEAMS = ["푸른 늑대", "붉은 매"];

function FTeam({ j }: { j: number }) {
  return (
    <View style={fs.team}>
      <View style={[fs.badge, { backgroundColor: j === 0 ? "#3B82F6" : "#EF4444" }]} />
      <Text style={fs.teamName}>{F_TEAMS[j]}</Text>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 점수가 바뀌면 번쩍, 맞히면 축하 */
function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const [min, setMin] = useState(0);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [pick, setPick] = useState<number | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const pop = useRef(new Animated.Value(0)).current;
  const result = score[0] > score[1] ? 0 : score[0] === score[1] ? 1 : 2;
  const done = min >= 90;
  useEffect(() => {
    if (done) {
      if (pick === result) confetti.current?.burst();
      return;
    }
    const id = setTimeout(() => {
      const m = min + 1;
      setMin(m);
      if (m in F_GOALS) {
        const t = F_GOALS[m];
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setScore((s) => (t === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
        setGoal(F_TEAMS[t]);
        pop.setValue(0);
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 400, damping: 12, mass: 1 }).start();
        setTimeout(() => setGoal(null), 1400);
      }
    }, 180);
    return () => clearTimeout(id);
    // 경기가 끝났을 때 한 번만 축하한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min]);
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.fill, gradient("#0B1F14", "#000000", 180), { paddingTop: topInset + 8 }]}>
        <Text style={fs.sub}>{done ? "동네 리그 · 경기 끝" : \`동네 리그 · 후반 \${min}'\`}</Text>
        <View style={fs.board}>
          <FTeam j={0} />
          <ValueFlash value={score[0]} label={F_TEAMS[0] + " 점수"} up="#22C55E" style={fs.big} />
          <Text style={[fs.big, fs.colon]}>:</Text>
          <ValueFlash value={score[1]} label={F_TEAMS[1] + " 점수"} up="#22C55E" style={fs.big} />
          <FTeam j={1} />
        </View>
        <View style={fs.track}>
          <View style={[fs.trackFill, { width: \`\${(min / 90) * 100}%\` }]} />
        </View>
        <Text style={fs.ask}>{done ? (pick === null ? "다음 경기에 맞혀 봐요" : pick === result ? "맞혔어요! +500P" : "아쉽게 틀렸어요") : "누가 이길까요?"}</Text>
        <View style={fs.picks}>
          {["푸른 늑대 승", "무승부", "붉은 매 승"].map((t, j) => (
            <Pressable
              key={t}
              accessibilityRole="button"
              accessibilityState={{ selected: pick === j, disabled: done }}
              disabled={done}
              onPress={() => {
                Haptics.selectionAsync();
                setPick(j);
              }}
              style={[fs.pick, pick === j && fs.picked, done && result === j && fs.right]}
            >
              <Text style={[fs.pickText, pick === j && { color: "#000" }]}>{t}</Text>
              <Text style={[fs.pickPct, pick === j && { color: "#000" }]}>{[42, 23, 35][j]}%</Text>
            </Pressable>
          ))}
        </View>
        <View style={fs.fill} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setPick(null);
            setScore([0, 0]);
            setMin(0);
          }}
          style={fs.again}
        >
          <Text style={fs.sub}>경기 다시 보기</Text>
        </Pressable>
        {goal && (
          <Animated.View pointerEvents="none" style={[fs.goal, { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }]}>
            <Text style={fs.goalText}>골!</Text>
            <Text style={fs.teamName}>{goal}</Text>
          </Animated.View>
        )}
      </View>
    </ConfettiBurst>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  sub: { color: "rgba(255,255,255,0.55)", textAlign: "center" },
  board: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 22, flexDirection: "row", justifyContent: "space-evenly", marginHorizontal: 16, marginTop: 12, paddingVertical: 24 },
  team: { alignItems: "center", gap: 8, width: 76 },
  badge: { borderRadius: 24, height: 48, width: 48 },
  teamName: { color: "#fff", fontSize: 13, fontWeight: "700", textAlign: "center" },
  big: { color: "#fff", fontSize: 52, fontVariant: ["tabular-nums"], fontWeight: "800" },
  colon: { color: "rgba(255,255,255,0.3)" },
  track: { backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 2, height: 4, marginHorizontal: 16, marginTop: 8, overflow: "hidden" },
  trackFill: { backgroundColor: "#22C55E", height: 4 },
  ask: { color: "#fff", fontSize: 16, fontWeight: "700", marginHorizontal: 16, marginTop: 24 },
  picks: { flexDirection: "row", gap: 8, marginHorizontal: 16, marginTop: 12 },
  pick: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.1)", borderColor: "transparent", borderRadius: 14, borderWidth: 2, flex: 1, height: 58, justifyContent: "center" },
  picked: { backgroundColor: "#22C55E" },
  right: { borderColor: "#FACC15" },
  pickText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  pickPct: { color: "rgba(255,255,255,0.6)", fontSize: 11, fontWeight: "600" },
  again: { alignItems: "center", height: 48, justifyContent: "center", marginBottom: 12 },
  goal: { alignItems: "center", left: 0, position: "absolute", right: 0, top: "38%" },
  goalText: { color: "#FACC15", fontSize: 60, fontStyle: "italic", fontWeight: "900" },
});
`,
  );

/* ───────────── 악기 ───────────── */

const piano = () =>
  frame(
    ["progress-ring"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_SONG = ["도", "도", "솔", "솔", "라", "라", "솔", "파", "파", "미", "미", "레", "레", "도"];
const F_KEYS = ["도", "레", "미", "파", "솔", "라", "시"];

/** 분야 화면 — 첫 탭. 건반을 맞게 누르면 음표가 초록, 틀리면 빨강 */
function Frame({ topInset }: { topInset: number }) {
  const lane = useRef<ScrollView>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const press = (k: string) => {
    if (at >= F_SONG.length) return;
    if (F_SONG[at] === k) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setAt(at + 1);
      setMiss(null);
      lane.current?.scrollTo({ x: Math.max(0, (at + 1) * 56 - 140), animated: true });
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setWrong((w) => w + 1);
      setMiss(at);
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 350, useNativeDriver: true }).start();
    }
  };
  const acc = at ? at / (at + wrong) : 1;
  return (
    <View style={[fs.fill, { backgroundColor: "#111827", paddingTop: topInset + 8 }]}>
      <View style={fs.head}>
        <ProgressRing progress={at / F_SONG.length} label={\`진도 \${at}/\${F_SONG.length}\`} size={60} strokeWidth={6} color="#34D399" trackColor="rgba(255,255,255,0.1)" spring={SPRING}>
          <Text style={fs.small}>
            {at}/{F_SONG.length}
          </Text>
        </ProgressRing>
        <View>
          <Text style={fs.title}>작은 별</Text>
          <Text style={fs.muted}>정확도 {Math.round(acc * 100)}%</Text>
        </View>
      </View>
      <ScrollView ref={lane} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.lane} style={fs.laneBox}>
        {F_SONG.map((n, j) => {
          const now = j === at;
          const bg = j < at ? "#10B981" : now && miss === j ? "#EF4444" : now ? "#FBBF24" : "rgba(255,255,255,0.1)";
          const x = now && miss === j ? shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -6, 6, -4, 4, 0] }) : 0;
          return (
            <Animated.View key={j} style={[fs.note, { backgroundColor: bg, transform: [{ translateX: x }, { scale: now ? 1.2 : 1 }] }]}>
              <Text style={[fs.noteText, now && { color: "#111" }]}>{n}</Text>
            </Animated.View>
          );
        })}
      </ScrollView>
      <Text style={[fs.muted, fs.center]}>{at >= F_SONG.length ? "다 쳤어요!" : \`다음 음: \${F_SONG[at]}\`}</Text>
      <View style={fs.fill} />
      <View style={fs.keys}>
        {F_KEYS.map((k) => (
          <Pressable key={k} accessibilityRole="button" accessibilityLabel={k} onPressIn={() => press(k)} style={({ pressed }) => [fs.key, pressed && fs.keyDown]}>
            <Text style={fs.keyText}>{k}</Text>
          </Pressable>
        ))}
        {[0, 1, 3, 4, 5].map((j) => (
          <View key={j} pointerEvents="none" style={[fs.black, { left: \`\${((j + 1) / 7) * 100 - 4.5}%\` }]} />
        ))}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  head: { alignItems: "center", flexDirection: "row", gap: 14, paddingHorizontal: 16 },
  small: { color: "#fff", fontSize: 12, fontWeight: "700" },
  title: { color: "#fff", fontSize: 19, fontWeight: "800" },
  muted: { color: "rgba(255,255,255,0.55)" },
  center: { textAlign: "center" },
  laneBox: { flexGrow: 0, marginTop: 24 },
  lane: { alignItems: "center", gap: 8, height: 80, paddingHorizontal: 140 },
  note: { alignItems: "center", borderRadius: 23, height: 46, justifyContent: "center", width: 46 },
  noteText: { color: "#fff", fontWeight: "700" },
  keys: { flexDirection: "row", gap: 2, height: 200, marginBottom: 12, marginHorizontal: 8 },
  key: { alignItems: "center", backgroundColor: "#fff", borderBottomLeftRadius: 10, borderBottomRightRadius: 10, flex: 1, justifyContent: "flex-end", paddingBottom: 12 },
  keyDown: { backgroundColor: "#E5E7EB", transform: [{ translateY: 4 }] },
  keyText: { color: "rgba(0,0,0,0.55)", fontWeight: "700" },
  black: { backgroundColor: "#000", borderBottomLeftRadius: 6, borderBottomRightRadius: 6, height: 110, position: "absolute", top: 0, width: "9%" },
});
`,
  );

/* ───────────── 운세 ───────────── */

const tarot = () =>
  frame(
    ["fan-card-stack", "flip-card", "streaming-text"],
    [react("useState"), rn("Pressable", "StyleSheet", "Text", "View")],
    `
const F_CARDS = [
  { id: "0", name: "별", mark: "★", text: "오랫동안 바라던 일에 작은 빛이 보여요. 서두르지 말고 오늘은 한 걸음만 내디뎌 보세요." },
  { id: "1", name: "태양", mark: "☀", text: "기운이 넘치는 날이에요. 미뤄 둔 연락을 오늘 해 보면 반가운 답이 올 거예요." },
  { id: "2", name: "달", mark: "☾", text: "마음이 조금 흔들릴 수 있어요. 큰 결정은 내일로 미루고 푹 쉬어요." },
  { id: "3", name: "바퀴", mark: "✺", text: "흐름이 바뀌는 때예요. 새로운 제안이 오면 가볍게 들어 보세요." },
  { id: "4", name: "연인", mark: "♥", text: "가까운 사람과 마음이 통하는 날이에요. 고맙다는 말을 먼저 건네 보세요." },
  { id: "5", name: "탑", mark: "▲", text: "익숙한 방식을 바꿔 볼 때예요. 작은 변화가 큰 숨통이 돼요." },
  { id: "6", name: "세계", mark: "◎", text: "하나가 마무리되고 다음이 열려요. 스스로를 칭찬해 주세요." },
];

function FCardBack() {
  return (
    <View style={fs.back}>
      <View style={fs.backInner}>
        <Text style={fs.backMark}>✦</Text>
      </View>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 부채꼴에서 한 장 고르고 뒤집으면 풀이가 한 글자씩 */
function Frame({ topInset }: { topInset: number }) {
  const [sel, setSel] = useState(3);
  const [drawn, setDrawn] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const card = drawn === null ? null : F_CARDS[drawn];
  return (
    <View style={[fs.fill, fs.page, gradient("#1A1033", "#0B0616", 180), { paddingTop: topInset + 8 }]}>
      <Text style={fs.title}>{card ? "오늘의 카드" : "카드 더미를 눌러 펼쳐 보세요"}</Text>
      {!card ? (
        <>
          <View style={fs.center}>
            <FanCardStack items={F_CARDS} keyOf={(c) => c.id} labelOf={(c) => \`\${Number(c.id) + 1}번째 카드\`} renderCard={() => <FCardBack />} selected={sel} onSelect={setSel} cardWidth={150} cardHeight={230} spring={SPRING} />
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setDrawn(sel);
              setFlipped(false);
            }}
            style={fs.draw}
          >
            <Text style={fs.drawText}>이 카드 뽑기</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={fs.cardBox}>
            <FlipCard
              label="뽑은 카드"
              height={290}
              spring={SPRING}
              flipped={flipped}
              onFlip={(v) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                setFlipped(v);
              }}
              front={<FCardBack />}
              back={
                <View style={[fs.face, gradient("#FDE68A", "#F59E0B", 160)]}>
                  <Text style={fs.faceMark}>{card.mark}</Text>
                  <Text style={fs.faceName}>{card.name}</Text>
                </View>
              }
            />
          </View>
          <View style={fs.reading}>
            {flipped ? <StreamingText text={card.text} charsPerSecond={22} style={fs.readText} /> : <Text style={fs.muted}>카드를 눌러 뒤집어 보세요</Text>}
          </View>
          <View style={fs.fill} />
          <Pressable accessibilityRole="button" onPress={() => setDrawn(null)} style={fs.againBox}>
            <Text style={fs.muted}>다시 고르기</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { paddingBottom: 20, paddingHorizontal: 16 },
  title: { color: "#fff", fontSize: 20, fontWeight: "800", textAlign: "center" },
  center: { alignItems: "center", flex: 1, justifyContent: "center" },
  back: { backgroundColor: "#3B1A7A", borderColor: "rgba(196,181,253,0.6)", borderRadius: 16, borderWidth: 2, flex: 1, padding: 8 },
  backInner: { alignItems: "center", borderColor: "rgba(196,181,253,0.4)", borderRadius: 10, borderWidth: 1, flex: 1, justifyContent: "center" },
  backMark: { color: "#C4B5FD", fontSize: 28 },
  draw: { alignItems: "center", backgroundColor: "#7C3AED", borderRadius: 28, height: 56, justifyContent: "center" },
  drawText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  cardBox: { alignSelf: "center", marginTop: 20, width: 190 },
  face: { alignItems: "center", borderRadius: 16, flex: 1, justifyContent: "center" },
  faceMark: { color: "#451A03", fontSize: 64 },
  faceName: { color: "#451A03", fontSize: 22, fontWeight: "800" },
  reading: { backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 18, marginTop: 20, minHeight: 96, padding: 16 },
  readText: { color: "#fff", fontSize: 15, lineHeight: 24 },
  muted: { color: "rgba(255,255,255,0.5)" },
  againBox: { alignItems: "center", height: 44, justifyContent: "center" },
});
`,
  );

/* ───────────── 공부 ───────────── */

const lesson = () =>
  frame(
    ["rolling-counter"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
const F_QUIZ = [
  { q: "'사과'를 영어로?", a: ["apple", "orange", "grape"], ok: 0 },
  { q: "'고양이'를 영어로?", a: ["dog", "cat", "bird"], ok: 1 },
  { q: "'물'을 영어로?", a: ["fire", "tree", "water"], ok: 2 },
  { q: "'책'을 영어로?", a: ["book", "desk", "pen"], ok: 0 },
  { q: "'하늘'을 영어로?", a: ["sea", "sky", "sun"], ok: 1 },
];

/** 분야 화면 — 첫 탭. 연속 학습 불꽃, 틀리면 흔들림, 연속 정답 진동 */
function Frame({ topInset }: { topInset: number }) {
  const shake = useRef(new Animated.Value(0)).current;
  const [k, setK] = useState(0);
  const [combo, setCombo] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const [hit, setHit] = useState<number | null>(null);
  const done = k >= F_QUIZ.length;
  const answer = (j: number) => {
    if (hit !== null) return;
    if (j === F_QUIZ[k].ok) {
      // 연속으로 맞힐수록 진동이 세진다
      const style = combo >= 4 ? Haptics.ImpactFeedbackStyle.Heavy : combo >= 2 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
      Haptics.impactAsync(style);
      setHit(j);
      setCombo((c) => c + 1);
      setTimeout(() => {
        setHit(null);
        setMiss(null);
        setK((x) => x + 1);
      }, 550);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setMiss(j);
      setCombo(0);
      shake.setValue(0);
      Animated.timing(shake, { toValue: 1, duration: 420, useNativeDriver: true }).start();
    }
  };
  const x = shake.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1], outputRange: [0, -14, 14, -10, 10, -4, 0] });
  return (
    <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
      <View style={fs.top}>
        <View style={fs.streak}>
          <Text style={[fs.flame, !done && fs.cold]}>🔥</Text>
          <RollingCounter value={done ? 13 : 12} suffix="일" style={fs.streakText} />
        </View>
        <View style={fs.bar}>
          <View style={[fs.barFill, { width: \`\${(k / F_QUIZ.length) * 100}%\` }]} />
        </View>
      </View>
      <View style={fs.comboBox}>{combo >= 2 && !done && <Text style={fs.combo}>{combo} 콤보!</Text>}</View>
      {!done ? (
        <Animated.View style={{ transform: [{ translateX: x }] }}>
          <Text style={fs.hint}>알맞은 말을 고르세요</Text>
          <Text style={fs.q}>{F_QUIZ[k].q}</Text>
          {F_QUIZ[k].a.map((a, j) => (
            <Pressable
              key={a}
              accessibilityRole="button"
              onPress={() => answer(j)}
              style={[fs.answer, hit === j && fs.hit, miss === j && fs.miss]}
            >
              <Text style={fs.answerText}>{a}</Text>
            </Pressable>
          ))}
        </Animated.View>
      ) : (
        <View style={fs.doneBox}>
          <Text style={fs.bigFlame}>🔥</Text>
          <Text style={[fs.q, fs.center]}>13일 연속 학습!</Text>
          <Text style={[fs.hint, fs.center]}>오늘 공부를 마쳤어요</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setK(0);
              setCombo(0);
            }}
            style={fs.again}
          >
            <Text style={fs.againText}>한 번 더</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#fff", paddingHorizontal: 16 },
  top: { alignItems: "center", flexDirection: "row", gap: 12 },
  streak: { alignItems: "center", backgroundColor: "#FFF4E6", borderRadius: 99, flexDirection: "row", gap: 4, paddingHorizontal: 12, paddingVertical: 6 },
  flame: { fontSize: 20 },
  cold: { opacity: 0.4 },
  streakText: { color: "#E8590C", fontSize: 16, fontWeight: "800" },
  bar: { backgroundColor: "#F1F3F5", borderRadius: 6, flex: 1, height: 12, overflow: "hidden" },
  barFill: { backgroundColor: "#58CC02", height: 12 },
  comboBox: { alignItems: "center", height: 36, justifyContent: "center" },
  combo: { backgroundColor: "#58CC02", borderRadius: 99, color: "#fff", fontWeight: "800", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 4 },
  hint: { color: "rgba(0,0,0,0.4)", fontSize: 13, fontWeight: "700" },
  q: { color: "#191F28", fontSize: 26, fontWeight: "800", marginBottom: 24, marginTop: 4 },
  center: { textAlign: "center" },
  answer: { alignItems: "center", backgroundColor: "#fff", borderBottomWidth: 4, borderColor: "#E5E5E5", borderRadius: 16, borderWidth: 2, height: 56, justifyContent: "center", marginBottom: 10 },
  hit: { backgroundColor: "#D7FFB8", borderColor: "#58CC02" },
  miss: { backgroundColor: "#FFDFE0", borderColor: "#FF4B4B" },
  answerText: { color: "#191F28", fontSize: 18, fontWeight: "700" },
  doneBox: { alignItems: "stretch", gap: 4 },
  bigFlame: { fontSize: 90, textAlign: "center" },
  again: { alignItems: "center", backgroundColor: "#58CC02", borderRadius: 16, height: 52, justifyContent: "center", marginTop: 20 },
  againText: { color: "#fff", fontSize: 17, fontWeight: "800" },
});
`,
  );

/* ───────────── 기부 ───────────── */

const donate = () =>
  frame(
    ["progress-ring", "rolling-counter", "confetti-burst"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
const F_GOAL = 10;

/** 분야 화면 — 첫 탭. 누를 때마다 게이지가 차고, 다 차면 축하 */
function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const bump = useRef(new Animated.Value(1)).current;
  const [mine, setMine] = useState(0);
  const [all, setAll] = useState(8_412_300);
  const full = mine >= F_GOAL;
  const tap = () => {
    if (full) return;
    const next = mine + 1;
    setMine(next);
    setAll((a) => a + 100);
    bump.setValue(0.85);
    Animated.spring(bump, { toValue: 1, useNativeDriver: true, stiffness: 600, damping: 12, mass: 1 }).start();
    if (next >= F_GOAL) confetti.current?.burst(); // 터질 때 heavyImpact 가 함께 울린다
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
        <View style={fs.card}>
          <View style={[fs.photo, gradient("#8CE99A", "#2B8A3E", 160)]} />
          <View style={fs.cardBody}>
            <Text style={fs.title}>산불 난 숲에 나무 심기</Text>
            <View style={fs.row}>
              <Text style={fs.muted}>모인 돈 </Text>
              <RollingCounter value={all} suffix="원" style={fs.muted} />
              <Text style={fs.muted}> · 목표 1,000만 원</Text>
            </View>
            <View style={fs.bar}>
              <View style={[fs.barFill, { width: \`\${(all / 10_000_000) * 100}%\` }]} />
            </View>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={\`눌러서 100원 기부, \${mine}/\${F_GOAL}\`} onPress={tap} style={fs.ringBox}>
          <ProgressRing progress={mine / F_GOAL} label={\`\${mine}/\${F_GOAL}\`} size={200} strokeWidth={16} color="#40C057" spring={SPRING}>
            <Animated.View style={[fs.ringInner, { transform: [{ scale: bump }] }]}>
              <Text style={fs.sprout}>{full ? "🌳" : "🌱"}</Text>
              <Text style={fs.ringText}>{full ? "한 그루 심었어요!" : "눌러서 100원"}</Text>
            </Animated.View>
          </ProgressRing>
        </Pressable>
        <Text style={[fs.muted, fs.center]}>{full ? "내일 또 와서 심어 주세요" : \`\${F_GOAL - mine}번 더 누르면 나무 한 그루\`}</Text>
      </View>
    </ConfettiBurst>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#F3FBF5", paddingHorizontal: 16 },
  card: { backgroundColor: "#fff", borderRadius: 22, overflow: "hidden" },
  photo: { height: 140 },
  cardBody: { gap: 4, padding: 16 },
  title: { color: "#191F28", fontSize: 18, fontWeight: "800" },
  row: { alignItems: "center", flexDirection: "row" },
  muted: { color: "rgba(0,0,0,0.5)" },
  center: { marginTop: 12, textAlign: "center" },
  bar: { backgroundColor: "rgba(0,0,0,0.08)", borderRadius: 4, height: 8, marginTop: 6, overflow: "hidden" },
  barFill: { backgroundColor: "#2B8A3E", height: 8 },
  ringBox: { alignItems: "center", marginTop: 28 },
  ringInner: { alignItems: "center" },
  sprout: { fontSize: 44 },
  ringText: { color: "#191F28", fontWeight: "700" },
});
`,
  );

/* ───────────── 그림·글쓰기 ───────────── */

const draw = () =>
  frame(
    ["undo-snackbar"],
    [react("useRef", "useState"), rn("PanResponder", "Pressable", "StyleSheet", "Text", "View", "type GestureResponderEvent")],
    `
type FPoint = { x: number; y: number };
type FStroke = { color: string; width: number; points: FPoint[] };
const F_INKS = ["#191F28", "#E03131", "#1C7ED6", "#2F9E44", "#F59F00"];

/** 선 하나를 짧은 막대들로 그린다(따로 그림 라이브러리를 쓰지 않는다). 실제 앱에서는 react-native-svg 의 Path 가 낫다. */
function FLine({ stroke }: { stroke: FStroke }) {
  return (
    <>
      {stroke.points.map((p, i) => {
        const q = stroke.points[Math.max(0, i - 1)];
        const len = Math.hypot(p.x - q.x, p.y - q.y) + stroke.width; // 둥근 끝이 겹쳐 이어진 선으로 보인다
        const angle = Math.atan2(p.y - q.y, p.x - q.x);
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              left: (p.x + q.x) / 2 - len / 2,
              top: (p.y + q.y) / 2 - stroke.width / 2,
              width: len,
              height: stroke.width,
              borderRadius: stroke.width / 2,
              backgroundColor: stroke.color,
              transform: [{ rotate: \`\${angle}rad\` }],
            }}
          />
        );
      })}
    </>
  );
}

const fStroke = (color: string, width: number, pts: number[][]): FStroke => ({ color, width, points: pts.map(([x, y]) => ({ x, y })) });

/** 분야 화면 — 첫 탭. 두 손가락으로 톡 치면 되돌리기, 벌리면 확대 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [lines, setLines] = useState<FStroke[]>([
    fStroke("#1C7ED6", 6, [[60, 120], [71, 111], [83, 105], [96, 103], [108, 103], [121, 105], [135, 109], [149, 114], [162, 119], [177, 124], [191, 128], [206, 131], [220, 133], [235, 132], [250, 128], [265, 121], [280, 110]]),
    fStroke("#F59F00", 10, [[90, 260], [103, 251], [117, 244], [130, 238], [143, 234], [157, 233], [170, 232], [183, 234], [197, 238], [210, 243], [223, 250], [237, 259], [250, 270]]),
  ]);
  const [gone, setGone] = useState<FStroke[]>([]);
  const [ink, setInk] = useState(0);
  const [width, setWidth] = useState(6);
  const [scale, setScale] = useState(1);
  const touch = useRef({ max: 0, moved: false, at: 0, pinch: 0, from: 1 });
  const now = useRef({ ink, width, scale, lines });
  now.current = { ink, width, scale, lines };
  const back = () => {
    const l = now.current.lines;
    if (!l.length) return;
    const last = l[l.length - 1];
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLines((l) => l.filter((x) => x !== last));
    setGone((g) => [...g, last]);
    undo.current?.show("한 획 되돌렸어요", () => {
      setGone((g) => g.filter((x) => x !== last));
      setLines((ll) => [...ll, last]);
    });
  };
  const redo = () => {
    if (!gone.length) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLines((l) => [...l, gone[gone.length - 1]]);
    setGone((g) => g.slice(0, -1));
  };
  const at = (e: GestureResponderEvent) => ({ x: e.nativeEvent.locationX / now.current.scale, y: e.nativeEvent.locationY / now.current.scale });
  const spread = (e: GestureResponderEvent) => {
    const [a, b] = e.nativeEvent.touches;
    return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        touch.current = { max: e.nativeEvent.touches.length || 1, moved: false, at: e.nativeEvent.timestamp, pinch: 0, from: now.current.scale };
        if (touch.current.max >= 2) return; // 두 손가락이 한꺼번에 닿으면 그리지 않는다
        const p = at(e);
        setLines((l) => [...l, { color: F_INKS[now.current.ink], width: now.current.width, points: [p] }]);
      },
      // 두 번째 손가락이 닿는 순간 그리던 점을 지운다. 움직이지 않고 톡 치면 move 가 오지 않는다.
      onPanResponderStart: (e) => {
        const t = touch.current;
        const n = e.nativeEvent.touches.length;
        if (n >= 2 && t.max < 2) setLines((l) => l.slice(0, -1));
        t.max = Math.max(t.max, n);
      },
      onPanResponderMove: (e, g) => {
        const t = touch.current;
        const n = e.nativeEvent.touches.length;
        if (Math.hypot(g.dx, g.dy) > 6) t.moved = true;
        if (n >= 2) {
          const d = spread(e);
          if (t.pinch && Math.abs(d - t.pinch) > 8) t.moved = true; // 벌리기는 톡 치기가 아니다
          if (!t.pinch) t.pinch = d;
          else setScale(Math.min(3, Math.max(1, (t.from * d) / t.pinch)));
        } else if (t.max < 2) {
          const p = at(e);
          setLines((l) => (l.length ? [...l.slice(0, -1), { ...l[l.length - 1], points: [...l[l.length - 1].points, p] }] : l));
        }
      },
      onPanResponderRelease: (e) => {
        const t = touch.current;
        // 두 손가락으로 짧게 톡: 되돌리기
        if (t.max >= 2 && !t.moved && e.nativeEvent.timestamp - t.at < 300) back();
      },
    }),
  ).current;
  return (
    <UndoSnackbarHost ref={undo} bottom={64}>
      <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
        <View style={fs.tools}>
          {F_INKS.map((c, j) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={\`색 \${j + 1}\`}
              accessibilityState={{ selected: ink === j }}
              onPress={() => {
                Haptics.selectionAsync();
                setInk(j);
              }}
              style={[fs.ink, { backgroundColor: c }, ink === j && { boxShadow: \`0 0 0 2px #fff, 0 0 0 4px \${c}\`, transform: [{ scale: 1.15 }] }]}
            />
          ))}
          <View style={fs.fill} />
          {[3, 6, 12].map((w) => (
            <Pressable key={w} accessibilityRole="button" accessibilityLabel={\`굵기 \${w}\`} accessibilityState={{ selected: width === w }} onPress={() => setWidth(w)} style={[fs.width, width === w && fs.widthOn]}>
              <View style={{ width: w + 2, height: w + 2, borderRadius: w, backgroundColor: "rgba(0,0,0,0.7)" }} />
            </Pressable>
          ))}
        </View>
        <View style={fs.canvas} accessibilityLabel="그림판. 두 손가락으로 톡 치면 되돌리기" {...pan.panHandlers}>
          <View pointerEvents="none" style={[fs.layer, { transform: [{ scale }] }]}>
            {lines.map((l, i) => (
              <FLine key={i} stroke={l} />
            ))}
          </View>
          {scale > 1 && <Text style={fs.zoom}>{scale.toFixed(1)}×</Text>}
        </View>
        <View style={fs.foot}>
          <Text style={fs.hint}>두 손가락으로 톡 → 되돌리기 · 벌리면 확대</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="되돌리기" onPress={back} style={fs.round}>
            <Text style={fs.roundText}>↶</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="다시 하기" onPress={redo} style={fs.round}>
            <Text style={fs.roundText}>↷</Text>
          </Pressable>
        </View>
      </View>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#F8F9FA" },
  tools: { alignItems: "center", flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  ink: { borderRadius: 16, height: 32, width: 32 },
  width: { alignItems: "center", borderRadius: 16, height: 32, justifyContent: "center", width: 32 },
  widthOn: { backgroundColor: "#fff" },
  canvas: { backgroundColor: "#fff", borderRadius: 18, flex: 1, marginHorizontal: 12, overflow: "hidden" },
  layer: { ...StyleSheet.absoluteFillObject, transformOrigin: "top left" },
  zoom: { backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 99, color: "#fff", fontSize: 12, fontWeight: "700", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2, position: "absolute", right: 8, top: 8 },
  foot: { alignItems: "center", flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  hint: { color: "rgba(0,0,0,0.4)", flex: 1, fontSize: 12 },
  round: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, elevation: 2, height: 40, justifyContent: "center", shadowOpacity: 0.1, shadowRadius: 4, width: 40 },
  roundText: { fontSize: 18 },
});
`,
  );

/* ───────────── 날씨 ───────────── */

const weather = () =>
  frame(
    ["scrubbing-chart", "rubber-band-refresh"],
    [react("useState"), rn("StyleSheet", "Text", "View")],
    `
const F_TEMPS = [2, 1, 0, 1, 4, 7, 9, 10, 8, 6, 4, 3, 2];
const fSky = (h: number) => (h < 5 ? (["#0B1026", "#1B2A4E"] as const) : h < 7 ? (["#F59F00", "#5C7CFA"] as const) : h < 17 ? (["#4A90D9", "#A5D8FF"] as const) : h < 19 ? (["#F76707", "#7048E8"] as const) : (["#141B3D", "#2C2F6B"] as const));
const fSkyIcon = (h: number) => (h < 6 || h >= 19 ? "🌙" : h < 9 ? "🌤️" : h < 15 ? "☀️" : "⛅");

/** 분야 화면 — 첫 탭. 시간 곡선을 훑으면 하늘이 그 시간으로 바뀐다 */
function Frame({ topInset }: { topInset: number }) {
  const [at, setAt] = useState(6);
  const [upd, setUpd] = useState("10분 전");
  const h = at * 2;
  return (
    <View style={[fs.fill, gradient(fSky(h)[0], fSky(h)[1], 180), { paddingTop: topInset }]}>
      <RubberBandScrollView
        color="#fff"
        contentContainerStyle={fs.scroll}
        onRefresh={async () => {
          await new Promise((r) => setTimeout(r, 800));
          setUpd("방금");
        }}
      >
        <Text style={fs.place}>우리 동네</Text>
        <Text key={at} style={fs.temp}>
          {F_TEMPS[at]}°
        </Text>
        <Text style={fs.line}>
          {fSkyIcon(h)} {h}시 · 최고 10° 최저 0°
        </Text>
        <Text style={fs.small}>업데이트 {upd} · 아래로 당기면 새로 받아요</Text>
        <View style={[fs.glass, fs.chart]}>
          <Text style={fs.label}>시간별 · 곡선을 훑어 보세요</Text>
          <ScrubbingChart
            accessibilityLabel="시간별 기온"
            height={110}
            color="#fff"
            format={(v) => \`\${Math.round(v)}°\`}
            points={F_TEMPS.map((v, j) => ({ label: \`\${j * 2}시\`, value: v }))}
            // 점마다 울리는 진동은 차트가 낸다. 여기서는 하늘만 바꾼다
            onScrub={(i) => i !== null && setAt(i)}
          />
          <View style={fs.hours}>
            {[0, 4, 8, 12, 16, 20, 24].map((x) => (
              <Text key={x} style={fs.hour}>
                {x}시
              </Text>
            ))}
          </View>
        </View>
        <View style={fs.grid}>
          {[
            ["체감", \`\${F_TEMPS[at] - 3}°\`],
            ["습도", "48%"],
            ["바람", "3m/s"],
            ["미세먼지", "좋음"],
          ].map(([k, v]) => (
            <View key={k} style={[fs.glass, fs.cell]}>
              <Text style={fs.label}>{k}</Text>
              <Text style={fs.value}>{v}</Text>
            </View>
          ))}
        </View>
      </RubberBandScrollView>
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingBottom: 24, paddingHorizontal: 20, paddingTop: 8 },
  place: { color: "#fff", fontSize: 18, fontWeight: "600", textAlign: "center" },
  temp: { color: "#fff", fontSize: 88, fontVariant: ["tabular-nums"], fontWeight: "200", lineHeight: 92, textAlign: "center" },
  line: { color: "#fff", fontSize: 16, textAlign: "center" },
  small: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2, textAlign: "center" },
  glass: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 20, padding: 16 },
  chart: { gap: 8, marginTop: 28 },
  hours: { flexDirection: "row", justifyContent: "space-between", marginTop: -8 },
  hour: { color: "rgba(255,255,255,0.75)", fontSize: 11 },
  label: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 12 },
  cell: { width: "47%" },
  value: { color: "#fff", fontSize: 22, fontWeight: "600" },
});
`,
  );

/* ───────────── 예약·집안일 ───────────── */

const booking = (name: string) => {
  const c = bookFrame(name);
  return frame(
    ["wheel-picker", "live-tracker"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_BOOK = ${JSON.stringify(c)};
const F_TIMES = ["10:00", "11:00", "13:00", "14:30", "16:00", "17:30"];
const F_WEEK = ["목", "금", "토", "일", "월", "화", "수"];

/** 분야 화면 — 첫 탭. 고르기 → 날짜 칩·시간 칩 → 확정 → 진행 */
function Frame({ topInset }: { topInset: number }) {
  const [svc, setSvc] = useState<number | null>(null);
  const [date, setDate] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [pick, setPick] = useState(0);
  const [step, setStep] = useState(-1);
  const pop = useRef(new Animated.Value(0)).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const open = (t: string) => date !== null && (date + t.length + Number(t.slice(0, 2))) % 3 !== 0;
  const stage = svc === null ? 0 : !time ? 1 : 2;
  const confirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setStep(0);
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 400, damping: 14, mass: 1 }).start();
    [1, 2].forEach((s) =>
      timers.current.push(
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setStep(s);
        }, 1800 * s),
      ),
    );
  };
  if (step >= 0)
    return (
      <View style={[fs.fill, fs.page, fs.done, { paddingTop: topInset + 24 }]}>
        <Animated.View style={[fs.check, { backgroundColor: F_BOOK.color, transform: [{ scale: pop }] }]}>
          <Text style={fs.checkText}>✓</Text>
        </Animated.View>
        <Text style={fs.doneTitle}>예약했어요</Text>
        <Text style={fs.doneSub}>
          12월 {date}일 {time} · {F_BOOK.services[svc!][0]} · {F_BOOK.wheelItems[pick]}
        </Text>
        <View style={fs.tracker}>
          <LiveTracker steps={F_BOOK.steps} current={step} color={F_BOOK.color} spring={SPRING} />
        </View>
        <View style={fs.fill} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setStep(-1);
            setSvc(null);
            setDate(null);
            setTime(null);
          }}
          style={fs.again}
        >
          <Text style={fs.againText}>새로 예약하기</Text>
        </Pressable>
      </View>
    );
  return (
    <View style={[fs.fill, fs.page, { paddingTop: topInset + 4 }]}>
      <View style={fs.head}>
        <Text style={fs.title}>{F_BOOK.title}</Text>
        <View style={fs.stages}>
          {[0, 1, 2].map((j) => (
            <View key={j} style={[fs.stage, { backgroundColor: j <= stage ? F_BOOK.color : "#E9ECEF" }]} />
          ))}
        </View>
      </View>
      <ScrollView style={fs.fill} contentContainerStyle={fs.body}>
        <Text style={fs.h}>무엇을 할까요?</Text>
        {F_BOOK.services.map(([n, d], j) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityState={{ selected: svc === j }}
            onPress={() => {
              Haptics.selectionAsync();
              setSvc(j);
            }}
            style={({ pressed }) => [fs.svc, { borderColor: svc === j ? F_BOOK.color : "rgba(0,0,0,0.07)", transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          >
            <View style={fs.fill}>
              <Text style={fs.svcName}>{n}</Text>
              <Text style={fs.svcDesc}>{d}</Text>
            </View>
            <View style={[fs.dot, { backgroundColor: svc === j ? F_BOOK.color : "#E9ECEF" }]}>
              <Text style={fs.dotText}>✓</Text>
            </View>
          </Pressable>
        ))}
        {svc !== null && (
          <>
            <Text style={[fs.h, fs.gap]}>{F_BOOK.wheelLabel}</Text>
            <WheelPicker columns={[F_BOOK.wheelItems]} labels={[F_BOOK.wheelLabel]} visible={3} onChange={([v]) => setPick(v)} />
            <Text style={[fs.h, fs.gap]}>날짜</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.dates}>
              {Array.from({ length: 10 }, (_, j) => {
                const d = 18 + j;
                const full = j === 2;
                const on = date === d;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={\`12월 \${d}일\`}
                    accessibilityState={{ selected: on, disabled: full }}
                    disabled={full}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setDate(d);
                      setTime(null);
                    }}
                    style={[fs.date, { backgroundColor: on ? F_BOOK.color : "#F1F3F5", opacity: full ? 0.3 : 1 }]}
                  >
                    <Text style={[fs.dateW, on && fs.white]}>{F_WEEK[j % 7]}</Text>
                    <Text style={[fs.dateD, on && fs.white]}>{d}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {date !== null && (
              <>
                <Text style={[fs.h, fs.gap]}>시간</Text>
                <View style={fs.times}>
                  {F_TIMES.map((t) => {
                    const ok = open(t);
                    const on = time === t;
                    return (
                      <Pressable
                        key={t}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on, disabled: !ok }}
                        disabled={!ok}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setTime(t);
                        }}
                        style={[fs.time, { borderColor: on ? F_BOOK.color : "rgba(0,0,0,0.1)", backgroundColor: on ? F_BOOK.color + "14" : "#fff", opacity: ok ? 1 : 0.3 }]}
                      >
                        <Text style={[fs.timeText, { color: on ? F_BOOK.color : "#191F28", textDecorationLine: ok ? "none" : "line-through" }]}>{t}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
      <View style={fs.bar}>
        <Pressable accessibilityRole="button" disabled={!time} onPress={confirm} style={[fs.cta, { backgroundColor: time ? F_BOOK.color : "#D1D6DB" }]}>
          <Text style={fs.ctaText}>{time ? \`12월 \${date}일 \${time} 예약하기\` : "날짜와 시간을 골라 주세요"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#fff" },
  head: { paddingHorizontal: 20 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  stages: { flexDirection: "row", gap: 4, marginTop: 8 },
  stage: { borderRadius: 3, flex: 1, height: 6 },
  body: { gap: 8, paddingBottom: 24, paddingHorizontal: 20, paddingTop: 16 },
  h: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  gap: { marginTop: 12 },
  svc: { alignItems: "center", borderRadius: 14, borderWidth: 2, flexDirection: "row", paddingHorizontal: 16, paddingVertical: 12 },
  svcName: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  svcDesc: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
  dot: { alignItems: "center", borderRadius: 12, height: 24, justifyContent: "center", width: 24 },
  dotText: { color: "#fff", fontSize: 12 },
  dates: { gap: 8 },
  date: { alignItems: "center", borderRadius: 14, paddingVertical: 8, width: 52 },
  dateW: { color: "rgba(0,0,0,0.45)", fontSize: 11 },
  dateD: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  white: { color: "#fff" },
  times: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  time: { alignItems: "center", borderRadius: 12, borderWidth: 1, height: 44, justifyContent: "center", width: "31%" },
  timeText: { fontSize: 15, fontWeight: "600" },
  bar: { borderColor: "rgba(0,0,0,0.05)", borderTopWidth: 1, padding: 12 },
  cta: { alignItems: "center", borderRadius: 16, height: 56, justifyContent: "center" },
  ctaText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  done: { paddingHorizontal: 20 },
  check: { alignItems: "center", alignSelf: "center", borderRadius: 40, height: 80, justifyContent: "center", width: 80 },
  checkText: { color: "#fff", fontSize: 36 },
  doneTitle: { color: "#191F28", fontSize: 24, fontWeight: "800", marginTop: 16, textAlign: "center" },
  doneSub: { color: "rgba(0,0,0,0.55)", marginTop: 4, textAlign: "center" },
  tracker: { marginTop: 32 },
  again: { alignItems: "center", backgroundColor: "#F2F4F6", borderRadius: 14, height: 48, justifyContent: "center", marginBottom: 16 },
  againText: { color: "rgba(0,0,0,0.6)", fontWeight: "700" },
});
`,
  );
};

/* ───────────── 일정 ───────────── */

const calendar = () =>
  frame(
    ["undo-snackbar"],
    [react("useRef", "useState"), rn("Animated", "LayoutAnimation", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
type FEv = { id: number; t: string; start: number; len: number; c: string };
const F_HOUR = 52;
const F_FROM = 8 * 60;
const fHm = (m: number) => \`\${Math.floor(m / 60)}:\${String(m % 60).padStart(2, "0")}\`;
const fSnap = (px: number) => Math.round(((px / F_HOUR) * 60) / 15) * 15 + F_FROM;

/** 일정 블록: 위아래로 끌면 15분 눈금마다 딸깍, 길게 누르면 메뉴 */
function FBlock({ ev, onMove, onMenu, onDrag }: { ev: FEv; onMove: (start: number) => void; onMenu: () => void; onDrag: (on: boolean) => void }) {
  const [y, setY] = useState<number | null>(null);
  const from = useRef(0);
  const last = useRef(ev.start);
  const top = ((ev.start - F_FROM) / 60) * F_HOUR;
  const now = useRef({ ev, top });
  now.current = { ev, top };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from.current = now.current.top;
        last.current = now.current.ev.start;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onDrag(true);
        setY(from.current);
      },
      onPanResponderMove: (_, g) => {
        const max = 12 * F_HOUR - (now.current.ev.len / 60) * F_HOUR;
        // 움직인 양을 더해 가는 g.dy 는 웹에서 어긋날 수 있다. 시각이 정해지는 곳이라 처음 자리와 바로 견준다
        const v = Math.max(0, Math.min(max, from.current + g.moveY - g.y0));
        setY(v);
        const st = fSnap(v);
        if (st !== last.current) {
          Haptics.selectionAsync(); // 15분 눈금마다 딸깍
          last.current = st;
        }
      },
      onPanResponderRelease: () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        onMove(last.current);
        setY(null);
        onDrag(false);
      },
      onPanResponderTerminate: () => {
        setY(null);
        onDrag(false);
      },
    }),
  ).current;
  const shown = y === null ? ev.start : fSnap(y);
  return (
    <Animated.View
      {...pan.panHandlers}
      style={[fs.block, { top: y ?? top, height: (ev.len / 60) * F_HOUR - 3, backgroundColor: ev.c, zIndex: y === null ? 1 : 5 }, y !== null && fs.lifted]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={\`\${ev.t} \${fHm(ev.start)}부터, 위아래로 끌어 시간 옮기기\`}
        delayLongPress={450}
        onLongPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onMenu();
        }}
        style={fs.fill}
      >
        <Text style={fs.blockTitle}>{ev.t}</Text>
        <Text style={fs.blockTime}>
          {fHm(shown)} – {fHm(shown + ev.len)}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** 분야 화면 — 첫 탭. 블록을 끌어 시간 옮기기, 달 ↔ 주 보기 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [month, setMonth] = useState(true);
  const [day, setDay] = useState(18);
  const [dragging, setDragging] = useState(false);
  const [menu, setMenu] = useState<number | null>(null);
  const [evs, setEvs] = useState<FEv[]>([
    { id: 1, t: "팀 회의", start: 9 * 60 + 30, len: 60, c: "#4263EB" },
    { id: 2, t: "점심 약속", start: 12 * 60, len: 90, c: "#F76707" },
    { id: 3, t: "치과", start: 15 * 60 + 15, len: 45, c: "#0CA678" },
  ]);
  const first = 2; // 이달 1일의 요일
  const days = Array.from({ length: 35 }, (_, j) => j - first + 1);
  const week = Math.floor((day + first - 1) / 7);
  const shown = month ? days : days.slice(week * 7, week * 7 + 7);
  const act = (a: string) => {
    const ev = evs.find((x) => x.id === menu);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMenu(null);
    if (!ev) return;
    if (a === "복제") setEvs((l) => [...l, { ...ev, id: Math.max(...l.map((x) => x.id)) + 1, start: ev.start + 120 }]);
    if (a === "삭제") {
      setEvs((l) => l.filter((x) => x.id !== ev.id));
      undo.current?.show(\`\${ev.t} 지웠어요\`, () => setEvs((l) => [...l, ev]));
    }
  };
  return (
    <UndoSnackbarHost ref={undo}>
      <View style={[fs.fill, fs.page, { paddingTop: topInset + 4 }]}>
        <View style={fs.head}>
          <Text style={fs.month}>12월</Text>
          <View style={fs.seg}>
            {["달", "주"].map((t, j) => (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityState={{ selected: month === (j === 0) }}
                onPress={() => {
                  Haptics.selectionAsync();
                  LayoutAnimation.configureNext(LayoutAnimation.create(320, "easeInEaseOut", "opacity"));
                  setMonth(j === 0);
                }}
                style={[fs.segBtn, month === (j === 0) && fs.segOn]}
              >
                <Text style={[fs.segText, month === (j === 0) && fs.white]}>{t}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={fs.row7}>
          {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
            <Text key={d} style={[fs.cell, fs.wk]}>
              {d}
            </Text>
          ))}
        </View>
        <View style={fs.row7}>
          {shown.map((d) => (
            <View key={d} style={fs.cell}>
              {d >= 1 && d <= 31 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={\`\${d}일\`}
                  accessibilityState={{ selected: d === day }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setDay(d);
                  }}
                  style={[fs.day, d === day && fs.dayOn]}
                >
                  <Text style={[fs.dayText, d === day && fs.white]}>{d}</Text>
                  {[5, 12, 18, 24].includes(d) && d !== day && <View style={fs.mark} />}
                </Pressable>
              )}
            </View>
          ))}
        </View>
        <ScrollView style={fs.timeline} scrollEnabled={!dragging}>
          <View style={{ height: 12 * F_HOUR + 12 }}>
            {Array.from({ length: 13 }, (_, j) => (
              <View key={j} style={[fs.hourRow, { top: j * F_HOUR }]}>
                <Text style={fs.hour}>{j + 8}시</Text>
                <View style={fs.hourLine} />
              </View>
            ))}
            {evs.map((ev) => (
              <FBlock key={ev.id} ev={ev} onDrag={setDragging} onMenu={() => setMenu(ev.id)} onMove={(st) => setEvs((l) => l.map((x) => (x.id === ev.id ? { ...x, start: st } : x)))} />
            ))}
          </View>
        </ScrollView>
        {menu !== null && (
          <Pressable accessibilityLabel="메뉴 닫기" onPress={() => setMenu(null)} style={fs.dim}>
            <View style={fs.menu}>
              {["하루 뒤로", "복제", "삭제"].map((a) => (
                <Pressable key={a} accessibilityRole="button" onPress={() => act(a)} style={fs.menuItem}>
                  <Text style={[fs.menuText, a === "삭제" && { color: "#E03131" }]}>{a}</Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        )}
      </View>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#fff" },
  head: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16 },
  month: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  seg: { backgroundColor: "#F1F3F5", borderRadius: 99, flexDirection: "row", padding: 4 },
  segBtn: { borderRadius: 99, paddingHorizontal: 14, paddingVertical: 4 },
  segOn: { backgroundColor: "#191F28" },
  segText: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "700" },
  white: { color: "#fff" },
  row7: { flexDirection: "row", flexWrap: "wrap", marginTop: 6, paddingHorizontal: 12 },
  cell: { alignItems: "center", height: 40, justifyContent: "center", width: \`\${100 / 7}%\` },
  wk: { color: "rgba(0,0,0,0.4)", fontSize: 11, fontWeight: "600", height: 18, textAlign: "center" },
  day: { alignItems: "center", borderRadius: 18, height: 36, justifyContent: "center", width: 36 },
  dayOn: { backgroundColor: "#191F28" },
  dayText: { color: "#191F28", fontSize: 14, fontWeight: "600" },
  mark: { backgroundColor: "#4263EB", borderRadius: 2, height: 4, width: 4 },
  timeline: { borderColor: "rgba(0,0,0,0.05)", borderTopWidth: 1, flex: 1 },
  hourRow: { flexDirection: "row", gap: 8, left: 8, position: "absolute", right: 8 },
  hour: { color: "rgba(0,0,0,0.35)", fontSize: 11, marginTop: -7, textAlign: "right", width: 36 },
  hourLine: { backgroundColor: "rgba(0,0,0,0.06)", flex: 1, height: 1 },
  block: { borderRadius: 10, left: 52, paddingHorizontal: 10, paddingVertical: 6, position: "absolute", right: 8 },
  lifted: { elevation: 8, shadowOpacity: 0.25, shadowRadius: 12, transform: [{ scale: 1.03 }] },
  blockTitle: { color: "#fff", fontSize: 13, fontWeight: "700" },
  blockTime: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontVariant: ["tabular-nums"] },
  dim: { ...StyleSheet.absoluteFillObject, alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", justifyContent: "center", zIndex: 20 },
  menu: { backgroundColor: "#fff", borderRadius: 16, overflow: "hidden", width: 260 },
  menuItem: { borderBottomColor: "rgba(0,0,0,0.05)", borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 14 },
  menuText: { color: "#191F28", fontSize: 16, fontWeight: "600" },
});
`,
  );

/* ───────────── 할 일 ───────────── */

const todo = () =>
  frame(
    ["swipe-action-row", "undo-snackbar"],
    [react("useRef", "useState"), rn("Animated", "LayoutAnimation", "Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View")],
    `
type FTodo = { id: number; t: string; done: boolean; tag: string };

/** 누르면 쏙 들어갔다가 통통 튀며 채워지는 체크 */
function FCheck({ done, label, onPress }: { done: boolean; label: string; onPress: () => void }) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: done }}
      hitSlop={8}
      onPress={() => {
        s.setValue(0.7);
        Animated.spring(s, { toValue: 1, useNativeDriver: true, stiffness: 500, damping: 9, mass: 1 }).start();
        onPress();
      }}
    >
      <Animated.View style={[fs.check, done && fs.checkOn, { transform: [{ scale: s }] }]}>{done && <Text style={fs.checkMark}>✓</Text>}</Animated.View>
    </Pressable>
  );
}

/** 분야 화면 — 첫 탭. 통통 튀는 체크와 취소선, 밀어서 내일·삭제, 되돌리기 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const next = useRef(10);
  const [text, setText] = useState("");
  const [list, setList] = useState<FTodo[]>([
    { id: 1, t: "장보기 목록 정리", done: false, tag: "집" },
    { id: 2, t: "보고서 초안 보내기", done: false, tag: "일" },
    { id: 3, t: "운동 30분", done: true, tag: "나" },
    { id: 4, t: "엄마한테 전화", done: false, tag: "나" },
    { id: 5, t: "택배 반품 접수", done: false, tag: "집" },
  ]);
  const left = list.filter((x) => !x.done).length;
  const remove = (x: FTodo, why: string) => {
    const at = list.findIndex((y) => y.id === x.id);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setList((l) => l.filter((y) => y.id !== x.id));
    undo.current?.show(\`\${x.t} \${why}\`, () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setList((l) => [...l.slice(0, at), x, ...l.slice(at)]);
    });
  };
  return (
    <UndoSnackbarHost ref={undo}>
      <View style={[fs.fill, fs.page, { paddingTop: topInset + 4 }]}>
        <View style={fs.head}>
          <Text style={fs.title}>오늘</Text>
          <Text style={fs.sub}>{left ? \`\${left}개 남았어요\` : "다 끝냈어요 🎉"}</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="할 일 추가"
            placeholderTextColor="rgba(0,0,0,0.4)"
            returnKeyType="done"
            style={fs.input}
            onSubmitEditing={() => {
              if (!text.trim()) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setList((l) => [{ id: next.current++, t: text.trim(), done: false, tag: "나" }, ...l]);
              setText("");
            }}
          />
        </View>
        <ScrollView style={fs.fill} contentContainerStyle={fs.list}>
          {list.map((x) => (
            <SwipeActionRow
              key={x.id}
              backgroundColor="#fff"
              actions={[
                { label: "내일", color: "#F59F00", icon: <Text style={fs.icon}>→</Text>, onPress: () => remove(x, "내일로 미뤘어요") },
                { label: "삭제", color: "#F03E3E", icon: <Text style={fs.icon}>✕</Text>, onPress: () => remove(x, "지웠어요") },
              ]}
            >
              <View style={fs.row}>
                <FCheck
                  done={x.done}
                  label={x.t}
                  onPress={() => {
                    if (x.done) Haptics.selectionAsync();
                    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setList((l) => l.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)));
                  }}
                />
                <Text style={[fs.text, x.done && fs.doneText]}>{x.t}</Text>
                <Text style={fs.tag}>{x.tag}</Text>
              </View>
            </SwipeActionRow>
          ))}
          <Text style={fs.hint}>왼쪽으로 밀면 내일로 미루거나 지워요</Text>
        </ScrollView>
      </View>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#fff" },
  head: { paddingHorizontal: 16 },
  title: { color: "#191F28", fontSize: 24, fontWeight: "800" },
  sub: { color: "rgba(0,0,0,0.45)", fontSize: 14 },
  input: { backgroundColor: "#F1F3F5", borderRadius: 12, fontSize: 15, height: 44, marginTop: 12, paddingHorizontal: 12 },
  list: { paddingBottom: 80, paddingTop: 8 },
  row: { alignItems: "center", backgroundColor: "#fff", flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  check: { alignItems: "center", backgroundColor: "#fff", borderColor: "#CED4DA", borderRadius: 14, borderWidth: 2, height: 28, justifyContent: "center", width: 28 },
  checkOn: { backgroundColor: "#4263EB", borderColor: "#4263EB" },
  checkMark: { color: "#fff", fontSize: 13, fontWeight: "700" },
  text: { color: "#191F28", flex: 1, fontSize: 16 },
  doneText: { color: "rgba(0,0,0,0.35)", textDecorationLine: "line-through" },
  tag: { backgroundColor: "#F1F3F5", borderRadius: 99, color: "rgba(0,0,0,0.5)", fontSize: 11, fontWeight: "600", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2 },
  icon: { color: "#fff", fontSize: 18 },
  hint: { color: "rgba(0,0,0,0.3)", fontSize: 12, marginTop: 12, textAlign: "center" },
});
`,
  );

/* ───────────── 일기 ───────────── */

const diary = () =>
  frame(
    ["streaming-text"],
    [react("useState"), rn("Platform", "Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View", "type ViewStyle")],
    `
const F_MOODS = [
  { e: "😄", n: "아주 좋음", c: "#FFE066" },
  { e: "🙂", n: "좋음", c: "#B2F2BB" },
  { e: "😐", n: "보통", c: "#DEE2E6" },
  { e: "😢", n: "슬픔", c: "#A5D8FF" },
  { e: "😠", n: "화남", c: "#FFA8A8" },
];
const F_PAST: Record<number, number> = { 2: 1, 3: 0, 5: 2, 6: 1, 8: 3, 9: 1, 11: 0, 12: 0, 14: 4, 15: 2, 16: 1, 17: 0 };

/** 분야 화면 — 첫 탭. 기분을 고르면 배경이 그 색으로, 달력에 기분 색이 남는다 */
function Frame({ topInset }: { topInset: number }) {
  const [mood, setMood] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <ScrollView style={[fs.fill, { backgroundColor: "#fff" }, mood !== null && ({ [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: \`linear-gradient(180deg, \${F_MOODS[mood].c} 0%, #ffffff 70%)\` } as ViewStyle)]} contentContainerStyle={[fs.page, { paddingTop: topInset + 8 }]}>
      <Text style={fs.date}>12월 18일 목요일</Text>
      <Text style={fs.title}>오늘 기분은 어땠어요?</Text>
      <View style={fs.moods}>
        {F_MOODS.map((m, j) => (
          <Pressable
            key={m.n}
            accessibilityRole="button"
            accessibilityLabel={m.n}
            accessibilityState={{ selected: mood === j }}
            onPress={() => {
              Haptics.selectionAsync();
              setMood(j);
            }}
            style={[fs.mood, mood === j && fs.moodOn, { opacity: mood === null || mood === j ? 1 : 0.45, transform: [{ scale: mood === j ? 1.18 : mood === null ? 1 : 0.9 }] }]}
          >
            <Text style={fs.emoji}>{m.e}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput value={text} onChangeText={setText} multiline placeholder="오늘 있었던 일을 한 줄만 적어 봐요" placeholderTextColor="rgba(0,0,0,0.5)" style={[fs.card, fs.paper, fs.input]} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: mood === null }}
        disabled={mood === null}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setSaved(true);
        }}
        style={[fs.save, mood === null && { opacity: 0.3 }]}
      >
        <Text style={fs.saveText}>저장하기</Text>
      </Pressable>
      {saved && mood !== null && (
        <View style={fs.card}>
          <StreamingText text={\`\${F_MOODS[mood].n} 하루를 기록했어요. 이번 주는 좋은 날이 4일이었어요. 내일도 오늘처럼 한 줄 남겨 봐요.\`} charsPerSecond={30} style={fs.stream} />
        </View>
      )}
      <View style={fs.card}>
        <Text style={fs.calTitle}>12월 기분</Text>
        <View style={fs.cal}>
          {Array.from({ length: 21 }, (_, j) => j + 1).map((d) => {
            const m = d === 18 && saved ? mood : F_PAST[d];
            return (
              <View key={d} style={[fs.calDay, { backgroundColor: m !== undefined && m !== null ? F_MOODS[m].c : "#F1F3F5" }]}>
                <Text style={fs.calText}>{d}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { gap: 12, paddingBottom: 20, paddingHorizontal: 20 },
  date: { color: "rgba(0,0,0,0.45)", fontSize: 15, fontWeight: "600" },
  title: { color: "#191F28", fontSize: 24, fontWeight: "800", marginTop: -8 },
  moods: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  mood: { alignItems: "center", borderRadius: 28, height: 56, justifyContent: "center", width: 56 },
  moodOn: { backgroundColor: "#fff" },
  emoji: { fontSize: 30 },
  card: { backgroundColor: "rgba(255,255,255,0.8)", borderRadius: 16, padding: 14 },
  paper: { boxShadow: "0 2px 10px rgba(0,0,0,0.05)" },
  input: { fontSize: 16, height: 110, textAlignVertical: "top" },
  save: { alignItems: "center", backgroundColor: "#191F28", borderRadius: 14, height: 48, justifyContent: "center" },
  saveText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  stream: { color: "rgba(0,0,0,0.65)", fontSize: 14, lineHeight: 21 },
  calTitle: { color: "rgba(0,0,0,0.5)", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  cal: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  calDay: { alignItems: "center", aspectRatio: 1, borderRadius: 8, justifyContent: "center", width: "12%" },
  calText: { color: "#191F28", fontSize: 11, fontWeight: "600" },
});
`,
  );

/* ───────────── 카메라 찾기(식물·자동차·번역) ───────────── */

const SCAN: Record<string, { title: string; hint: string; found: string; color: string }> = {
  식물: { title: "식물 찾기", hint: "잎이 틀 안에 들어오게 맞춰 주세요", found: "몬스테라 같아요", color: "#40C057" },
  자동차: { title: "번호판 찾기", hint: "번호판을 틀에 맞춰 주세요", found: "번호판을 찾았어요", color: "#4DABF7" },
  번역: { title: "카메라 번역 · 영어 → 한국어", hint: "글자를 틀 안에 맞춰 주세요", found: "4줄을 찾았어요", color: "#FCC419" },
};

/** 찍는 대상(그림으로 그린 장면)과 찾은 뒤 올라오는 결과 카드 */
const SCAN_PARTS: Record<string, { scene: string; result: string; styles: string }> = {
  식물: {
    scene: `
function FScene() {
  return (
    <View style={[fs.scene, gradient("#3F4A3C", "#1B2119", 180)]}>
      {[
        [30, 28, 70, -30],
        [52, 22, 80, 20],
        [40, 44, 90, -60],
        [58, 42, 70, 50],
      ].map(([l, t, s, r], j) => (
        <View key={j} style={[fs.leaf, gradient("#4ADE80", "#166534"), { left: \`\${l}%\`, top: \`\${t}%\`, width: s, height: s * 1.1, borderTopLeftRadius: s, borderTopRightRadius: s, borderBottomRightRadius: s, transform: [{ rotate: \`\${r}deg\` }] }]} />
      ))}
      <View style={fs.pot} />
    </View>
  );
}
`,
    result: `
function FResult() {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setOpen((o) => !o);
      }}
      style={fs.card}
    >
      <View style={fs.row}>
        <View style={[fs.thumb, gradient("#4ADE80", "#166534")]} />
        <View style={fs.fill}>
          <Text style={fs.meta}>도감 카드 · 일치율 94%</Text>
          <Text style={fs.name}>몬스테라</Text>
        </View>
        <Text style={fs.meta}>{open ? "접기" : "자세히"}</Text>
      </View>
      {open && (
        <View style={fs.facts}>
          {[
            ["💧", "물", "주 1번"],
            ["☀️", "빛", "밝은 그늘"],
            ["🌡️", "온도", "18~27°"],
          ].map(([e, k, v]) => (
            <View key={k} style={fs.fact}>
              <Text style={fs.factIcon}>{e}</Text>
              <Text style={fs.meta}>{k}</Text>
              <Text style={fs.factValue}>{v}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}
`,
    styles: `
  leaf: { position: "absolute" },
  pot: { backgroundColor: "#9A3412", borderBottomLeftRadius: 24, borderBottomRightRadius: 24, bottom: "12%", height: "18%", left: "35%", position: "absolute", width: "30%" },
  thumb: { borderRadius: 12, height: 56, width: 56 },
  name: { color: "#191F28", fontSize: 18, fontWeight: "800" },
  facts: { flexDirection: "row", gap: 8, marginTop: 12 },
  fact: { alignItems: "center", backgroundColor: "#F1F8F1", borderRadius: 12, flex: 1, paddingVertical: 10 },
  factIcon: { fontSize: 20 },
  factValue: { color: "#191F28", fontSize: 13, fontWeight: "700" },`,
  },
  자동차: {
    scene: `
function FScene() {
  return (
    <View style={[fs.scene, gradient("#334155", "#0F172A", 180)]}>
      <View style={fs.body} />
      <View style={[fs.lamp, { left: "16%" }]} />
      <View style={[fs.lamp, { right: "16%" }]} />
      <View style={fs.plate}>
        <Text style={fs.plateText}>12가 3456</Text>
      </View>
    </View>
  );
}
`,
    result: `
function FResult() {
  return (
    <View style={fs.card}>
      <View style={fs.row}>
        <Text style={fs.chip}>12가 3456</Text>
        <Text style={fs.carName}>흰색 소형 SUV · 2021년식</Text>
      </View>
      <View style={fs.tile}>
        <ExpandableTile title="정비 기록 3건 · 보험 만기 D-42" spring={SPRING}>
          <Text style={fs.meta}>2026.10 엔진오일 교체</Text>
          <Text style={fs.meta}>2026.06 타이어 앞 2개</Text>
          <Text style={fs.meta}>2025.12 정기 점검</Text>
        </ExpandableTile>
      </View>
    </View>
  );
}
`,
    styles: `
  body: { backgroundColor: "#E2E8F0", borderRadius: 28, height: "40%", left: "10%", position: "absolute", right: "10%", top: "30%" },
  lamp: { backgroundColor: "#FDE68A", borderRadius: 20, height: 40, position: "absolute", top: "36%", width: 40 },
  plate: { alignItems: "center", alignSelf: "center", backgroundColor: "#fff", borderColor: "#000", borderRadius: 6, borderWidth: 2, height: "11%", justifyContent: "center", position: "absolute", top: "52%", width: "48%" },
  plateText: { color: "#000", fontSize: 20, fontWeight: "900", letterSpacing: 1.5 },
  chip: { borderColor: "#000", borderRadius: 8, borderWidth: 2, color: "#000", fontSize: 16, fontWeight: "900", paddingHorizontal: 8, paddingVertical: 4 },
  carName: { color: "#191F28", flex: 1, fontSize: 14, fontWeight: "600" },
  tile: { marginTop: 8 },`,
  },
  번역: {
    scene: `
const F_LINES = [
  { en: "Today's Special", ko: "오늘의 추천", top: 30, size: 22 },
  { en: "Mushroom Risotto", ko: "버섯 리소토", top: 44, size: 16 },
  { en: "Grilled Salmon", ko: "연어 구이", top: 54, size: 16 },
  { en: "Lemon Tart", ko: "레몬 타르트", top: 64, size: 16 },
];

function FScene({ found }: { found: boolean }) {
  return (
    <View style={[fs.scene, gradient("#57534E", "#1C1917", 180)]}>
      <View style={fs.paper} />
      {F_LINES.map((l) => (
        <View key={l.en} style={[fs.menuLine, { top: \`\${l.top}%\` }]}>
          {found ? <Text style={[fs.ko, { fontSize: l.size }]}>{l.ko}</Text> : <Text style={[fs.en, { fontSize: l.size }]}>{l.en}</Text>}
        </View>
      ))}
    </View>
  );
}
`,
    result: `
function FResult() {
  return (
    <View style={fs.card}>
      <Text style={fs.label}>번역</Text>
      <StreamingText text="오늘의 추천 — 버섯 리소토, 연어 구이, 레몬 타르트. 리소토는 채식 메뉴예요." charsPerSecond={28} style={fs.stream} />
    </View>
  );
}
`,
    styles: `
  paper: { backgroundColor: "#FAF7F0", borderRadius: 8, height: "56%", left: "16%", position: "absolute", right: "16%", top: "22%", transform: [{ rotate: "-2deg" }] },
  menuLine: { alignItems: "center", left: "20%", position: "absolute", right: "20%", transform: [{ rotate: "-2deg" }] },
  en: { color: "#292524", fontFamily: "serif" },
  ko: { backgroundColor: "#FFF3BF", borderRadius: 4, color: "#1C1917", fontWeight: "700", overflow: "hidden", paddingHorizontal: 6 },
  label: { color: "rgba(0,0,0,0.4)", fontSize: 12, fontWeight: "700", marginBottom: 4 },
  stream: { color: "#191F28", fontSize: 15, lineHeight: 24 },`,
  },
};

const scan = (name: string) => {
  const k = name in SCAN ? name : "식물";
  const c = SCAN[k];
  const p = SCAN_PARTS[k];
  const motions = ["scan-frame", ...(k === "자동차" ? ["expandable-tile"] : k === "번역" ? ["streaming-text"] : [])];
  return frame(
    motions,
    [react("useEffect", "useRef", "useState"), rn("Animated", "LayoutAnimation", "Pressable", "StyleSheet", "Text", "View")],
    `${p.scene}${p.result}
const F_SCAN = ${JSON.stringify(c)};

/** 분야 화면 — 첫 탭. 틀에 맞추고 찍으면 찾은 자리에서 결과가 올라온다 */
function Frame({ topInset }: { topInset: number }) {
  const [phase, setPhase] = useState<"aim" | "scan" | "found">("aim");
  const [frameH, setFrameH] = useState(0);
  const rise = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    Animated.spring(rise, { toValue: phase === "found" ? 1 : 0, useNativeDriver: true, ...SPRING }).start();
  }, [phase, rise]);
  const shoot = () => {
    if (phase === "found") return setPhase("aim");
    if (phase !== "aim") return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPhase("scan");
    timer.current = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setPhase("found");
    }, 1300);
  };
  return (
    <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
      <View style={fs.top}>
        <Text style={fs.title}>{F_SCAN.title}</Text>
        <Text style={fs.dim}>⚡ 자동</Text>
      </View>
      <View style={fs.frameBox} onLayout={(e) => setFrameH(e.nativeEvent.layout.height)}>
        {frameH > 0 && (
          <ScanFrame found={phase === "found"} hint={phase === "scan" ? "찾는 중…" : F_SCAN.hint} foundLabel={F_SCAN.found} height={frameH} color={F_SCAN.color} spring={SPRING}>
            <FScene${k === "번역" ? ' found={phase === "found"}' : ""} />
          </ScanFrame>
        )}
      </View>
      <View style={fs.controls}>
        <View style={[fs.gallery, gradient("#495057", "#212529")]} />
        <Pressable accessibilityRole="button" accessibilityLabel={phase === "found" ? "다시 찍기" : "찍기"} onPress={shoot} style={({ pressed }) => [fs.shutter, pressed && { transform: [{ scale: 0.88 }] }]}>
          <View style={[fs.shutterIn, { backgroundColor: phase === "found" ? F_SCAN.color : "#fff", transform: [{ scale: phase === "scan" ? 0.7 : 1 }] }]} />
        </Pressable>
        <View style={fs.flip}>
          <Text style={fs.flipText}>↻</Text>
        </View>
      </View>
      <Animated.View
        pointerEvents={phase === "found" ? "auto" : "none"}
        style={[fs.result, { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }]}
      >
        {phase === "found" && <FResult />}
      </Animated.View>
    </View>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#000" },
  top: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 8, paddingHorizontal: 16 },
  title: { color: "#fff", fontSize: 14, fontWeight: "600" },
  dim: { color: "rgba(255,255,255,0.6)", fontSize: 14 },
  frameBox: { flex: 1, marginHorizontal: 12 },
  scene: { ...StyleSheet.absoluteFillObject },
  controls: { alignItems: "center", flexDirection: "row", gap: 40, justifyContent: "center", paddingBottom: 20, paddingTop: 16 },
  gallery: { borderRadius: 10, height: 44, width: 44 },
  shutter: { alignItems: "center", borderColor: "#fff", borderRadius: 37, borderWidth: 4, height: 74, justifyContent: "center", width: 74 },
  shutterIn: { borderRadius: 29, height: 58, width: 58 },
  flip: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 22, height: 44, justifyContent: "center", width: 44 },
  flipText: { color: "#fff", fontSize: 18 },
  result: { bottom: 120, left: 12, position: "absolute", right: 12 },
  card: { backgroundColor: "#fff", borderRadius: 20, padding: 12 },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  meta: { color: "rgba(0,0,0,0.45)", fontSize: 12 },${p.styles}
});
`,
  );
};

/* ───────────── 몸 분야 공통 ───────────── */

/** 무엇이든 감싸서, 누르면 쏙 들어갔다가 통통 튀어 오르게 */
const PRESS = `
function FPress({ label, onPress, style, children }: { label: string; onPress: () => void; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number, bouncy: boolean) => Animated.spring(s, { toValue: v, useNativeDriver: true, ...(bouncy ? { stiffness: 600, damping: 9, mass: 1 } : { stiffness: 900, damping: 40, mass: 1 }) }).start();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={() => to(0.92, false)} onPressOut={() => to(1, true)} onPress={onPress}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
`;

const CLOCK = `
const fClock = (s: number) => \`\${Math.floor(s / 60)}:\${String(s % 60).padStart(2, "0")}\`;
`;

/* ───────────── 건강 ───────────── */

const health = () =>
  frame(
    ["progress-ring", "rolling-counter", "scrubbing-chart"],
    [react("useEffect", "useState"), rn("ScrollView", "StyleSheet", "Text", "View")],
    `
const F_WEEK = [6200, 8100, 4300, 9800, 7600, 11200, 8432];
const F_DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const F_RINGS = [
  { c: "#FA114F", p: 0.84, size: 210, name: "움직이기", v: "420 / 500kcal" },
  { c: "#92E82A", p: 0.6, size: 162, name: "운동", v: "18 / 30분" },
  { c: "#1EEAEF", p: 0.75, size: 114, name: "일어서기", v: "9 / 12시간" },
];

/** 분야 화면 — 첫 탭. 세 겹 링이 차오르고, 주간 걸음을 훑는다 */
function Frame({ topInset }: { topInset: number }) {
  const [go, setGo] = useState(false);
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => {
    // 처음 열 때 링이 0에서 차오른다
    const id = setTimeout(() => setGo(true), 300);
    return () => clearTimeout(id);
  }, []);
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
      <Text style={fs.title}>오늘 활동</Text>
      <View style={fs.rings}>
        {F_RINGS.map((r) => (
          <View key={r.name} style={fs.ring}>
            <ProgressRing progress={go ? r.p : 0} size={r.size} strokeWidth={20} color={r.c} trackColor={r.c + "33"} label={\`\${r.name} \${Math.round(r.p * 100)}%\`} spring={SPRING} />
          </View>
        ))}
      </View>
      <View style={fs.legend}>
        {F_RINGS.map((r) => (
          <View key={r.name} style={fs.legendItem}>
            <Text style={[fs.legendName, { color: r.c }]}>{r.name}</Text>
            <Text style={fs.legendValue}>{r.v}</Text>
          </View>
        ))}
      </View>
      <View style={fs.card}>
        <Text style={fs.muted}>{day === null ? "오늘 걸음" : \`\${F_DAYS[day]}요일 걸음\`}</Text>
        <RollingCounter value={day === null ? 8432 : F_WEEK[day]} suffix="보" style={fs.steps} />
        <ScrubbingChart accessibilityLabel="이번 주 걸음" height={190} color={BRAND} format={(v) => \`\${Math.round(v).toLocaleString()}보\`} points={F_WEEK.map((v, j) => ({ label: F_DAYS[j], value: v }))} onScrub={setDay} />
      </View>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#000", flex: 1 },
  body: { gap: 16, paddingBottom: 24, paddingHorizontal: 16 },
  title: { color: "#fff", fontSize: 22, fontWeight: "800" },
  rings: { alignItems: "center", height: 210, justifyContent: "center" },
  ring: { position: "absolute" },
  legend: { flexDirection: "row" },
  legendItem: { alignItems: "center", flex: 1 },
  legendName: { fontSize: 13, fontWeight: "600" },
  legendValue: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  card: { backgroundColor: "#1C1C1E", borderRadius: 20, gap: 4, padding: 16 },
  muted: { color: "rgba(255,255,255,0.55)", fontSize: 14 },
  steps: { color: "#fff", fontSize: 30, fontWeight: "800" },
});
`,
  );

/* ───────────── 식단 ───────────── */

const diet = () =>
  frame(
    ["progress-ring", "rolling-counter", "undo-snackbar"],
    [react("useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${PRESS}
const F_FOODS = [
  { name: "현미밥", kcal: 300, e: "🍚", m: [60, 6, 2] },
  { name: "닭가슴살", kcal: 165, e: "🍗", m: [0, 31, 4] },
  { name: "샐러드", kcal: 90, e: "🥗", m: [12, 3, 4] },
  { name: "바나나", kcal: 105, e: "🍌", m: [27, 1, 0] },
  { name: "라떼", kcal: 190, e: "☕", m: [18, 10, 8] },
  { name: "달걀 2개", kcal: 155, e: "🥚", m: [1, 13, 11] },
];
const F_GOAL = 1800;
const F_MACROS = [
  { n: "탄수화물", c: "#FAB005", goal: 250 },
  { n: "단백질", c: "#FA5252", goal: 90 },
  { n: "지방", c: "#4C6EF5", goal: 60 },
];

/** 분야 화면 — 첫 탭. 음식을 누르면 링이 차오르고, 실수는 되돌린다 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [eaten, setEaten] = useState<number[]>([0, 2]);
  const kcal = eaten.reduce((s, j) => s + F_FOODS[j].kcal, 0);
  const mac = [0, 1, 2].map((k) => eaten.reduce((s, j) => s + F_FOODS[j].m[k], 0));
  const add = (j: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEaten((l) => [...l, j]);
    undo.current?.show(\`\${F_FOODS[j].name}를 기록했어요\`, () => setEaten((l) => l.slice(0, -1)));
  };
  return (
    <UndoSnackbarHost ref={undo}>
      <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
        <Text style={fs.title}>오늘 먹은 것</Text>
        <View style={fs.card}>
          <ProgressRing progress={Math.min(1, kcal / F_GOAL)} size={120} strokeWidth={12} color="#40C057" label={\`\${kcal}kcal\`} spring={SPRING}>
            <RollingCounter value={kcal} style={fs.kcal} />
            <Text style={fs.small}>/ {F_GOAL} kcal</Text>
          </ProgressRing>
          <View style={fs.macros}>
            {F_MACROS.map((x, k) => (
              <View key={x.n}>
                <View style={fs.macroRow}>
                  <Text style={fs.macroName}>{x.n}</Text>
                  <Text style={fs.small}>{mac[k]}g</Text>
                </View>
                <View style={fs.bar}>
                  <View style={[fs.barFill, { backgroundColor: x.c, width: \`\${Math.min(100, (mac[k] / x.goal) * 100)}%\` }]} />
                </View>
              </View>
            ))}
          </View>
        </View>
        <Text style={fs.h}>눌러서 바로 기록</Text>
        <View style={fs.grid}>
          {F_FOODS.map((f, j) => (
            <View key={f.name} style={fs.cell}>
              <FPress label={\`\${f.name} 기록\`} onPress={() => add(j)} style={fs.food}>
                <Text style={fs.emoji}>{f.e}</Text>
                <Text style={fs.foodName}>{f.name}</Text>
                <Text style={fs.small}>{f.kcal}kcal</Text>
              </FPress>
            </View>
          ))}
        </View>
      </ScrollView>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F6FBF4", flex: 1 },
  body: { gap: 12, paddingBottom: 80, paddingHorizontal: 16 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  card: { alignItems: "center", backgroundColor: "#fff", borderRadius: 22, flexDirection: "row", gap: 18, padding: 18 },
  kcal: { color: "#191F28", fontSize: 20, fontWeight: "800" },
  small: { color: "rgba(0,0,0,0.45)", fontSize: 11 },
  macros: { flex: 1, gap: 10 },
  macroRow: { flexDirection: "row", justifyContent: "space-between" },
  macroName: { color: "#191F28", fontSize: 12, fontWeight: "600" },
  bar: { backgroundColor: "rgba(0,0,0,0.05)", borderRadius: 4, height: 8, marginTop: 4, overflow: "hidden" },
  barFill: { borderRadius: 4, height: 8 },
  h: { color: "#191F28", fontSize: 15, fontWeight: "700", marginTop: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 },
  cell: { padding: 4, width: "33.33%" },
  food: { alignItems: "center", backgroundColor: "#fff", borderRadius: 16, paddingVertical: 12 },
  emoji: { fontSize: 28 },
  foodName: { color: "#191F28", fontSize: 13, fontWeight: "600" },
});
`,
  );

/* ───────────── 약 챙기기 ───────────── */

const pills = () =>
  frame(
    ["progress-ring", "undo-snackbar"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_DOSES = [
  { when: "아침", time: "08:00", items: ["혈압약", "비타민 D"] },
  { when: "점심", time: "13:00", items: ["유산균"] },
  { when: "저녁", time: "19:00", items: ["혈압약", "오메가3"] },
];

/** 먹었다고 누르면 체크가 튀어 오른다 */
function FDose({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={name}
      accessibilityState={{ checked: on }}
      onPress={() => {
        if (!on) {
          s.setValue(0.6);
          Animated.spring(s, { toValue: 1, useNativeDriver: true, stiffness: 500, damping: 9, mass: 1 }).start();
        }
        onPress();
      }}
      style={fs.dose}
    >
      <Text style={fs.pill}>💊</Text>
      <Text style={[fs.doseName, on && fs.doseDone]}>{name}</Text>
      <Animated.View style={[fs.check, { backgroundColor: on ? "#4C6EF5" : "#E9ECEF", transform: [{ scale: s }] }]}>{on && <Text style={fs.checkMark}>✓</Text>}</Animated.View>
    </Pressable>
  );
}

/** 분야 화면 — 첫 탭. 눌러서 먹었어요, 체크가 튀어 오른다 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [done, setDone] = useState<string[]>(["아침-혈압약"]);
  const total = F_DOSES.reduce((s, d) => s + d.items.length, 0);
  const toggle = (k: string, name: string) => {
    if (done.includes(k)) {
      Haptics.selectionAsync();
      setDone((l) => l.filter((x) => x !== k));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDone((l) => [...l, k]);
    undo.current?.show(\`\${name} 먹었어요\`, () => setDone((l) => l.filter((x) => x !== k)));
  };
  return (
    <UndoSnackbarHost ref={undo}>
      <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
        <View style={fs.head}>
          <ProgressRing progress={done.length / total} size={72} strokeWidth={8} color="#4C6EF5" label={\`오늘 \${done.length}/\${total}\`} spring={SPRING}>
            <Text style={fs.count}>
              {done.length}/{total}
            </Text>
          </ProgressRing>
          <View style={fs.flex}>
            <Text style={fs.title}>{done.length === total ? "오늘 약을 다 챙겼어요 👏" : "오늘 챙길 약"}</Text>
            <Text style={fs.muted}>다음: 저녁 7시 · 알림 켜짐</Text>
          </View>
        </View>
        {F_DOSES.map((d) => (
          <View key={d.when} style={fs.group}>
            <Text style={fs.when}>
              {d.when} <Text style={fs.muted}>{d.time}</Text>
            </Text>
            {d.items.map((it) => {
              const k = \`\${d.when}-\${it}\`;
              return <FDose key={k} name={it} on={done.includes(k)} onPress={() => toggle(k, it)} />;
            })}
          </View>
        ))}
      </ScrollView>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F5F7FF", flex: 1 },
  body: { gap: 20, paddingBottom: 80, paddingHorizontal: 16 },
  head: { alignItems: "center", flexDirection: "row", gap: 16 },
  flex: { flex: 1 },
  count: { color: "#191F28", fontSize: 15, fontWeight: "800" },
  title: { color: "#191F28", fontSize: 20, fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "400" },
  group: { gap: 8 },
  when: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  dose: { alignItems: "center", backgroundColor: "#fff", borderRadius: 16, flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  pill: { fontSize: 22 },
  doseName: { color: "#191F28", flex: 1, fontSize: 16, fontWeight: "600" },
  doseDone: { color: "rgba(0,0,0,0.35)", textDecorationLine: "line-through" },
  check: { alignItems: "center", borderRadius: 16, height: 32, justifyContent: "center", width: 32 },
  checkMark: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
`,
  );

/* ───────────── 운동 ───────────── */

const workout = () =>
  frame(
    ["progress-ring", "haptic-slider"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `${CLOCK}
const F_REST = 60;

/** 오른쪽으로 밀어 끝내는 세트 줄. 끝까지 밀면 mediumImpact */
function FSwipeSet({ label, done, onDone }: { label: string; done: boolean; onDone: () => void }) {
  const x = useRef(new Animated.Value(0)).current;
  const now = useRef({ done, onDone });
  now.current = { done, onDone };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !now.current.done && g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => x.setValue(Math.max(0, Math.min(200, g.dx))),
      onPanResponderRelease: (_, g) => {
        if (g.dx > 120) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          now.current.onDone();
        }
        Animated.spring(x, { toValue: 0, useNativeDriver: false, ...SPRING }).start();
      },
    }),
  ).current;
  return (
    <View
      {...pan.panHandlers}
      accessible
      accessibilityRole="button"
      accessibilityLabel={done ? \`\${label} 끝남\` : \`\${label}, 오른쪽으로 밀어 끝내기\`}
      onAccessibilityTap={() => !done && onDone()}
      style={[fs.set, { backgroundColor: done ? "#D3F9D8" : "#F1F3F5" }]}
    >
      {!done && <Animated.View style={[fs.setFill, { width: x.interpolate({ inputRange: [0, 200], outputRange: ["0%", "100%"] }), opacity: x.interpolate({ inputRange: [0, 160], outputRange: [0, 1] }) }]} />}
      <Animated.View style={[fs.setRow, { transform: [{ translateX: done ? 0 : x }] }]}>
        <View style={[fs.setDot, { backgroundColor: done ? "#2F9E44" : "#fff" }]}>
          <Text style={{ color: done ? "#fff" : "rgba(0,0,0,0.4)", fontWeight: "700" }}>{done ? "✓" : "›"}</Text>
        </View>
        <Text numberOfLines={1} style={[fs.setLabel, done && { color: "#2B8A3E" }]}>
          {label}
        </Text>
        {!done && <Text style={fs.hint}>밀어서 끝</Text>}
      </Animated.View>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 세트를 밀어서 끝내면 큰 쉬는 시간 타이머 */
function Frame({ topInset }: { topInset: number }) {
  const [kg, setKg] = useState(40);
  const [sets, setSets] = useState([true, false, false, false]);
  const [rest, setRest] = useState(0);
  useEffect(() => {
    if (rest <= 0) return;
    const id = setTimeout(() => {
      if (rest === 1) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // 쉬는 시간 끝
      else if (rest <= 4) Haptics.selectionAsync(); // 마지막 3초는 똑딱
      setRest((r) => r - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [rest]);
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
      <Text style={fs.muted}>하체 · 2/5 종목</Text>
      <Text style={fs.title}>바벨 스쿼트</Text>
      <View style={fs.center}>
        <ProgressRing progress={rest / F_REST} size={230} strokeWidth={14} color={rest > 0 ? "#FF6B00" : "#E9ECEF"} label={\`쉬는 시간 \${rest}초\`} spring={SPRING}>
          <Text style={fs.big}>{rest > 0 ? fClock(rest) : "준비"}</Text>
          <Text style={fs.muted}>{rest > 0 ? "쉬는 시간" : "세트를 밀면 시작"}</Text>
          {rest > 0 && (
            <Pressable accessibilityRole="button" onPress={() => setRest((r) => r + 15)} style={fs.more}>
              <Text style={fs.moreText}>+15초</Text>
            </Pressable>
          )}
        </ProgressRing>
      </View>
      <HapticSlider value={kg} onValueChange={setKg} min={20} max={100} step={5} format={(v) => \`\${v}kg\`} accessibilityLabel="무게" color={BRAND} spring={SPRING} />
      {sets.map((d, j) => (
        <FSwipeSet
          key={j}
          label={\`\${j + 1}세트 · \${kg}kg × 10회\`}
          done={d}
          onDone={() => {
            setSets((s) => s.map((v, k) => (k === j ? true : v)));
            setRest(F_REST);
          }}
        />
      ))}
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { gap: 10, paddingBottom: 24, paddingHorizontal: 16 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "600" },
  title: { color: "#191F28", fontSize: 24, fontWeight: "800", marginTop: -8 },
  center: { alignItems: "center", marginVertical: 8 },
  big: { color: "#191F28", fontSize: 52, fontVariant: ["tabular-nums"], fontWeight: "800" },
  more: { backgroundColor: "#FFF4E6", borderRadius: 99, marginTop: 6, paddingHorizontal: 12, paddingVertical: 4 },
  moreText: { color: "#E8590C", fontSize: 13, fontWeight: "700" },
  set: { borderRadius: 14, height: 56, justifyContent: "center", overflow: "hidden" },
  setFill: { backgroundColor: "#69DB7C", bottom: 0, left: 0, position: "absolute", top: 0 },
  setRow: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 16 },
  setDot: { alignItems: "center", borderRadius: 14, height: 28, justifyContent: "center", width: 28 },
  setLabel: { color: "#191F28", flex: 1, fontSize: 15, fontWeight: "600" },
  hint: { color: "rgba(0,0,0,0.35)", fontSize: 12 },
});
`,
  );

/* ───────────── 골프 ───────────── */

const golf = () =>
  frame(
    ["rolling-counter"],
    [react("useRef", "useState"), rn("PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_PARS = [4, 3, 5, 4, 4, 3, 4, 5, 4];
const F_NAMES = ["앨버트로스", "이글", "버디", "파", "보기", "더블 보기", "트리플"];
const F_DIAL = 260;

/** 분야 화면 — 첫 탭. 한 손으로 돌리는 큰 다이얼로 타수 */
function Frame({ topInset }: { topInset: number }) {
  const [hole, setHole] = useState(0);
  const [score, setScore] = useState<Record<number, number>>({ 0: 4, 1: 3, 2: 6 });
  const [turn, setTurn] = useState(0);
  const cur = score[hole] ?? F_PARS[hole];
  const now = useRef({ hole, cur });
  now.current = { hole, cur };
  const drag = useRef({ a: 0, turn: 0, from: 0 });
  const set = (v: number) => {
    const nv = Math.max(1, Math.min(10, v));
    if (nv !== now.current.cur) Haptics.selectionAsync(); // 한 칸마다 딸깍
    now.current.cur = nv;
    setScore((s) => ({ ...s, [now.current.hole]: nv }));
  };
  const angle = (x: number, y: number) => (Math.atan2(y - F_DIAL / 2, x - F_DIAL / 2) * 180) / Math.PI;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        drag.current = { a: angle(e.nativeEvent.locationX, e.nativeEvent.locationY), turn: 0, from: now.current.cur };
      },
      onPanResponderMove: (e) => {
        const d = drag.current;
        const a = angle(e.nativeEvent.locationX, e.nativeEvent.locationY);
        let da = a - d.a;
        if (da > 180) da -= 360;
        if (da < -180) da += 360;
        d.a = a;
        d.turn += da;
        setTurn(d.turn);
        set(d.from + Math.round(d.turn / 36)); // 36도 = 한 타
      },
      onPanResponderRelease: () => setTurn(0),
    }),
  ).current;
  const holes = Object.keys(score).map(Number);
  const total = holes.reduce((s, h) => s + score[h], 0);
  const parSum = holes.reduce((s, h) => s + F_PARS[h], 0);
  const diff = cur - F_PARS[hole];
  return (
    <View style={[fs.page, { paddingTop: topInset + 8 }]}>
      <View style={fs.head}>
        <Text style={fs.title}>
          {hole + 1}번 홀 · 파{F_PARS[hole]}
        </Text>
        <Text style={fs.muted}>합계 </Text>
        <RollingCounter value={total} style={fs.total} />
        <Text style={fs.muted}>
          {" "}
          ({total - parSum >= 0 ? "+" : ""}
          {total - parSum})
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={fs.holesBox} contentContainerStyle={fs.holes}>
        {F_PARS.map((_, j) => (
          <Pressable
            key={j}
            accessibilityRole="button"
            accessibilityLabel={\`\${j + 1}번 홀\`}
            accessibilityState={{ selected: j === hole }}
            onPress={() => {
              Haptics.selectionAsync();
              setHole(j);
            }}
            style={[fs.hole, j === hole && fs.holeOn]}
          >
            <Text style={[fs.holeN, j === hole && fs.white]}>{j + 1}H</Text>
            <Text style={[fs.holeS, j === hole && fs.white]}>{score[j] ?? "–"}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={fs.center}>
        <View
          {...pan.panHandlers}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="타수, 돌려서 바꾸기"
          accessibilityValue={{ min: 1, max: 10, now: cur }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => set(cur + (e.nativeEvent.actionName === "increment" ? 1 : -1))}
          style={fs.dial}
        >
          <View pointerEvents="none" style={[fs.ticks, { transform: [{ rotate: \`\${turn}deg\` }] }]}>
            {Array.from({ length: 30 }, (_, j) => (
              <View key={j} style={[fs.tickArm, { transform: [{ rotate: \`\${j * 12}deg\` }] }]}>
                <View style={[fs.tick, j % 3 === 0 && fs.tickLong]} />
              </View>
            ))}
          </View>
          <Text style={fs.score}>{cur}</Text>
          <Text style={[fs.name, { color: diff < 0 ? "#2B8A3E" : diff > 0 ? "#E03131" : "rgba(0,0,0,0.5)" }]}>{F_NAMES[Math.max(0, Math.min(6, diff + 3))]}</Text>
        </View>
        <Text style={fs.hint}>다이얼을 돌려서 타수를 적어요</Text>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F1F8F1", flex: 1 },
  head: { alignItems: "center", flexDirection: "row", paddingHorizontal: 16 },
  title: { color: "#191F28", flex: 1, fontSize: 22, fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 14 },
  total: { color: "rgba(0,0,0,0.6)", fontSize: 14, fontWeight: "700" },
  holesBox: { flexGrow: 0, marginTop: 12 },
  holes: { gap: 8, paddingHorizontal: 16 },
  hole: { alignItems: "center", backgroundColor: "#fff", borderRadius: 12, paddingVertical: 8, width: 48 },
  holeOn: { backgroundColor: "#2B8A3E" },
  holeN: { color: "rgba(0,0,0,0.45)", fontSize: 11 },
  holeS: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  white: { color: "#fff" },
  center: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center" },
  dial: { alignItems: "center", backgroundColor: "#fff", borderRadius: F_DIAL / 2, elevation: 6, height: F_DIAL, justifyContent: "center", shadowOpacity: 0.1, shadowRadius: 15, width: F_DIAL },
  ticks: { height: F_DIAL - 24, left: 12, position: "absolute", top: 12, width: F_DIAL - 24 },
  tickArm: { alignItems: "center", height: "100%", left: "50%", marginLeft: -1, position: "absolute", width: 2 },
  tick: { backgroundColor: "rgba(0,0,0,0.15)", borderRadius: 1, height: 10, width: 2 },
  tickLong: { backgroundColor: "rgba(0,0,0,0.35)", height: 16 },
  score: { color: "#191F28", fontSize: 80, fontVariant: ["tabular-nums"], fontWeight: "800" },
  name: { fontSize: 15, fontWeight: "700" },
  hint: { color: "rgba(0,0,0,0.4)", fontSize: 12 },
});
`,
  );

/* ───────────── 명상·수면 ───────────── */

const sleep = () =>
  frame(
    ["breathing-circle", "haptic-slider"],
    [react("useEffect", "useRef", "useState"), rn("AccessibilityInfo", "Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
const F_SKY = ["#0B1026", "#1B1446", "#2A1B5C", "#102A4C"];

/** 천천히 깜박이는 별(움직임 줄이기가 켜져 있으면 가만히 있다) */
function FStar({ j }: { j: number }) {
  const o = useRef(new Animated.Value(0.2)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) return o.setValue(0.5);
      const d = 1500 + (j % 4) * 500;
      loop = Animated.loop(Animated.sequence([Animated.delay((j * 300) % 2000), Animated.timing(o, { toValue: 0.9, duration: d, useNativeDriver: true }), Animated.timing(o, { toValue: 0.2, duration: d, useNativeDriver: true })]));
      loop.start();
    });
    return () => loop?.stop();
  }, [j, o]);
  return <Animated.View style={[fs.star, { left: \`\${(j * 37) % 100}%\`, top: \`\${(j * 23) % 45}%\`, opacity: o }]} />;
}

/** 분야 화면 — 첫 탭. 숨쉬기 원, 하늘이 아주 천천히 바뀐다 */
function Frame({ topInset }: { topInset: number }) {
  const [run, setRun] = useState(false);
  const [n, setN] = useState(0);
  const [min, setMin] = useState(10);
  // 숨 네 번마다 하늘색이 한 칸씩 바뀐다
  const sky = run ? F_SKY[Math.floor(n / 4) % F_SKY.length] : F_SKY[0];
  return (
    <View style={[fs.page, gradient(sky, "#000000", 180), { paddingTop: topInset + 16 }]}>
      {Array.from({ length: 14 }, (_, j) => (
        <FStar key={j} j={j} />
      ))}
      <Text style={fs.muted}>잠들기 전 숨쉬기</Text>
      <Text style={fs.title}>{run ? \`\${n + 1}번째 숨\` : "편하게 앉아 볼까요"}</Text>
      <View style={fs.circle}>
        <BreathingCircle running={run} size={220} color="#8EA2FF" inhaleMs={4000} exhaleMs={6000} onCycle={setN} />
      </View>
      <Text style={fs.muted}>{run ? "들이쉬기 4초 · 내쉬기 6초" : ""}</Text>
      <View style={fs.fill} />
      {!run && <HapticSlider value={min} onValueChange={setMin} min={5} max={30} step={5} color="#8EA2FF" format={(v) => \`\${v}분\`} accessibilityLabel="시간" spring={SPRING} />}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setRun((r) => !r);
          setN(0);
        }}
        style={({ pressed }) => [fs.start, pressed && { transform: [{ scale: 0.96 }] }]}
      >
        <Text style={fs.startText}>{run ? "그만하기" : \`\${min}분 시작\`}</Text>
      </Pressable>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { alignItems: "stretch", flex: 1, gap: 4, paddingBottom: 20, paddingHorizontal: 24 },
  fill: { flex: 1 },
  star: { backgroundColor: "#fff", borderRadius: 1, height: 2, position: "absolute", width: 2 },
  muted: { color: "rgba(255,255,255,0.6)", fontSize: 14, textAlign: "center" },
  title: { color: "#fff", fontSize: 22, fontWeight: "700", textAlign: "center" },
  circle: { alignItems: "center", marginVertical: 28 },
  start: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 28, height: 56, justifyContent: "center", marginTop: 16 },
  startText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
`,
  );

/* ───────────── 요리 ───────────── */

const cooking = () =>
  frame(
    ["progress-ring"],
    [react("useEffect", "useState"), rn("Pressable", "ScrollView", "StyleSheet", "Text", "View", "useWindowDimensions")],
    `${CLOCK}
const F_STEPS = [
  { t: "재료 준비", d: "김치 한 컵, 돼지고기 150g, 두부 반 모를 한입 크기로 썰어요.", sec: 0 },
  { t: "고기 볶기", d: "냄비에 기름을 두르고 고기를 중불에 볶아요.", sec: 180 },
  { t: "김치 넣기", d: "김치를 넣고 함께 볶다가 물 두 컵을 부어요.", sec: 300 },
  { t: "끓이기", d: "두부를 넣고 뚜껑을 덮어 끓여요.", sec: 600 },
];

/** 분야 화면 — 첫 탭. 단계 카드를 넘기고, 단계마다 타이머 */
function Frame({ topInset }: { topInset: number }) {
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = setTimeout(() => {
      if (left === 1) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // 다 됐어요
      setLeft((x) => (x ?? 1) - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);
  const s = F_STEPS[at];
  return (
    <View style={[fs.page, { paddingTop: topInset + 8 }]}>
      <View style={fs.head}>
        <Text style={fs.muted}>김치찌개 · 2인분 · 25분</Text>
        <View style={fs.progress}>
          {F_STEPS.map((_, j) => (
            <View key={j} style={[fs.seg, { backgroundColor: j <= at ? "#F76707" : "#FFE8CC" }]} />
          ))}
        </View>
      </View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={fs.cards}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== at) {
            Haptics.selectionAsync();
            setAt(i);
            setLeft(null);
          }
        }}
      >
        {F_STEPS.map((x, j) => (
          <View key={x.t} style={[fs.cardBox, { width }]}>
            <View style={fs.card}>
              <Text style={fs.step}>{j + 1}단계</Text>
              <Text style={fs.title}>{x.t}</Text>
              <Text style={fs.desc}>{x.d}</Text>
              <View style={fs.fill} />
              <View style={[fs.photo, gradient("#FFD8A8", "#F76707", 150)]} />
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={fs.timer}>
        {s.sec > 0 ? (
          <>
            <ProgressRing progress={left === null ? 1 : left / s.sec} size={60} strokeWidth={7} color="#F76707" label="타이머" spring={SPRING}>
              <Text style={fs.time}>{fClock(left ?? s.sec)}</Text>
            </ProgressRing>
            <Text style={fs.timerText}>{left === 0 ? "다 됐어요! 다음 단계로" : left ? "끝나면 진동해요" : \`\${s.t} 타이머\`}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setLeft(left === null ? s.sec : null);
              }}
              style={({ pressed }) => [fs.go, pressed && { transform: [{ scale: 0.92 }] }]}
            >
              <Text style={fs.goText}>{left === null ? "시작" : "멈춤"}</Text>
            </Pressable>
          </>
        ) : (
          <Text style={[fs.muted, fs.fill, fs.centerText]}>옆으로 넘기면 다음 단계</Text>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#FFFAF3", flex: 1 },
  fill: { flex: 1 },
  head: { gap: 8, paddingHorizontal: 16 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "600" },
  progress: { flexDirection: "row", gap: 4 },
  seg: { borderRadius: 3, flex: 1, height: 6 },
  cards: { flex: 1, marginTop: 16 },
  cardBox: { paddingHorizontal: 16 },
  card: { backgroundColor: "#fff", borderRadius: 24, elevation: 3, flex: 1, gap: 4, padding: 22, shadowOpacity: 0.06, shadowRadius: 12 },
  step: { color: "#F76707", fontSize: 15, fontWeight: "700" },
  title: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  desc: { color: "rgba(0,0,0,0.65)", fontSize: 17, lineHeight: 26, marginTop: 8 },
  photo: { borderRadius: 16, height: 96, marginTop: 14 },
  timer: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", gap: 12, margin: 16, minHeight: 64, padding: 14 },
  time: { color: "#191F28", fontSize: 12, fontVariant: ["tabular-nums"], fontWeight: "700" },
  timerText: { color: "#191F28", flex: 1, fontSize: 15, fontWeight: "600" },
  go: { backgroundColor: "#F76707", borderRadius: 22, height: 44, justifyContent: "center", paddingHorizontal: 20 },
  goText: { color: "#fff", fontWeight: "700" },
  centerText: { textAlign: "center" },
});
`,
  );

/* ───────────── 육아 ───────────── */

const baby = () =>
  frame(
    ["progress-ring", "undo-snackbar"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "LayoutAnimation", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${PRESS}
const F_LOGS = [
  { k: "수유", e: "🍼", c: "#FFE3E3" },
  { k: "잠", e: "😴", c: "#E5DBFF" },
  { k: "기저귀", e: "🧷", c: "#D3F9D8" },
  { k: "이유식", e: "🥣", c: "#FFF3BF" },
];

/** 분야 화면 — 첫 탭. 큰 기록 버튼 한 번, 시간이 바로 흐른다 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const next = useRef(3);
  const [now, setNow] = useState(() => Date.now());
  const [items, setItems] = useState(() => [
    { id: 2, k: "잠", at: Date.now() - 95 * 60_000 },
    { id: 1, k: "수유", at: Date.now() - 133 * 60_000 },
  ]);
  useEffect(() => {
    // '몇 분 전' 이 저절로 흐른다
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ago = (at: number) => {
    const d = Math.max(0, Math.floor((now - at) / 1000));
    if (d < 60) return \`\${d}초 전\`;
    const m = Math.floor(d / 60);
    return m < 60 ? \`\${m}분 전\` : \`\${Math.floor(m / 60)}시간 \${m % 60}분 전\`;
  };
  const add = (k: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const id = next.current++;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setItems((l) => [{ id, k, at: Date.now() }, ...l]);
    undo.current?.show(\`\${k} 기록했어요\`, () => setItems((l) => l.filter((x) => x.id !== id)));
  };
  const feeds = items.filter((x) => x.k === "수유");
  return (
    <UndoSnackbarHost ref={undo}>
      <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
        <View style={fs.head}>
          <View style={[fs.avatar, gradient("#FFD8A8", "#FFA94D")]} />
          <View style={fs.flex}>
            <Text style={fs.name}>하늘이 · 7개월</Text>
            <Text style={fs.muted}>마지막 수유 {feeds.length ? ago(feeds[0].at) : "-"}</Text>
          </View>
          <ProgressRing progress={Math.min(1, feeds.length / 6)} size={56} strokeWidth={6} color="#FF8787" label={\`수유 \${feeds.length}/6\`} spring={SPRING}>
            <Text style={fs.small}>{feeds.length}/6</Text>
          </ProgressRing>
        </View>
        <View style={fs.grid}>
          {F_LOGS.map((l) => (
            <View key={l.k} style={fs.cell}>
              <FPress label={\`\${l.k} 기록\`} onPress={() => add(l.k)} style={[fs.log, { backgroundColor: l.c }]}>
                <Text style={fs.emoji}>{l.e}</Text>
                <Text style={fs.logName}>{l.k}</Text>
              </FPress>
            </View>
          ))}
        </View>
        <Text style={fs.h}>오늘 기록</Text>
        {items.map((it) => (
          <View key={it.id} style={fs.row}>
            <Text style={fs.rowEmoji}>{F_LOGS.find((l) => l.k === it.k)?.e}</Text>
            <Text style={fs.rowName}>{it.k}</Text>
            <Text style={fs.muted}>{ago(it.at)}</Text>
          </View>
        ))}
      </ScrollView>
    </UndoSnackbarHost>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { gap: 12, paddingBottom: 80, paddingHorizontal: 16 },
  head: { alignItems: "center", flexDirection: "row", gap: 12 },
  avatar: { borderRadius: 24, height: 48, width: 48 },
  flex: { flex: 1 },
  name: { color: "#191F28", fontSize: 19, fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontVariant: ["tabular-nums"] },
  small: { color: "#191F28", fontSize: 12, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6, marginTop: 8 },
  cell: { padding: 6, width: "50%" },
  log: { alignItems: "center", borderRadius: 22, height: 104, justifyContent: "center" },
  emoji: { fontSize: 34 },
  logName: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  h: { color: "#191F28", fontSize: 15, fontWeight: "700", marginTop: 12 },
  row: { alignItems: "center", borderBottomColor: "rgba(0,0,0,0.05)", borderBottomWidth: 1, flexDirection: "row", gap: 12, paddingVertical: 12 },
  rowEmoji: { fontSize: 22 },
  rowName: { color: "#191F28", flex: 1, fontSize: 15, fontWeight: "600" },
});
`,
  );

/* ───────────── 돌봄 ───────────── */

const care = () =>
  frame(
    ["live-tracker", "double-tap-like"],
    [react("useEffect", "useState"), rn("ScrollView", "StyleSheet", "Text", "View")],
    `
const F_NOTES = [
  { t: "10:20", d: "산책 30분 다녀왔어요. 오늘은 기분이 좋으셨어요.", c: ["#B2F2BB", "#2F9E44"] },
  { t: "12:00", d: "점심 죽 한 그릇 다 드셨어요.", c: ["#FFEC99", "#F59F00"] },
  { t: "14:30", d: "약 드시고 낮잠 주무시는 중이에요.", c: ["#D0BFFF", "#7048E8"] },
];

/** 분야 화면 — 첫 탭. 선생님이 오는 단계 + 돌봄 일지 */
function Frame({ topInset }: { topInset: number }) {
  const [step, setStep] = useState(1);
  const [thanks, setThanks] = useState<number[]>([]);
  useEffect(() => {
    if (step >= 3) return;
    const id = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setStep((s) => s + 1);
    }, 3500);
    return () => clearTimeout(id);
  }, [step]);
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
      <View style={fs.card}>
        <View style={fs.row}>
          <View style={[fs.avatar, gradient("#A5D8FF", "#1C7ED6")]} />
          <View>
            <Text style={fs.name}>김온기 선생님</Text>
            <Text style={fs.muted}>어머니 방문 돌봄 · 10:00 ~ 16:00</Text>
          </View>
        </View>
        <LiveTracker steps={["출발", "도착", "돌봄 중", "마침"]} current={step} color="#1C7ED6" spring={SPRING} />
      </View>
      <Text style={fs.h}>오늘 돌봄 일지</Text>
      {F_NOTES.slice(0, step >= 2 ? 3 : 1).map((x, j) => (
        <View key={x.t} style={fs.note}>
          <DoubleTapLike liked={thanks.includes(j)} onChange={(v) => setThanks((l) => (v ? [...l, j] : l.filter((k) => k !== j)))} accessibilityLabel="고마워요">
            <View style={[fs.photo, gradient(x.c[0], x.c[1], 160)]} />
          </DoubleTapLike>
          <View style={fs.noteBody}>
            <Text style={fs.time}>{x.t}</Text>
            <Text style={fs.text}>{x.d}</Text>
          </View>
        </View>
      ))}
      <Text style={fs.hint}>사진을 두 번 누르면 고마움을 전해요</Text>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F8F9FA", flex: 1 },
  body: { gap: 12, paddingBottom: 24, paddingHorizontal: 16 },
  card: { backgroundColor: "#fff", borderRadius: 20, gap: 16, padding: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  avatar: { borderRadius: 22, height: 44, width: 44 },
  name: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
  h: { color: "#191F28", fontSize: 15, fontWeight: "700", marginTop: 8 },
  note: { backgroundColor: "#fff", borderRadius: 18, overflow: "hidden" },
  photo: { height: 120 },
  noteBody: { padding: 12 },
  time: { color: "rgba(0,0,0,0.4)", fontSize: 12, fontWeight: "600" },
  text: { color: "#191F28", fontSize: 15 },
  hint: { color: "rgba(0,0,0,0.35)", fontSize: 12, textAlign: "center" },
});
`,
  );

/* ───────────── 반려동물 ───────────── */

const pet = () =>
  frame(
    ["progress-ring", "reorder-list"],
    [react("useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
/** 분야 화면 — 첫 탭. 아이 사진 머리가 내리면 작아지고, 다시 살 것 순서 바꾸기 */
function Frame({ topInset }: { topInset: number }) {
  const y = useRef(new Animated.Value(0)).current;
  const [list, setList] = useState(["연어 사료 2kg", "관절 간식", "배변 패드 100매", "장난감 쥐"]);
  const [walk, setWalk] = useState(23);
  const [dragging, setDragging] = useState(false);
  const t = (a: number, b: number) => y.interpolate({ inputRange: [0, 160], outputRange: [a, b], extrapolate: "clamp" });
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      {/* 접히는 머리: 내리면 사진과 이름이 작아진다 */}
      <Animated.View style={[fs.header, gradient("#FFD8A8", "#FFF9F0", 180), { height: t(228, 80) }]}>
        <Animated.View style={[fs.photo, gradient("#E8A87C", "#A0522D"), { width: t(96, 44), height: t(96, 44), borderRadius: 48 }]} />
        <View>
          <Animated.Text style={[fs.name, { fontSize: t(24, 18) }]}>보리</Animated.Text>
          <Text style={fs.muted}>말티푸 · 3살 · 4.2kg</Text>
        </View>
      </Animated.View>
      <Animated.ScrollView
        scrollEnabled={!dragging}
        contentContainerStyle={fs.body}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: false })}
      >
        <View style={fs.card}>
          <ProgressRing progress={walk / 40} size={78} strokeWidth={9} color="#FD7E14" label={\`산책 \${walk}분\`} spring={SPRING}>
            <Text style={fs.walk}>{walk}분</Text>
          </ProgressRing>
          <View style={fs.flex}>
            <Text style={fs.h}>오늘 산책 40분 목표</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setWalk((w) => Math.min(40, w + 5));
              }}
              style={fs.add}
            >
              <Text style={fs.addText}>+5분 기록</Text>
            </Pressable>
          </View>
        </View>
        <Text style={fs.h}>다시 살 것 · 끌어서 순서 바꾸기</Text>
        <ReorderList
          data={list}
          keyOf={(x) => x}
          labelOf={(x) => x}
          spring={SPRING}
          onDragChange={setDragging}
          onReorder={(a, b) => setList((l) => moveItem(l, a, b))}
          renderItem={(x, j, handle) => (
            <View style={fs.item}>
              <Text style={fs.num}>{j + 1}</Text>
              <Text style={fs.itemText}>{x}</Text>
              {handle}
            </View>
          )}
        />
      </Animated.ScrollView>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#FFF9F0", flex: 1 },
  flex: { flex: 1, gap: 8 },
  header: { alignItems: "flex-end", flexDirection: "row", gap: 12, paddingBottom: 12, paddingHorizontal: 16 },
  photo: { borderColor: "#fff", borderWidth: 4 },
  name: { color: "#191F28", fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
  body: { gap: 16, paddingBottom: 200, paddingHorizontal: 16, paddingTop: 12 },
  card: { alignItems: "center", backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", gap: 16, padding: 16 },
  walk: { color: "#191F28", fontSize: 14, fontWeight: "800" },
  h: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  add: { alignSelf: "flex-start", backgroundColor: "#FFF4E6", borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
  addText: { color: "#E8590C", fontSize: 13, fontWeight: "700" },
  item: { alignItems: "center", backgroundColor: "#fff", borderRadius: 16, flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  num: { color: "#FD7E14", fontSize: 13, fontWeight: "700" },
  itemText: { color: "#191F28", flex: 1, fontSize: 15, fontWeight: "600" },
});
`,
  );

/* ───────────── 쇼핑 분야 공통 ───────────── */

const WON = `
const fWon = (n: number) => \`\${n.toLocaleString("ko-KR")}원\`;
`;

/** 비율로 자리 잡기 (그림 그릴 때) */
const AT = `
const fAt = (x: number, y: number, w: number, h: number): ViewStyle => ({ position: "absolute", left: \`\${x * 100}%\`, top: \`\${y * 100}%\`, width: \`\${w * 100}%\`, height: \`\${h * 100}%\` });
`;

/** 두 색이 흐르는 바탕 (gradient 는 뼈대에 있다) */
const GRAD = `
function FGrad({ a, b, deg = 135, style, children }: { a: string; b: string; deg?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <View style={[{ overflow: "hidden" }, gradient(a, b, deg), style]}>{children}</View>;
}
`;

/** 눌리면 쏙 들어갔다가 통통 튀는 큰 버튼 */
const BTN = `
function FBtn({ label, onPress, bg, ink, height }: { label: string; onPress: () => void; bg: string; ink: string; height: number }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number, bouncy: boolean) => Animated.spring(s, { toValue: v, useNativeDriver: true, ...(bouncy ? { stiffness: 600, damping: 9, mass: 1 } : { stiffness: 900, damping: 40, mass: 1 }) }).start();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => to(0.94, false)}
      onPressOut={() => to(1, true)}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      <Animated.View style={{ height, borderRadius: 16, backgroundColor: bg, alignItems: "center", justifyContent: "center", transform: [{ scale: s }] }}>
        <Text style={{ color: ink, fontSize: 16, fontWeight: "700" }}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}
`;

/** 화면 안에서 아래에서 올라오는 시트. 바깥을 누르면 닫힌다 */
const SHEET = `
function FSheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(y, { toValue: open ? 1 : 0, useNativeDriver: true, ...SPRING }).start();
  }, [open, y]);
  return (
    <View
      pointerEvents={open ? "auto" : "none"}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? "auto" : "no-hide-descendants"}
      style={StyleSheet.absoluteFill}
    >
      <Pressable accessibilityLabel="닫기" onPress={onClose} style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)", opacity: y }]} />
      </Pressable>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLabel={label}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "#fff",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingHorizontal: 20,
          paddingTop: 10,
          paddingBottom: 24,
          transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [600, 0] }) }],
        }}
      >
        <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(0,0,0,0.12)", marginBottom: 14 }} />
        {children}
        {/* 통통 튀어 살짝 더 올라갈 때 아래가 비지 않게 */}
        <View style={{ position: "absolute", left: 0, right: 0, top: "100%", height: 200, backgroundColor: "#fff" }} />
      </Animated.View>
    </View>
  );
}
`;

/** 아래에 떠 있는 장바구니 막대: 개수가 바뀌면 통통 튄다 */
const CART = `
function FCart({ count, total, label, onPress, note }: { count: number; total: number; label: string; onPress: (() => void) | null; note: string | null }) {
  const y = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(y, { toValue: count > 0 ? 1 : 0, useNativeDriver: true, ...SPRING }).start();
    if (count > 0) {
      pop.setValue(1.5);
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 600, damping: 12, mass: 1 }).start();
    }
  }, [count, y, pop]);
  return (
    <Animated.View
      pointerEvents={count > 0 ? "box-none" : "none"}
      style={{ position: "absolute", left: 12, right: 12, bottom: 12, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [140, 0] }) }] }}
    >
      {note && (
        <View style={{ alignSelf: "flex-start", backgroundColor: "#191F28", borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 6 }}>
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{note}</Text>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={\`\${label}, \${count}개\`}
        disabled={!onPress}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPress?.();
        }}
        style={{ height: 56, borderRadius: 16, backgroundColor: "#191F28", flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 }}
      >
        <Animated.View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", transform: [{ scale: pop }] }}>
          <Text style={{ fontSize: 14, fontWeight: "800", color: "#191F28" }}>{count}</Text>
        </Animated.View>
        <Text style={{ flex: 1, color: "#fff", fontSize: 16, fontWeight: "700" }}>{label}</Text>
        <RollingCounter value={total} suffix="원" style={{ color: "#fff", fontSize: 16, fontWeight: "800" }} />
      </Pressable>
    </Animated.View>
  );
}
`;

/** 고르면 까맣게 차오르는 칸 */
const CHIP = `
function FChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      hitSlop={6}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => ({ borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: on ? "#191F28" : "#F2F4F6", transform: [{ scale: pressed ? 0.94 : 1 }] })}
    >
      <Text style={{ fontSize: 14, fontWeight: "600", color: on ? "#fff" : "rgba(0,0,0,0.6)" }}>{label}</Text>
    </Pressable>
  );
}
`;

/** 바탕이 흰 칩(뷰티): 옅은 그림자로 띄운다 */
const CHIP_WHITE = CHIP.replace("paddingHorizontal: 14, paddingVertical: 7", 'boxShadow: "0 1px 6px rgba(0,0,0,0.12)", paddingHorizontal: 12, paddingVertical: 6')
  .replace('"#F2F4F6"', '"#fff"')
  .replace("fontSize: 14,", "fontSize: 13,")
  .replace('"rgba(0,0,0,0.6)"', '"#333D4B"');

const CHOICE = `
function FChoice({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => ({
        height: 44,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: on ? "#191F28" : "rgba(0,0,0,0.1)",
        backgroundColor: on ? "#191F28" : "#fff",
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <Text style={{ fontSize: 15, fontWeight: "700", color: on ? "#fff" : "#191F28" }}>{label}</Text>
    </Pressable>
  );
}
`;

/** 사진 위의 + 점 */
const DOT = `
function FDot({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: on ? 1 : 0, useNativeDriver: true, stiffness: 400, damping: 22, mass: 1 }).start();
  }, [on, s]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
    >
      <Animated.View
        style={{ width: 28, height: 28, margin: 1, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", elevation: 4, shadowOpacity: 0.25, shadowRadius: 6, transform: [{ rotate: s.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "45deg"] }) }] }}
      >
        <Text style={{ fontSize: 16, fontWeight: "700", color: "#000" }}>+</Text>
      </Animated.View>
    </Pressable>
  );
}
`;

/* ───────────── 쇼핑: 사진 넘기기 → 옵션 시트 → 밀어서 결제 ───────────── */

const shop = () =>
  frame(
    ["snap-carousel", "slide-to-act"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}${BTN}${SHEET}${CHOICE}
const F_SHOTS = [
  ["#E7E5E4", "#A8A29E"],
  ["#D6D3D1", "#78716C"],
  ["#F5F5F4", "#D6D3D1"],
  ["#E7E5E4", "#57534E"],
];

/** 분야 화면 — 첫 탭. 사진 넘기기 → 옵션 시트 → 밀어서 결제 */
function Frame({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <ScrollView contentContainerStyle={fs.scroll}>
        <SnapCarousel
          data={F_SHOTS}
          keyOf={(c) => c.join()}
          height={360}
          itemFraction={1}
          spacing={0}
          borderRadius={0}
          accessibilityLabel="상품 사진"
          color={BRAND}
          spring={SPRING}
          renderItem={(c, j) => (
            <FGrad a={c[0]} b={c[1]} deg={160} style={fs.shot}>
              <View style={[fs.knit, { transform: [{ rotate: \`\${j * 6 - 8}deg\` }] }]} />
            </FGrad>
          )}
        />
        <View style={fs.info}>
          <Text style={fs.muted}>기본 옷장</Text>
          <Text style={fs.name}>가벼운 울 니트 · 차콜</Text>
          <Text style={fs.priceRow}>
            <Text style={fs.sale}>30% </Text>
            <Text style={fs.price}>48,300원</Text>
          </Text>
          <Text style={fs.muted}>★ 4.8 · 후기 1,203개 · 내일 도착</Text>
          <View style={fs.perks}>
            {["무료 배송", "무료 반품", "포인트 2%"].map((x) => (
              <View key={x} style={fs.perk}>
                <Text style={fs.perkText}>{x}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={fs.buy}>
        <FBtn label={paid ? "주문 완료 ✓" : "구매하기"} onPress={() => setOpen(true)} bg="#191F28" ink="#fff" height={56} />
      </View>
      <FSheet open={open} onClose={() => setOpen(false)} label="옵션 고르기">
        <Text style={fs.h}>사이즈</Text>
        <View style={fs.sizes}>
          {["S", "M", "L", "XL"].map((s) => (
            <View key={s} style={fs.flex}>
              <FChoice label={s} on={size === s} onPress={() => setSize(s)} />
            </View>
          ))}
        </View>
        {size ? (
          <SlideToAct
            key={size}
            label={\`밀어서 \${size} 사이즈 결제\`}
            doneLabel="결제 완료"
            spring={SPRING}
            onComplete={() => {
              setPaid(true);
              setTimeout(() => setOpen(false), 700);
            }}
          />
        ) : (
          <View style={fs.wait}>
            <Text style={fs.waitText}>사이즈를 먼저 골라 주세요</Text>
          </View>
        )}
      </FSheet>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingBottom: 100 },
  shot: { alignItems: "center", flex: 1, justifyContent: "center" },
  knit: { backgroundColor: "#44403C", borderBottomLeftRadius: 12, borderBottomRightRadius: 12, borderTopLeftRadius: 30, borderTopRightRadius: 30, height: 160, width: 128 },
  info: { gap: 4, paddingHorizontal: 20, paddingTop: 16 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
  name: { color: "#191F28", fontSize: 20, fontWeight: "700" },
  priceRow: { marginTop: 4 },
  sale: { color: "#F04452", fontSize: 18, fontWeight: "800" },
  price: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  perks: { flexDirection: "row", gap: 8, marginTop: 16 },
  perk: { alignItems: "center", backgroundColor: "#F7F8FA", borderRadius: 12, flex: 1, paddingVertical: 12 },
  perkText: { color: "rgba(0,0,0,0.55)", fontSize: 12, fontWeight: "600" },
  buy: { bottom: 12, left: 16, position: "absolute", right: 16 },
  h: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  sizes: { flexDirection: "row", gap: 8, marginBottom: 20, marginTop: 12 },
  wait: { alignItems: "center", backgroundColor: "#F2F4F6", borderRadius: 28, height: 56, justifyContent: "center" },
  waitText: { color: "rgba(0,0,0,0.4)", fontSize: 15, fontWeight: "600" },
});
`,
  );

/* ───────────── 장보기: 담을 때마다 떠 있는 막대가 바뀌고, 마감 시간이 줄어든다 ───────────── */

const grocery = () =>
  frame(
    ["haptic-slider", "rolling-counter"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "LayoutAnimation", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${WON}${GRAD}${CART}${CHOICE}
const F_GOODS = [
  { name: "유기농 바나나", unit: "1송이", price: 4980, c: ["#FEF08A", "#FACC15"] },
  { name: "제주 당근", unit: "1kg", price: 3480, c: ["#FDBA74", "#EA580C"] },
  { name: "무항생제 달걀", unit: "10구", price: 5980, c: ["#FEF3C7", "#D6D3D1"] },
  { name: "두부 한 모", unit: "300g", price: 1980, c: ["#F5F5F4", "#E7E5E4"] },
  { name: "시금치", unit: "1단", price: 2480, c: ["#86EFAC", "#15803D"] },
  { name: "우유", unit: "900ml", price: 2780, c: ["#E0F2FE", "#7DD3FC"] },
];

function FRound({ label, text, onPress, light }: { label: string; text: string; onPress: () => void; light: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [fs.round, light && fs.roundLight, pressed && { transform: [{ scale: 0.85 }] }]}>
      <Text style={[fs.roundText, light && fs.ink]}>{text}</Text>
    </Pressable>
  );
}

/** 분야 화면 — 첫 탭. 담을 때마다 막대가 통통, 마감 시간이 줄어든다 */
function Frame({ topInset }: { topInset: number }) {
  const [qty, setQty] = useState(F_GOODS.map(() => 0));
  const [grams, setGrams] = useState(600);
  const [beef, setBeef] = useState(false);
  const [left, setLeft] = useState(2 * 3600 + 14 * 60 + 33);
  useEffect(() => {
    // 오늘 마감까지 남은 시간이 1초씩 줄어든다
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const [ordered, setOrdered] = useState(0);
  useEffect(() => {
    if (!ordered) return;
    const t = setTimeout(() => setOrdered(0), 2200);
    return () => clearTimeout(t);
  }, [ordered]);
  const add = (j: number, d: number) => {
    if (d > 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else Haptics.selectionAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setQty((q) => q.map((v, k) => (k === j ? Math.max(0, v + d) : v)));
  };
  const count = qty.reduce((a, b) => a + b, 0) + (beef ? 1 : 0);
  const total = qty.reduce((s, v, j) => s + v * F_GOODS[j].price, 0) + (beef ? Math.round((grams / 100) * 6900) : 0);
  const hh = Math.floor(left / 3600);
  const mm = Math.floor((left % 3600) / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <View style={[fs.page, { paddingTop: topInset + 8 }]}>
      <ScrollView contentContainerStyle={fs.body}>
        <Text style={fs.title}>내일 아침 도착</Text>
        <View style={fs.grid}>
          {F_GOODS.map((g, j) => (
            <View key={g.name} style={fs.cell}>
              <FGrad a={g.c[0]} b={g.c[1]} deg={150} style={fs.photo}>
                <View style={fs.corner}>
                  {qty[j] === 0 ? (
                    <FRound label={\`\${g.name} 담기\`} text="+" onPress={() => add(j, 1)} light />
                  ) : (
                    <View style={fs.stepper}>
                      <FRound label="빼기" text="−" onPress={() => add(j, -1)} light={false} />
                      <Text style={fs.qty}>{qty[j]}</Text>
                      <FRound label="더하기" text="+" onPress={() => add(j, 1)} light={false} />
                    </View>
                  )}
                </View>
              </FGrad>
              <Text numberOfLines={1} style={fs.name}>
                {g.name}
              </Text>
              <Text style={fs.muted}>{g.unit}</Text>
              <Text style={fs.price}>{fWon(g.price)}</Text>
            </View>
          ))}
        </View>
        <View style={fs.beef}>
          <View style={fs.row}>
            <View style={fs.flex}>
              <Text style={fs.beefName}>한우 국거리</Text>
              <Text style={fs.muted}>100g 6,900원 · 원하는 만큼</Text>
            </View>
            <FChoice label={beef ? "담음" : "담기"} on={beef} onPress={() => setBeef((b) => !b)} />
          </View>
          <HapticSlider value={grams} onValueChange={setGrams} min={300} max={1200} step={100} format={(v) => \`\${v}g\`} accessibilityLabel="무게" color={BRAND} spring={SPRING} />
        </View>
      </ScrollView>
      <FCart
        count={count}
        total={total}
        label="주문하기"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setOrdered(count);
          setQty(F_GOODS.map(() => 0));
          setBeef(false);
        }}
        note={\`\${hh}시간 \${mm}분 \${ss}초 안에 주문하면 내일 아침 도착\`}
      />
      {ordered > 0 && (
        <View style={fs.ordered}>
          <Text style={fs.orderedText}>{ordered}개 주문했어요 ✓ 내일 아침에 만나요</Text>
        </View>
      )}
    </View>
  );
}

const fs = StyleSheet.create({
  ordered: { alignItems: "center", backgroundColor: "#2F9E44", borderRadius: 16, bottom: 12, height: 56, justifyContent: "center", left: 12, position: "absolute", right: 12 },
  orderedText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  body: { paddingBottom: 130, paddingHorizontal: 16 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6, marginTop: 12 },
  cell: { marginBottom: 16, paddingHorizontal: 6, width: "50%" },
  photo: { aspectRatio: 1, borderRadius: 16 },
  corner: { bottom: 8, position: "absolute", right: 8 },
  round: { alignItems: "center", borderRadius: 18, height: 36, justifyContent: "center", width: 36 },
  roundLight: { backgroundColor: "#fff", elevation: 3, shadowOpacity: 0.15, shadowRadius: 6 },
  roundText: { color: "#fff", fontSize: 20 },
  ink: { color: "#191F28" },
  stepper: { alignItems: "center", backgroundColor: "#191F28", borderRadius: 20, flexDirection: "row", paddingHorizontal: 2 },
  qty: { color: "#fff", fontWeight: "700", textAlign: "center", width: 24 },
  name: { color: "#191F28", fontSize: 14, fontWeight: "600", marginTop: 6 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 12 },
  price: { color: "#191F28", fontSize: 15, fontWeight: "800" },
  beef: { backgroundColor: "#FFF5F5", borderRadius: 18, gap: 12, marginTop: 8, padding: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 8 },
  beefName: { color: "#191F28", fontSize: 15, fontWeight: "700" },
});
`,
  );

/* ───────────── 주문: 따라오는 분류 탭 → 옵션 시트 → 배달 진행 ───────────── */

const order = () =>
  frame(
    ["sticky-tab-sync", "live-tracker", "rolling-counter"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `${WON}${BTN}${SHEET}${CART}
const F_MENU: { cat: string; items: { name: string; price: number; d: string }[] }[] = [
  { cat: "인기", items: [{ name: "바삭 치킨 반반", price: 21000, d: "양념 반 · 후라이드 반" }, { name: "파닭", price: 23000, d: "대파 듬뿍" }] },
  { cat: "치킨", items: [{ name: "후라이드", price: 18000, d: "겉바속촉" }, { name: "간장 치킨", price: 20000, d: "단짠 간장" }, { name: "매운 양념", price: 20000, d: "땀나는 매운맛" }] },
  { cat: "사이드", items: [{ name: "치즈볼 5알", price: 5000, d: "쭉 늘어나는" }, { name: "감자튀김", price: 4000, d: "두껍게" }] },
  { cat: "음료", items: [{ name: "콜라 1.25L", price: 2500, d: "" }, { name: "사이다 1.25L", price: 2500, d: "" }] },
];
const F_OPTS = [
  { name: "보통", add: 0 },
  { name: "순살로 변경", add: 2000 },
  { name: "뼈 많이", add: 0 },
];
const F_TITLES = ["주문을 받았어요", "맛있게 만들고 있어요", "가게에서 출발했어요", "도착했어요!"];

/** 가게에서 집까지 오토바이가 달린다 */
function FRoad({ step }: { step: number }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(x, { toValue: [0.08, 0.08, 0.5, 0.82][step], duration: 1600, useNativeDriver: false }).start();
  }, [step, x]);
  return (
    <View style={fs.road}>
      <View style={fs.lane} />
      <Text style={[fs.emoji, { left: 10 }]}>🏪</Text>
      <Text style={[fs.emoji, { right: 10 }]}>🏠</Text>
      <Animated.Text style={[fs.bike, { left: x.interpolate({ inputRange: [0, 1], outputRange: ["0%", "88%"] }) }]}>🛵</Animated.Text>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 따라오는 분류 탭 → 옵션 시트 → 배달 진행 */
function Frame({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(F_MENU[0].items[0]);
  const [opt, setOpt] = useState(0);
  const [n, setN] = useState(1);
  const [cart, setCart] = useState({ count: 0, total: 0 });
  const [step, setStep] = useState(-1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const order = () => {
    setStep(0);
    [1, 2, 3].forEach((s) =>
      timers.current.push(
        setTimeout(() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setStep(s);
        }, 1800 * s),
      ),
    );
  };
  if (step >= 0)
    return (
      <View style={[fs.page, fs.track, { paddingTop: topInset + 16 }]}>
        <Text style={fs.big}>{F_TITLES[step]}</Text>
        <Text style={fs.muted}>바삭 치킨집 · {cart.count}개</Text>
        <FRoad step={step} />
        <LiveTracker steps={["주문 접수", "조리 중", "배달 중", "도착"]} current={step} eta={step < 3 ? \`\${(3 - step) * 9}분\` : undefined} color="#2AC1BC" spring={SPRING} />
        <View style={fs.flex} />
        <FBtn
          label="메뉴로 돌아가기"
          bg="#F2F4F6"
          ink="rgba(0,0,0,0.6)"
          height={48}
          onPress={() => {
            timers.current.forEach(clearTimeout);
            timers.current = [];
            setStep(-1);
            setCart({ count: 0, total: 0 });
          }}
        />
      </View>
    );
  const price = (cur.price + F_OPTS[opt].add) * n;
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <StickyTabSync
        color="#191F28"
        spring={SPRING}
        header={
          <View style={fs.store}>
            <Text style={fs.storeName}>바삭 치킨집</Text>
            <Text style={fs.muted}>★ 4.9 · 배달 25~35분 · 배달비 2,000원</Text>
          </View>
        }
        sections={F_MENU.map((m, k) => ({
          key: m.cat,
          title: m.cat,
          content: (
            <View style={[fs.section, k === F_MENU.length - 1 && fs.last]}>
              <Text style={fs.cat}>{m.cat}</Text>
              {m.items.map((it) => (
                <Pressable
                  key={it.name}
                  accessibilityRole="button"
                  accessibilityLabel={\`\${it.name} \${fWon(it.price)}\`}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setCur(it);
                    setOpt(0);
                    setN(1);
                    setOpen(true);
                  }}
                  style={fs.item}
                >
                  <View style={fs.flex}>
                    <Text style={fs.itemName}>{it.name}</Text>
                    {!!it.d && <Text style={fs.muted}>{it.d}</Text>}
                    <Text style={fs.itemPrice}>{fWon(it.price)}</Text>
                  </View>
                  <View style={[fs.thumb, gradient("#FDBA74", "#C2410C", 150)]} />
                </Pressable>
              ))}
            </View>
          ),
        }))}
      />
      <FCart count={cart.count} total={cart.total} label="주문하기" onPress={order} note={null} />
      <FSheet open={open} onClose={() => setOpen(false)} label="옵션">
        <Text style={fs.big}>{cur.name}</Text>
        {F_OPTS.map((o, j) => (
          <Pressable
            key={o.name}
            accessibilityRole="radio"
            accessibilityState={{ checked: j === opt }}
            onPress={() => {
              Haptics.selectionAsync();
              setOpt(j);
            }}
            style={fs.opt}
          >
            <View style={[fs.radio, j === opt && fs.radioOn]}>{j === opt && <View style={fs.radioDot} />}</View>
            <Text style={fs.optName}>{o.name}</Text>
            {o.add > 0 && <Text style={fs.muted}>+{fWon(o.add)}</Text>}
          </Pressable>
        ))}
        <View style={fs.buyRow}>
          <View style={fs.stepper}>
            <Pressable accessibilityRole="button" accessibilityLabel="빼기" onPress={() => (Haptics.selectionAsync(), setN((x) => Math.max(1, x - 1)))} style={fs.stepBtn}>
              <Text style={fs.stepText}>−</Text>
            </Pressable>
            <Text style={fs.n}>{n}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="더하기" onPress={() => (Haptics.selectionAsync(), setN((x) => x + 1))} style={fs.stepBtn}>
              <Text style={fs.stepText}>+</Text>
            </Pressable>
          </View>
          <View style={fs.flex}>
            <FBtn
              label={\`\${fWon(price)} 담기\`}
              bg="#2AC1BC"
              ink="#fff"
              height={48}
              onPress={() => {
                setCart((c) => ({ count: c.count + n, total: c.total + price }));
                setOpen(false);
              }}
            />
          </View>
        </View>
      </FSheet>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  track: { gap: 8, paddingBottom: 16, paddingHorizontal: 20 },
  big: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
  road: { backgroundColor: "#EEF1EC", borderRadius: 20, height: 150, marginVertical: 16 },
  lane: { backgroundColor: "#fff", borderRadius: 4, height: 8, left: 24, position: "absolute", right: 24, top: 71 },
  emoji: { fontSize: 24, position: "absolute", top: 58 },
  bike: { fontSize: 26, position: "absolute", top: 36 },
  store: { paddingHorizontal: 16, paddingVertical: 4 },
  storeName: { color: "#191F28", fontSize: 20, fontWeight: "800" },
  section: { paddingHorizontal: 16, paddingTop: 16 },
  last: { paddingBottom: 260 },
  cat: { color: "#191F28", fontSize: 17, fontWeight: "800", marginBottom: 4 },
  item: { alignItems: "center", borderBottomColor: "rgba(0,0,0,0.05)", borderBottomWidth: 1, flexDirection: "row", gap: 12, paddingVertical: 14 },
  itemName: { color: "#191F28", fontSize: 16, fontWeight: "600" },
  itemPrice: { color: "#191F28", fontSize: 15, fontWeight: "700", marginTop: 4 },
  thumb: { borderRadius: 12, height: 72, width: 72 },
  opt: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  radio: { alignItems: "center", borderColor: "rgba(0,0,0,0.25)", borderRadius: 10, borderWidth: 2, height: 20, justifyContent: "center", width: 20 },
  radioOn: { borderColor: "#2AC1BC" },
  radioDot: { backgroundColor: "#2AC1BC", borderRadius: 5, height: 10, width: 10 },
  optName: { color: "#191F28", flex: 1, fontSize: 15 },
  buyRow: { alignItems: "center", flexDirection: "row", gap: 12, marginTop: 16 },
  stepper: { alignItems: "center", borderColor: "rgba(0,0,0,0.1)", borderRadius: 12, borderWidth: 1, flexDirection: "row", height: 48 },
  stepBtn: { alignItems: "center", height: 46, justifyContent: "center", width: 40 },
  stepText: { color: "#191F28", fontSize: 20 },
  n: { color: "#191F28", fontWeight: "700", textAlign: "center", width: 24 },
});
`,
  );

/* ───────────── 선물: 메시지 카드를 골라 뒤집어 쓰고, 보내면 축하 ───────────── */

const gift = () =>
  frame(
    ["flip-card", "confetti-burst"],
    [react("useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}${BTN}
const F_CARDS = [
  { t: "생일 축하해", c: ["#FDA4AF", "#E11D48"], e: "🎂" },
  { t: "고마워요", c: ["#FDE68A", "#F59E0B"], e: "🌻" },
  { t: "힘내요", c: ["#93C5FD", "#2563EB"], e: "💪" },
  { t: "축하해요", c: ["#C4B5FD", "#7C3AED"], e: "🎉" },
];

/** 분야 화면 — 첫 탭. 카드를 골라 뒤집어 쓰고, 보내면 축하 */
function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const [card, setCard] = useState(0);
  const [flip, setFlip] = useState(false);
  const [msg, setMsg] = useState("늘 고마워! 맛있는 거 먹어 🙂");
  const [sent, setSent] = useState(false);
  const c = F_CARDS[card];
  return (
    <ConfettiBurst ref={confetti}>
      <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
        <View style={fs.to}>
          <FGrad a="#FED7AA" b="#FB923C" style={fs.toImg} />
          <View style={fs.flex}>
            <Text style={fs.muted}>주소는 받는 사람이 적어요</Text>
            <Text numberOfLines={1} style={fs.toName}>
              지우에게 · 케이크 교환권
            </Text>
          </View>
          <Text style={fs.toPrice}>25,000원</Text>
        </View>
        <Text style={fs.h}>메시지 카드 고르기</Text>
        <View style={fs.cards}>
          {F_CARDS.map((x, j) => (
            <Pressable
              key={x.t}
              accessibilityRole="button"
              accessibilityLabel={x.t}
              accessibilityState={{ selected: j === card }}
              onPress={() => {
                Haptics.selectionAsync();
                setCard(j);
                setFlip(false);
              }}
              style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.9 : j === card ? 1.08 : 1 }] })}
            >
              <FGrad a={x.c[0]} b={x.c[1]} style={[fs.pick, j === card && fs.pickOn]}>
                <Text style={fs.pickEmoji}>{x.e}</Text>
              </FGrad>
            </Pressable>
          ))}
        </View>
        <FlipCard
          label="메시지 카드"
          height={250}
          flipped={flip}
          onFlip={setFlip}
          spring={SPRING}
          front={
            <FGrad a={c.c[0]} b={c.c[1]} deg={150} style={fs.front}>
              <Text style={fs.frontEmoji}>{c.e}</Text>
              <Text style={fs.frontTitle}>{c.t}</Text>
              <Text style={fs.frontHint}>눌러서 뒤집고 메시지 쓰기</Text>
            </FGrad>
          }
          back={
            <View style={fs.back}>
              <Text style={fs.backTo}>TO. 지우</Text>
              <TextInput value={msg} onChangeText={setMsg} multiline accessibilityLabel="메시지" style={fs.input} />
            </View>
          }
        />
        <FBtn
          label={sent ? "선물을 보냈어요 🎁" : "25,000원 선물하기"}
          bg={sent ? "#20C997" : "#191F28"}
          ink="#fff"
          height={56}
          onPress={() => {
            if (sent) return;
            setSent(true);
            confetti.current?.burst(); // 터질 때 heavyImpact 가 함께 울린다
          }}
        />
      </ScrollView>
    </ConfettiBurst>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#FFF8F3", flex: 1 },
  flex: { flex: 1 },
  body: { gap: 14, paddingBottom: 24, paddingHorizontal: 16 },
  to: { alignItems: "center", backgroundColor: "#fff", borderRadius: 16, flexDirection: "row", gap: 12, padding: 12 },
  toImg: { borderRadius: 12, height: 52, width: 52 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 12 },
  toName: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  toPrice: { color: "#191F28", fontSize: 15, fontWeight: "800" },
  h: { color: "#191F28", fontSize: 16, fontWeight: "700", marginTop: 6 },
  cards: { flexDirection: "row", gap: 10 },
  pick: { alignItems: "center", borderRadius: 14, height: 60, justifyContent: "center", width: 60 },
  pickOn: { borderColor: "#191F28", borderWidth: 3 },
  pickEmoji: { fontSize: 24 },
  front: { alignItems: "center", borderRadius: 22, flex: 1, justifyContent: "center" },
  frontEmoji: { fontSize: 52 },
  frontTitle: { color: "#fff", fontSize: 24, fontWeight: "800" },
  frontHint: { color: "rgba(255,255,255,0.8)", fontSize: 12, marginTop: 8 },
  back: { backgroundColor: "#fff", borderRadius: 22, elevation: 4, flex: 1, padding: 20, shadowOpacity: 0.08, shadowRadius: 20 },
  backTo: { color: "rgba(0,0,0,0.4)", fontSize: 13, fontWeight: "700" },
  input: { color: "#191F28", flex: 1, fontSize: 18, lineHeight: 27, marginTop: 8, textAlignVertical: "top" },
});
`,
  );

/* ───────────── 맛집 웨이팅: 인원 고르고 줄 서기 → 앞 팀 수가 실시간으로 줄어든다 ───────────── */

const waitlist = () =>
  frame(
    ["wheel-picker", "value-flash"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "LayoutAnimation", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `${BTN}
/** 분야 화면 — 첫 탭. 인원 고르고 줄 서기 → 앞 팀이 줄어든다 */
function Frame({ topInset }: { topInset: number }) {
  const [people, setPeople] = useState(2);
  const [no, setNo] = useState<number | null>(null);
  const [ahead, setAhead] = useState(7);
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (no === null || ahead <= 0) return;
    const id = setTimeout(() => {
      const nx = ahead - 1;
      if (nx === 0) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // 내 차례
        pop.setValue(0.6);
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 400, damping: 12, mass: 1 }).start();
      } else Haptics.selectionAsync();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setAhead(nx);
    }, 2200);
    return () => clearTimeout(id);
  }, [no, ahead, pop]);
  return (
    <ScrollView style={fs.page} contentContainerStyle={fs.scroll}>
      <View style={[fs.hero, gradient("#F97316", "#4A1C0A", 165), { height: topInset + 180 }]}>
        <Text style={fs.heroName}>골목 끝 파스타</Text>
        <Text style={fs.heroSub}>★ 4.8 · 지금 대기 7팀 · 평균 25분</Text>
      </View>
      <View style={fs.body}>
        {no === null ? (
          <>
            <Text style={fs.h}>몇 명이 오시나요?</Text>
            <WheelPicker columns={[["1명", "2명", "3명", "4명", "5명", "6명"]]} labels={["인원"]} initial={[1]} visible={3} onChange={([v]) => setPeople(v + 1)} />
            <FBtn
              label={\`\${people}명 줄 서기\`}
              bg="#F97316"
              ink="#fff"
              height={56}
              onPress={() => {
                setNo(43);
                setAhead(7);
              }}
            />
          </>
        ) : (
          <View style={fs.center}>
            <Text style={fs.muted}>내 번호 · {people}명</Text>
            <Text style={fs.no}>{no}</Text>
            <View style={fs.card}>
              {ahead > 0 ? (
                <>
                  <Text style={fs.muted}>내 앞 대기</Text>
                  <ValueFlash value={ahead} label="내 앞 대기 팀" format={(v) => \`\${v}팀\`} up="#F04452" down="#20C997" style={fs.ahead} />
                  <View style={fs.dots}>
                    {Array.from({ length: 7 }, (_, j) => (
                      <View key={j} style={[fs.dot, { backgroundColor: j < 7 - ahead ? "#20C997" : "#FED7AA" }, j === 7 - ahead && fs.dotNow]} />
                    ))}
                  </View>
                  <Text style={[fs.muted, fs.centerText]}>약 {ahead * 4}분 남았어요 · 차례가 오면 진동으로 알려요</Text>
                </>
              ) : (
                <Animated.View style={[fs.center, { transform: [{ scale: pop }] }]}>
                  <Text style={fs.enter}>입장해 주세요! 🍝</Text>
                  <Text style={fs.muted}>5분 안에 가게 앞으로 와 주세요</Text>
                </Animated.View>
              )}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setNo(null)} style={fs.cancel}>
              <Text style={fs.cancelText}>줄 서기 취소</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  scroll: { paddingBottom: 24 },
  hero: { justifyContent: "flex-end", padding: 16 },
  heroName: { color: "#fff", fontSize: 22, fontWeight: "800" },
  heroSub: { color: "rgba(255,255,255,0.85)", fontSize: 13 },
  body: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
  h: { color: "#191F28", fontSize: 18, fontWeight: "700" },
  center: { alignItems: "center" },
  centerText: { textAlign: "center" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 14 },
  no: { color: "#F97316", fontSize: 64, fontWeight: "800" },
  card: { alignItems: "center", alignSelf: "stretch", backgroundColor: "#FFF7ED", borderRadius: 20, gap: 8, marginTop: 12, padding: 20 },
  ahead: { color: "#191F28", fontSize: 40, fontWeight: "800" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { borderRadius: 6, height: 12, width: 12 },
  dotNow: { borderRadius: 8, height: 16, width: 16 },
  enter: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  cancel: { padding: 12 },
  cancelText: { color: "rgba(0,0,0,0.45)", fontSize: 14, fontWeight: "600" },
});
`,
  );

/* ───────────── 패션: 코디 사진의 + → 상품, 내 옷과 크기 비교 ───────────── */

const fashion = () =>
  frame(
    ["snap-carousel"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "LayoutAnimation", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${WON}${AT}${GRAD}${BTN}${SHEET}${DOT}
const F_PIECES = [
  { x: 0.52, y: 0.34, name: "오버핏 셔츠", price: 39000, me: 104, it: 112, part: "가슴 단면 (cm)" },
  { x: 0.46, y: 0.64, name: "와이드 슬랙스", price: 45000, me: 98, it: 102, part: "총장 (cm)" },
  { x: 0.4, y: 0.9, name: "가죽 로퍼", price: 69000, me: 260, it: 265, part: "발 길이 (mm)" },
];
const F_SHOTS = ["#D6D3D1", "#A8A29E", "#E7E5E4", "#78716C"];

/** 내 옷(점선) 위로 이 옷이 통 하고 커진다 */
function FSize({ k }: { k: number }) {
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    s.setValue(1);
    Animated.spring(s, { toValue: k, useNativeDriver: true, stiffness: 200, damping: 10, mass: 1 }).start();
  }, [k, s]);
  return (
    <View style={fs.sizeBox}>
      <View style={fs.mine} />
      <Animated.View style={[fs.this, { transform: [{ translateY: -50 }, { scale: s }, { translateY: 50 }] }]} />
    </View>
  );
}

/** 분야 화면 — 첫 탭. 코디 사진의 + → 상품, 내 옷과 크기 비교 */
function Frame({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [compare, setCompare] = useState(false);
  const [bag, setBag] = useState<number[]>([]);
  const p = F_PIECES[sel];
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <ScrollView contentContainerStyle={fs.scroll}>
        <FGrad a="#E7E5E4" b="#D6D3D1" deg={180} style={fs.look}>
          <View style={[fAt(0.41, 0.08, 0.18, 0.14), fs.head]} />
          <View style={[fAt(0.28, 0.22, 0.44, 0.3), fs.shirt]} />
          <View style={[fAt(0.32, 0.5, 0.36, 0.36), fs.pants]} />
          <View style={[fAt(0.38, 0.86, 0.11, 0.05), fs.shoe]} />
          <View style={[fAt(0.51, 0.86, 0.11, 0.05), fs.shoe]} />
          {F_PIECES.map((x, j) => (
            <View key={x.name} style={[fAt(x.x, x.y, 0, 0), fs.dotAt]}>
              <FDot
                label={\`\${x.name} 보기\`}
                on={open && sel === j}
                onPress={() => {
                  setSel(j);
                  setCompare(false);
                  setOpen(true);
                }}
              />
            </View>
          ))}
          <View style={fs.tip}>
            <Text style={fs.tipText}>+ 를 누르면 그 옷이 보여요</Text>
          </View>
        </FGrad>
        <Text style={fs.h}>이 코디의 다른 사진</Text>
        <SnapCarousel data={F_SHOTS} keyOf={(c) => c} height={150} accessibilityLabel="코디 사진" color={BRAND} spring={SPRING} renderItem={(c) => <FGrad a={c} b="#F5F5F4" deg={160} style={fs.fill} />} />
      </ScrollView>
      <FSheet open={open} onClose={() => setOpen(false)} label="상품">
        <View style={fs.row}>
          <FGrad a="#E7E5E4" b="#78716C" style={fs.thumb} />
          <View style={fs.fill}>
            <Text style={fs.name}>{p.name}</Text>
            <Text style={fs.price}>{fWon(p.price)}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: compare }}
          onPress={() => {
            Haptics.selectionAsync();
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setCompare((c) => !c);
          }}
          style={fs.compare}
        >
          <View style={fs.row}>
            <Text style={[fs.fill, fs.compareTitle]}>내 옷과 크기 비교</Text>
            <Text style={fs.muted}>{compare ? "접기" : "보기"}</Text>
          </View>
          {compare && (
            <View style={fs.center}>
              <FSize k={p.it / p.me} />
              <Text style={fs.violet}>
                내 옷 {p.me} → 이 옷 {p.it}
              </Text>
              <Text style={fs.muted}>
                {p.part} · {p.it - p.me} 더 커요
              </Text>
            </View>
          )}
        </Pressable>
        <FBtn
          label={bag.includes(sel) ? \`담았어요 ✓ · 장바구니 \${bag.length}개\` : "장바구니에 담기"}
          bg={bag.includes(sel) ? "#2F9E44" : "#191F28"}
          ink="#fff"
          height={52}
          onPress={() => !bag.includes(sel) && setBag((l) => [...l, sel])}
        />
      </FSheet>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  fill: { flex: 1 },
  scroll: { paddingBottom: 16 },
  look: { height: 460 },
  head: { backgroundColor: "#C8A28A", borderRadius: 999 },
  shirt: { backgroundColor: "#F8FAFC", borderBottomLeftRadius: 16, borderBottomRightRadius: 16, borderTopLeftRadius: 40, borderTopRightRadius: 40, elevation: 2, shadowOpacity: 0.12, shadowRadius: 6 },
  pants: { backgroundColor: "#57534E", borderRadius: 10 },
  shoe: { backgroundColor: "#292524", borderRadius: 99 },
  dotAt: { marginLeft: -15, marginTop: -15, overflow: "visible" },
  tip: { backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 99, bottom: 12, left: 12, paddingHorizontal: 12, paddingVertical: 6, position: "absolute" },
  tipText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  h: { color: "#191F28", fontSize: 16, fontWeight: "700", paddingBottom: 8, paddingHorizontal: 16, paddingTop: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  thumb: { borderRadius: 12, height: 64, width: 64 },
  name: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  price: { color: "#191F28", fontSize: 16, fontWeight: "800" },
  compare: { backgroundColor: "#F7F8FA", borderRadius: 14, gap: 12, marginVertical: 16, padding: 16 },
  compareTitle: { color: "#191F28", fontSize: 14, fontWeight: "700" },
  muted: { color: "rgba(0,0,0,0.4)", fontSize: 12 },
  center: { alignItems: "center", gap: 4 },
  sizeBox: { alignItems: "center", height: 130, justifyContent: "flex-end", width: 200 },
  mine: { borderColor: "rgba(0,0,0,0.4)", borderRadius: 18, borderStyle: "dashed", borderWidth: 2, height: 100, position: "absolute", width: 120 },
  this: { backgroundColor: "rgba(124,58,237,0.1)", borderColor: "#7C3AED", borderRadius: 18, borderWidth: 2, height: 100, width: 120 },
  violet: { color: "#7C3AED", fontSize: 13, fontWeight: "700", marginTop: 8 },
});
`,
  );

/* ───────────── 뷰티: 색 동그라미로 바로 발라 보기, 누르고 있으면 맨얼굴 ───────────── */

const beauty = () =>
  frame(
    ["hold-compare"],
    [react("useState"), rn("Pressable", "ScrollView", "StyleSheet", "Text", "View", "type ViewStyle")],
    `${AT}${CHIP_WHITE}
const F_SHADES: Record<string, { name: string; c: string }[]> = {
  립: [
    { name: "말린 장미", c: "#B4546A" },
    { name: "코랄", c: "#F0766A" },
    { name: "체리", c: "#B0122E" },
    { name: "누드 베이지", c: "#C98B7B" },
    { name: "플럼", c: "#7E2A55" },
  ],
  블러셔: [
    { name: "피치", c: "#F9A38A" },
    { name: "로즈", c: "#F27A9A" },
    { name: "라벤더", c: "#C9A2E8" },
  ],
  섀도: [
    { name: "브라운", c: "#8B5E3C" },
    { name: "골드", c: "#C9A227" },
    { name: "핑크", c: "#E79AAE" },
  ],
};
const F_PARTS = ["립", "블러셔", "섀도"];

/** 그려 낸 얼굴. 색을 주면 그 자리에 옅게 번진다 */
function FFace({ lip, blush, eye }: { lip?: string; blush?: string; eye?: string }) {
  return (
    <View style={[fs.face, gradient("#F3E3D3", "#E8CDB5", 180)]}>
      <View style={[fAt(0.18, 0.14, 0.64, 0.72), fs.skin]} />
      {eye && (
        <>
          <View style={[fAt(0.3, 0.38, 0.18, 0.07), fs.soft, { backgroundColor: eye, opacity: 0.55 }]} />
          <View style={[fAt(0.52, 0.38, 0.18, 0.07), fs.soft, { backgroundColor: eye, opacity: 0.55 }]} />
        </>
      )}
      <View style={[fAt(0.35, 0.43, 0.08, 0.024), fs.brow]} />
      <View style={[fAt(0.57, 0.43, 0.08, 0.024), fs.brow]} />
      {blush && (
        <>
          <View style={[fAt(0.24, 0.53, 0.18, 0.1), fs.soft, { backgroundColor: blush, opacity: 0.4 }]} />
          <View style={[fAt(0.58, 0.53, 0.18, 0.1), fs.soft, { backgroundColor: blush, opacity: 0.4 }]} />
        </>
      )}
      <View style={[fAt(0.41, 0.67, 0.18, 0.055), fs.lip, { backgroundColor: lip ?? "#D99A8C" }]} />
    </View>
  );
}

/** 분야 화면 — 첫 탭. 색 동그라미로 바로 발라 보기, 누르고 있으면 맨얼굴 */
function Frame({ topInset }: { topInset: number }) {
  const [part, setPart] = useState("립");
  const [pick, setPick] = useState<Record<string, number | undefined>>({ 립: 0 });
  const col = (k: string) => {
    const i = pick[k];
    return i === undefined ? undefined : F_SHADES[k][i].c;
  };
  const cur = pick[part];
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 4 }]}>
      <HoldCompare label="메이크업" before={<FFace />} after={<FFace lip={col("립")} blush={col("블러셔")} eye={col("섀도")} />} beforeLabel="맨얼굴" afterLabel="바른 모습" height={400} />
      <Text style={fs.hint}>꾹 누르고 있으면 바르기 전</Text>
      <View style={fs.parts}>
        {F_PARTS.map((k) => (
          <FChip key={k} label={k} on={k === part} onPress={() => setPart(k)} />
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.swatches}>
        {F_SHADES[part].map((s, j) => (
          <Pressable
            key={s.name}
            accessibilityRole="button"
            accessibilityLabel={s.name}
            accessibilityState={{ selected: cur === j }}
            onPress={() => {
              Haptics.selectionAsync();
              // 립은 늘 하나 발라 두고, 나머지는 한 번 더 누르면 지운다
              setPick((p) => ({ ...p, [part]: cur === j && part !== "립" ? undefined : j }));
            }}
            style={fs.swatch}
          >
            <View style={[fs.swatchDot, { backgroundColor: s.c }, cur === j && { boxShadow: \`0 0 0 2px #fff, 0 0 0 4px \${s.c}\`, transform: [{ scale: 1.12 }] }]} />
            <Text style={[fs.swatchName, cur === j && fs.swatchOn]}>{s.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { gap: 10, paddingBottom: 24, paddingHorizontal: 16 },
  face: { flex: 1 },
  skin: { backgroundColor: "#F1CDB0", borderRadius: "46%" },
  soft: { borderRadius: 999 },
  brow: { backgroundColor: "#3B2A20", borderRadius: 99 },
  lip: { borderRadius: "50%" },
  hint: { color: "rgba(0,0,0,0.4)", fontSize: 12, textAlign: "center" },
  parts: { flexDirection: "row", gap: 6 },
  swatches: { gap: 14, paddingHorizontal: 6, paddingVertical: 8 },
  swatch: { alignItems: "center", gap: 6 },
  swatchDot: { borderRadius: 24, height: 48, width: 48 },
  swatchName: { color: "rgba(0,0,0,0.5)", fontSize: 11 },
  swatchOn: { color: "#191F28", fontWeight: "700" },
});
`,
  );

/* ───────────── 인테리어: 사진 속 + 를 누르면 물건 정보, 누르고 있으면 꾸미기 전 ───────────── */

const hotspot = () =>
  frame(
    ["pinch-zoom", "hold-compare"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${WON}${AT}${GRAD}${BTN}${SHEET}${DOT}
const F_ITEMS = [
  { x: 0.3, y: 0.62, name: "모듈 소파 3인", price: 890000, shop: "포근 가구" },
  { x: 0.78, y: 0.38, name: "곡선 스탠드 조명", price: 129000, shop: "빛 공방" },
  { x: 0.62, y: 0.8, name: "원형 러그", price: 159000, shop: "바닥 가게" },
  { x: 0.14, y: 0.4, name: "올리브 나무 화분", price: 49000, shop: "초록 마당" },
];

/** 그려 낸 거실. 꾸민 뒤에는 가구와 빛이 들어온다 */
function FRoom({ styled }: { styled: boolean }) {
  return (
    <View style={[fs.fill, { backgroundColor: styled ? "#EFE6DA" : "#E5E7EB" }]}>
      <View style={[fAt(0, 0.62, 1, 0.38), { backgroundColor: styled ? "#C8A985" : "#BFC5CC" }]} />
      <View style={[fAt(0.42, 0.14, 0.3, 0.26), fs.window, styled ? gradient("#BAE6FD", "#FDE68A", 180) : { backgroundColor: "#D1D5DB" }]} />
      {styled && (
        <>
          <View style={[fAt(0.4, 0.82, 0.44, 0.1), fs.rug]} />
          <View style={[fAt(0.1, 0.6, 0.48, 0.22), fs.sofa]} />
          <View style={[fAt(0.12, 0.56, 0.44, 0.14), fs.sofaBack]} />
          <View style={[fAt(0.758, 0.22, 0.012, 0.4), fs.pole]} />
          <View style={[fAt(0.71, 0.22, 0.12, 0.1), fs.shade]} />
          <View style={[fAt(0.08, 0.54, 0.1, 0.08), fs.pot]} />
          <View style={[fAt(0.05, 0.41, 0.16, 0.14), fs.plant]} />
        </>
      )}
    </View>
  );
}

/** 분야 화면 — 첫 탭. 사진 속 + 를 누르면 물건 정보, 누르고 있으면 꾸미기 전 */
function Frame({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [saved, setSaved] = useState<number[]>([]);
  const [bag, setBag] = useState<number[]>([]);
  const pop = useRef(new Animated.Value(1)).current;
  const it = F_ITEMS[sel];
  const on = saved.includes(sel);
  useEffect(() => {
    if (!open) return;
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 300, damping: 10, mass: 1 }).start();
  }, [open, sel, pop]);
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <ScrollView>
        <View style={fs.by}>
          <FGrad a="#FDE68A" b="#A16207" style={fs.avatar} />
          <Text style={fs.byName}>햇살 드는 거실 · 20평</Text>
        </View>
        <PinchZoom accessibilityLabel="집 사진" spring={SPRING}>
          <View style={fs.photo}>
            <HoldCompare label="꾸미기 전과 비교" before={<FRoom styled={false} />} after={<FRoom styled />} beforeLabel="꾸미기 전" afterLabel="지금" height={420} />
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              {F_ITEMS.map((x, j) => (
                <View key={x.name} style={[fAt(x.x, x.y, 0, 0), fs.dotAt]}>
                  <FDot
                    label={\`\${x.name} 정보\`}
                    on={open && sel === j}
                    onPress={() => {
                      setSel(j);
                      setOpen(true);
                    }}
                  />
                </View>
              ))}
            </View>
          </View>
        </PinchZoom>
        <Text style={fs.hint}>+ 를 누르면 물건 정보 · 꾹 누르면 꾸미기 전</Text>
      </ScrollView>
      <FSheet open={open} onClose={() => setOpen(false)} label="물건 정보">
        <View style={fs.row}>
          <Animated.View style={{ transform: [{ scale: pop }, { rotate: pop.interpolate({ inputRange: [0.6, 1], outputRange: ["-8deg", "0deg"] }) }] }}>
            <FGrad a="#E7E5E4" b="#A8A29E" style={fs.thumb} />
          </Animated.View>
          <View style={fs.fill}>
            <Text style={fs.muted}>{it.shop}</Text>
            <Text style={fs.name}>{it.name}</Text>
            <Text style={fs.name}>{fWon(it.price)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="저장"
            accessibilityState={{ selected: on }}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSaved((l) => (l.includes(sel) ? l.filter((x) => x !== sel) : [...l, sel]));
            }}
            style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.8 : on ? 1.15 : 1 }] })}
          >
            <Text style={fs.save}>{on ? "🔖" : "📑"}</Text>
          </Pressable>
        </View>
        <View style={fs.go}>
          <FBtn
            label={bag.includes(sel) ? \`담았어요 ✓ · 장바구니 \${bag.length}개\` : "장바구니에 담기"}
            bg={bag.includes(sel) ? "#2F9E44" : "#35C5F0"}
            ink="#fff"
            height={52}
            onPress={() => !bag.includes(sel) && setBag((l) => [...l, sel])}
          />
        </View>
      </FSheet>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  fill: { flex: 1 },
  by: { alignItems: "center", flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  avatar: { borderRadius: 16, height: 32, width: 32 },
  byName: { color: "#191F28", fontSize: 14, fontWeight: "700" },
  photo: { height: 420 },
  window: { borderColor: "rgba(255,255,255,0.8)", borderRadius: 6, borderWidth: 4 },
  rug: { backgroundColor: "#E9D5B7", borderRadius: "50%" },
  sofa: { backgroundColor: "#8B9A7A", borderRadius: 18 },
  sofaBack: { backgroundColor: "#9DAD8B", borderRadius: 16 },
  pole: { backgroundColor: "#3F3F46" },
  shade: { backgroundColor: "#FDE68A", borderTopLeftRadius: 40, borderTopRightRadius: 40 },
  pot: { backgroundColor: "#A16207", borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  plant: { backgroundColor: "#4D7C0F", borderRadius: 999 },
  dotAt: { marginLeft: -15, marginTop: -15, overflow: "visible" },
  hint: { color: "rgba(0,0,0,0.4)", fontSize: 12, marginTop: 8, textAlign: "center" },
  row: { alignItems: "center", flexDirection: "row", gap: 12 },
  thumb: { borderRadius: 14, height: 72, width: 72 },
  muted: { color: "rgba(0,0,0,0.45)", fontSize: 12 },
  name: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  save: { fontSize: 26 },
  go: { marginTop: 16 },
});
`,
  );

/* ───────────── 대화 분야 공통 ───────────── */

const HEAD = `
function FHead({ name, sub, color }: { name: string; sub: string; color: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.05)", backgroundColor: "#fff" }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color }} />
      <View>
        <Text style={{ fontSize: 16, fontWeight: "700", color: "#191F28" }}>{name}</Text>
        <Text style={{ fontSize: 12, color: "rgba(0,0,0,0.45)" }}>{sub}</Text>
      </View>
    </View>
  );
}
`;

/** 오른쪽으로 밀면 답장, 꾹 누르면 반응 고르기 */
const BUBBLE = `
type FMsg = { id: number; me: boolean; text: string; reply?: string; react?: string };
const F_REACTS = ["❤️", "😂", "😮", "😢", "👍", "🙏"];

function FBubble({ m, color, onReply, onReact }: { m: FMsg; color: string; onReply: (() => void) | null; onReact: ((e: string) => void) | null }) {
  const x = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  const [menu, setMenu] = useState(false);
  const now = useRef({ onReply, armed: false });
  now.current.onReply = onReply;
  useEffect(() => {
    if (!m.react) return;
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 600, damping: 12, mass: 1 }).start();
  }, [m.react, pop]);
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !!now.current.onReply && g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const v = Math.max(0, Math.min(90, g.dx * 0.7));
        if (v >= 60 && !now.current.armed) {
          now.current.armed = true;
          Haptics.selectionAsync();
        }
        if (v < 60) now.current.armed = false;
        x.setValue(v);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx * 0.7 >= 60) now.current.onReply?.();
        now.current.armed = false;
        Animated.spring(x, { toValue: 0, useNativeDriver: true, ...SPRING }).start();
      },
    }),
  ).current;
  return (
    <View style={{ alignItems: m.me ? "flex-end" : "flex-start", marginVertical: 6 }}>
      {menu && (
        <View style={{ flexDirection: "row", backgroundColor: "#fff", borderRadius: 99, padding: 6, marginBottom: 6, elevation: 6, shadowOpacity: 0.18, shadowRadius: 12 }}>
          {F_REACTS.map((r) => (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityLabel={\`\${r} 반응\`}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onReact?.(r);
                setMenu(false);
              }}
              style={({ pressed }) => ({ paddingHorizontal: 4, transform: [{ scale: pressed ? 1.4 : 1 }] })}
            >
              <Text style={{ fontSize: 22 }}>{r}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Animated.Text style={{ position: "absolute", left: 4, top: "40%", fontSize: 18, color: "rgba(0,0,0,0.4)", opacity: x.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: "clamp" }) }}>↩</Animated.Text>
      <Animated.View {...pan.panHandlers} style={{ maxWidth: "76%", transform: [{ translateX: x }] }}>
        <Pressable
          accessibilityLabel={\`\${m.me ? "내 말" : "받은 말"}: \${m.text}\`}
          accessibilityHint={onReact ? "꾹 누르면 반응" : undefined}
          delayLongPress={450}
          onLongPress={
            onReact
              ? () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setMenu(true);
                }
              : undefined
          }
          onPress={menu ? () => setMenu(false) : undefined}
        >
          {m.reply && (
            <Text numberOfLines={1} style={{ alignSelf: m.me ? "flex-end" : "flex-start", backgroundColor: "rgba(0,0,0,0.05)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 2, fontSize: 12, color: "rgba(0,0,0,0.5)" }}>
              ↩ {m.reply}
            </Text>
          )}
          <View style={{ backgroundColor: m.me ? color : "#F2F4F6", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 }}>
            <Text style={{ fontSize: 15, lineHeight: 21, color: m.me ? "#fff" : "#191F28" }}>{m.text}</Text>
          </View>
          {m.react && (
            <Animated.View style={{ position: "absolute", bottom: -12, ...(m.me ? { left: 0 } : { right: 0 }), backgroundColor: "#fff", borderRadius: 99, paddingHorizontal: 6, elevation: 2, shadowOpacity: 0.15, shadowRadius: 3, transform: [{ scale: pop }] }}>
              <Text style={{ fontSize: 14 }}>{m.react}</Text>
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}
`;

/** 상대가 쓰는 중: 점 세 개가 차례로 튄다 */
const TYPING = `
function FTyping() {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 800, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  return (
    <View accessibilityLabel="입력 중" style={{ alignSelf: "flex-start", flexDirection: "row", gap: 4, backgroundColor: "#F2F4F6", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, marginVertical: 6 }}>
      {[0, 1, 2].map((j) => (
        <Animated.View
          key={j}
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: "rgba(0,0,0,0.4)",
            transform: [{ translateY: t.interpolate({ inputRange: [0, j * 0.18, j * 0.18 + 0.25, j * 0.18 + 0.5, 1], outputRange: [0, 0, -4, 0, 0] }) }],
          }}
        />
      ))}
    </View>
  );
}
`;

/** 글 쓰는 줄: 쓰면 보내기 버튼에 색이 든다. 답장할 말이 있으면 위에 붙는다 */
const COMPOSER = `
function FComposer({ color, hint, reply, onClearReply, onSend }: { color: string; hint: string; reply: string | null; onClearReply: (() => void) | null; onSend: (t: string) => void }) {
  const [text, setText] = useState("");
  const go = () => {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText("");
  };
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.05)", backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 8 }}>
      {reply && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F2F4F6", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 8 }}>
          <Text style={{ color, fontWeight: "700", fontSize: 13 }}>답장</Text>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: "rgba(0,0,0,0.55)" }}>
            {reply}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="답장 취소" onPress={() => onClearReply?.()} hitSlop={8}>
            <Text style={{ color: "rgba(0,0,0,0.4)" }}>✕</Text>
          </Pressable>
        </View>
      )}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={go} returnKeyType="send" placeholder={hint} placeholderTextColor="rgba(0,0,0,0.4)" accessibilityLabel={hint} style={{ flex: 1, height: 40, borderRadius: 20, backgroundColor: "#F2F4F6", paddingHorizontal: 16, fontSize: 15 }} />
        <Pressable accessibilityRole="button" accessibilityLabel="보내기" onPress={go} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: text.trim() ? color : "#D1D6DB", transform: [{ scale: pressed ? 0.85 : 1 }] })}>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>↑</Text>
        </Pressable>
      </View>
    </View>
  );
}
`;

/** 대화 목록: 보내면 잠시 뒤 상대가 쓰는 중 → 답 */
const CHAT = `
function fUseChat(start: FMsg[], answers: string[]) {
  const [msgs, setMsgs] = useState(start);
  const [typing, setTyping] = useState(false);
  const n = useRef(100);
  const k = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const push = (m: Omit<FMsg, "id">) => setMsgs((l) => [...l, { ...m, id: n.current++ }]);
  const send = (text: string, reply?: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    push({ me: true, text, reply });
    timers.current.push(
      setTimeout(() => setTyping(true), 500),
      setTimeout(() => {
        setTyping(false);
        Haptics.selectionAsync();
        push({ me: false, text: answers[k.current++ % answers.length] });
      }, 1700),
    );
  };
  const react = (id: number, e: string) => setMsgs((l) => l.map((m) => (m.id === id ? { ...m, react: m.react === e ? undefined : e } : m)));
  return { msgs, typing, send, react, push };
}
`;

/* ───────────── 채팅: 밀어서 답장, 꾹 눌러 반응, 당겨서 지난 대화 ───────────── */

const chat = () =>
  frame(
    ["rubber-band-refresh"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View")],
    `${HEAD}${BUBBLE}${TYPING}${COMPOSER}${CHAT}
const F_START: FMsg[] = [
  { id: 1, me: false, text: "이번 주말에 시간 돼?" },
  { id: 2, me: true, text: "토요일 오후는 괜찮아!" },
  { id: 3, me: false, text: "그럼 2시에 공원 앞에서 보자" },
  { id: 4, me: false, text: "돗자리는 내가 챙길게 🧺" },
  { id: 5, me: true, text: "좋아 나는 간식 챙겨 갈게" },
];
const F_COLOR = "#3182F6";

/** 분야 화면 — 첫 탭. 밀어서 답장, 꾹 눌러 반응, 당겨서 지난 대화 */
function Frame({ topInset }: { topInset: number }) {
  const c = fUseChat(F_START, ["오 좋아!", "ㅋㅋㅋ 그러자", "그럼 그때 봐 👋"]);
  const [reply, setReply] = useState<string | null>(null);
  const [older, setOlder] = useState(false);
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <FHead name="민지" sub="방금 전 활동" color="#FDA4AF" />
      <RubberBandScrollView
        style={fs.flex}
        contentContainerStyle={fs.list}
        spring={SPRING}
        onRefresh={async () => {
          await new Promise((r) => setTimeout(r, 700));
          setOlder(true);
        }}
      >
        {older && (
          <>
            <Text style={fs.day}>어제</Text>
            <FBubble m={{ id: 0, me: false, text: "어제 보낸 사진 봤어?" }} color={F_COLOR} onReply={() => setReply("어제 보낸 사진 봤어?")} onReact={null} />
          </>
        )}
        <Text style={fs.day}>오늘</Text>
        {c.msgs.map((m) => (
          <FBubble key={m.id} m={m} color={F_COLOR} onReply={() => setReply(m.text)} onReact={(e) => c.react(m.id, e)} />
        ))}
        {c.typing && <FTyping />}
        <Text style={fs.hint}>말풍선을 오른쪽으로 밀면 답장 · 꾹 누르면 반응</Text>
      </RubberBandScrollView>
      <FComposer
        color={F_COLOR}
        hint="메시지 보내기"
        reply={reply}
        onClearReply={() => setReply(null)}
        onSend={(t) => {
          c.send(t, reply ?? undefined);
          setReply(null);
        }}
      />
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  list: { paddingHorizontal: 16, paddingVertical: 8 },
  day: { color: "rgba(0,0,0,0.35)", fontSize: 12, marginVertical: 6, textAlign: "center" },
  hint: { color: "rgba(0,0,0,0.3)", fontSize: 12, marginTop: 8, textAlign: "center" },
});
`,
  );

/* ───────────── AI 비서: 생각하는 동안 빛 흐르는 줄 → 한 글자씩 답, 꾹 눌러 다시 쓰기 ───────────── */

const ai = () =>
  frame(
    ["skeleton-shimmer", "streaming-text", "context-menu"],
    [react("useEffect", "useRef", "useState"), rn("Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View")],
    `${COMPOSER}
const F_ANSWERS: Record<string, string[]> = {
  "주말 나들이 코스 짜 줘": [
    "토요일 하루 코스예요.\\n1. 오전 10시 강변 자전거 길 (1시간)\\n2. 점심은 시장 국숫집\\n3. 오후엔 작은 미술관과 카페\\n해 질 녘 다리 위 노을로 마무리하면 좋아요.",
    "느긋한 코스로 다시 짰어요.\\n1. 늦은 아침 브런치\\n2. 식물원 온실 산책\\n3. 책방에서 한 시간\\n걷는 거리가 짧아서 편해요.",
  ],
  "이메일 공손하게 고쳐 줘": [
    '이렇게 바꿔 보면 어떨까요?\\n"안녕하세요. 요청하신 자료를 첨부해 드립니다. 확인해 주시면 감사하겠습니다."',
    '조금 더 부드럽게:\\n"바쁘신 중에 죄송합니다. 말씀하신 자료를 보내 드려요. 편하실 때 봐 주세요."',
  ],
  "냉장고 재료로 저녁 메뉴": ["달걀, 대파, 밥이 있다면 대파 달걀볶음밥 어때요? 10분이면 돼요.", "두부와 김치가 있다면 김치 두부 조림도 좋아요. 밥 한 공기 뚝딱이에요."],
};
const F_COLOR = "#7C3AED";

/** 분야 화면 — 첫 탭. 생각하는 동안 빛 흐르는 줄 → 한 글자씩 답, 꾹 눌러 다시 쓰기 */
function Frame({ topInset }: { topInset: number }) {
  const [items, setItems] = useState<{ id: number; q: string; v: number; thinking: boolean }[]>([]);
  const n = useRef(1);
  const box = useRef<ScrollView>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const think = (id: number) => timers.current.push(setTimeout(() => setItems((l) => l.map((x) => (x.id === id ? { ...x, thinking: false } : x))), 1100));
  const ask = (q: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const id = n.current++;
    setItems((l) => [...l, { id, q, v: 0, thinking: true }]);
    think(id);
  };
  const again = (id: number) => {
    Haptics.selectionAsync();
    setItems((l) => l.map((x) => (x.id === id ? { ...x, v: x.v + 1, thinking: true } : x)));
    think(id);
  };
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <ScrollView ref={box} style={fs.flex} contentContainerStyle={fs.list} onContentSizeChange={() => box.current?.scrollToEnd({ animated: true })}>
        {!items.length && (
          <View style={fs.hello}>
            <View style={[fs.orb, gradient("#A78BFA", "#7C3AED")]} />
            <Text style={fs.helloText}>무엇을 도와드릴까요?</Text>
          </View>
        )}
        {items.map((it) => {
          const list = F_ANSWERS[it.q] ?? [\`"\${it.q}"에 대해 정리해 볼게요. 핵심은 세 가지예요: 지금 할 일, 나중에 할 일, 하지 않아도 될 일.\`];
          const a = list[it.v % list.length];
          return (
            <View key={it.id} style={fs.turn}>
              <View style={fs.q}>
                <Text style={fs.qText}>{it.q}</Text>
              </View>
              {it.thinking ? (
                <View style={fs.skeleton}>
                  <Shimmer accessibilityLabel="답을 생각하는 중">
                    <SkeletonText lines={3} />
                  </Shimmer>
                </View>
              ) : (
                <TactileContextMenu
                  actions={[
                    { label: "다시 쓰기", icon: <Text>↻</Text>, onPress: () => again(it.id) },
                    { label: "복사", icon: <Text>⧉</Text>, onPress: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light) },
                  ]}
                >
                  <View style={fs.a}>
                    <StreamingText key={\`\${it.id}-\${it.v}\`} text={a} style={fs.aText} />
                  </View>
                </TactileContextMenu>
              )}
            </View>
          );
        })}
        {items.length > 0 && <Text style={fs.hint}>답을 꾹 누르면 다시 쓰기</Text>}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={fs.chipsBox} contentContainerStyle={fs.chips}>
        {Object.keys(F_ANSWERS).map((q) => (
          <Pressable key={q} accessibilityRole="button" onPress={() => ask(q)} style={({ pressed }) => [fs.chip, pressed && { transform: [{ scale: 0.95 }] }]}>
            <Text style={fs.chipText}>{q}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <FComposer color={F_COLOR} hint="무엇이든 물어보세요" reply={null} onClearReply={null} onSend={ask} />
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  list: { gap: 16, padding: 16 },
  hello: { alignItems: "center", gap: 16, paddingTop: 40 },
  orb: { borderRadius: 28, height: 56, width: 56 },
  helloText: { color: "#191F28", fontSize: 20, fontWeight: "800" },
  turn: { gap: 12 },
  q: { alignSelf: "flex-end", backgroundColor: F_COLOR, borderRadius: 18, maxWidth: "80%", paddingHorizontal: 14, paddingVertical: 8 },
  qText: { color: "#fff", fontSize: 15 },
  skeleton: { paddingRight: 40 },
  a: { backgroundColor: "#F5F3FF", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  aText: { color: "#191F28", fontSize: 15, lineHeight: 23 },
  hint: { color: "rgba(0,0,0,0.3)", fontSize: 12, textAlign: "center" },
  chipsBox: { flexGrow: 0 },
  chips: { gap: 8, paddingBottom: 8, paddingHorizontal: 12 },
  chip: { borderColor: "rgba(0,0,0,0.1)", borderRadius: 99, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: "#191F28", fontSize: 13, fontWeight: "600" },
});
`,
  );

/* ───────────── 중고거래: 물건 카드를 위에 둔 대화, 밀어서 보내기 ───────────── */

const market = () =>
  frame(
    ["slide-to-act"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "TextInput", "View")],
    `${HEAD}${BUBBLE}${TYPING}${COMPOSER}${CHAT}
const F_COLOR = "#FF6F0F";

/** 분야 화면 — 첫 탭. 물건 카드를 위에 둔 대화, 밀어서 보내기 */
function Frame({ topInset }: { topInset: number }) {
  const c = fUseChat(
    [
      { id: 1, me: true, text: "안녕하세요! 자전거 아직 있나요?" },
      { id: 2, me: false, text: "네 있어요 😊 오늘 저녁 가능해요" },
      { id: 3, me: false, text: "역 2번 출구 앞에서 7시 어때요?" },
      { id: 4, me: true, text: "좋아요! 그때 뵐게요" },
    ],
    ["네 확인했어요!", "감사합니다 🙏"],
  );
  const [paid, setPaid] = useState(false);
  const pop = useRef(new Animated.Value(1)).current;
  const box = useRef<ScrollView>(null);
  useEffect(() => {
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, stiffness: 500, damping: 10, mass: 1 }).start();
  }, [paid, pop]);
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <FHead name="자전거 판매자" sub="매너 온도 38.2℃" color="#FDBA74" />
      <View style={fs.item}>
        <View style={[fs.thumb, gradient("#94A3B8", "#334155")]} />
        <View style={fs.flex}>
          <View style={fs.row}>
            <Animated.Text style={[fs.badge, paid ? fs.badgeDone : fs.badgeOn, { transform: [{ scale: pop }] }]}>{paid ? "거래 완료" : "예약 중"}</Animated.Text>
            <Text numberOfLines={1} style={fs.itemName}>
              출퇴근용 접이식 자전거
            </Text>
          </View>
          <Text style={fs.itemPrice}>30,000원</Text>
        </View>
      </View>
      <ScrollView ref={box} style={fs.flex} contentContainerStyle={fs.list} onContentSizeChange={() => box.current?.scrollToEnd({ animated: true })}>
        {c.msgs.map((m) => (
          <FBubble key={m.id} m={m} color={F_COLOR} onReply={null} onReact={(e) => c.react(m.id, e)} />
        ))}
        {c.typing && <FTyping />}
      </ScrollView>
      <View style={fs.pay}>
        {paid ? (
          <View style={fs.paid}>
            <Text style={fs.paidText}>30,000원을 보냈어요</Text>
          </View>
        ) : (
          <SlideToAct
            label="밀어서 30,000원 보내기"
            doneLabel="보냈어요"
            color={F_COLOR}
            spring={SPRING}
            onComplete={() => {
              setPaid(true);
              c.push({ me: true, text: "💸 30,000원 보냈어요" });
            }}
          />
        )}
      </View>
      <FComposer color={F_COLOR} hint="메시지 보내기" reply={null} onClearReply={null} onSend={(t) => c.send(t)} />
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  flex: { flex: 1 },
  row: { alignItems: "center", flexDirection: "row", gap: 6 },
  item: { alignItems: "center", borderBottomColor: "rgba(0,0,0,0.05)", borderBottomWidth: 1, flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  thumb: { borderRadius: 8, height: 48, width: 48 },
  badge: { borderRadius: 4, fontSize: 11, fontWeight: "700", overflow: "hidden", paddingHorizontal: 6, paddingVertical: 2 },
  badgeOn: { backgroundColor: "#E7F5EC", color: "#2F9E44" },
  badgeDone: { backgroundColor: "#191F28", color: "#fff" },
  itemName: { color: "#191F28", flex: 1, fontSize: 14, fontWeight: "600" },
  itemPrice: { color: "#191F28", fontSize: 14, fontWeight: "800" },
  list: { paddingHorizontal: 16, paddingVertical: 8 },
  pay: { paddingBottom: 8, paddingHorizontal: 16 },
  paid: { alignItems: "center", backgroundColor: "#F2F4F6", borderRadius: 28, height: 56, justifyContent: "center" },
  paidText: { color: "rgba(0,0,0,0.5)", fontSize: 15, fontWeight: "700" },
});
`,
  );

/* ───────────── 모임: 관심사 카드 → 가입 → 그 자리에서 대화방 ───────────── */

const club = () =>
  frame(
    ["snap-carousel", "morphing-action-button"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `${CHIP}
const F_CLUBS = [
  { name: "토요일 아침 달리기", tag: "운동", n: 38, c: ["#22C55E", "#14532D"] },
  { name: "한 달 한 권 책 모임", tag: "독서", n: 21, c: ["#F59E0B", "#78350F"] },
  { name: "동네 보드게임", tag: "게임", n: 54, c: ["#6366F1", "#1E1B4B"] },
  { name: "필름 사진 산책", tag: "사진", n: 17, c: ["#EC4899", "#500724"] },
];
const F_TAGS = ["전체", "운동", "독서", "게임", "사진"];
const F_WELCOME = ["새로 오신 분 환영해요! 🎉", "이번 주 토요일 7시에 만나요", "처음엔 가볍게 와서 인사만 해도 돼요"];

/** 가입한 카드가 그대로 펼쳐지는 대화방 */
function FRoom({ j, onClose, topInset }: { j: number; onClose: () => void; topInset: number }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: 1, useNativeDriver: true, ...SPRING }).start();
  }, [s]);
  const c = F_CLUBS[j];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fs.room, { paddingTop: topInset, opacity: s, transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }]}>
      <View style={[fs.roomHead, gradient(c.c[0], c.c[1], 165)]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          onPress={() => {
            Haptics.selectionAsync();
            onClose();
          }}
          hitSlop={10}
        >
          <Text style={fs.back}>‹</Text>
        </Pressable>
        <Text style={fs.roomName}>{c.name}</Text>
        <Text style={fs.roomSub}>방금 가입했어요 · {c.n + 1}명</Text>
      </View>
      <View style={fs.welcome}>
        {F_WELCOME.map((t, k) => (
          <Animated.View key={t} style={[fs.say, { opacity: s.interpolate({ inputRange: [0, 0.3 + k * 0.2, 1], outputRange: [0, 0, 1], extrapolate: "clamp" }) }]}>
            <Text style={fs.sayText}>{t}</Text>
          </Animated.View>
        ))}
      </View>
    </Animated.View>
  );
}

/** 분야 화면 — 첫 탭. 관심사 카드 → 가입 → 그 자리에서 대화방 */
function Frame({ topInset }: { topInset: number }) {
  const [tag, setTag] = useState("전체");
  const [room, setRoom] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const list = F_CLUBS.filter((c) => tag === "전체" || c.tag === tag);
  return (
    <View style={[fs.page, { paddingTop: topInset + 8 }]}>
      <ScrollView contentContainerStyle={fs.body}>
        <Text style={fs.title}>관심 있는 모임</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.tags}>
          {F_TAGS.map((t) => (
            <FChip key={t} label={t} on={t === tag} onPress={() => setTag(t)} />
          ))}
        </ScrollView>
        <SnapCarousel
          key={tag}
          data={list}
          keyOf={(c) => c.name}
          height={380}
          itemFraction={0.78}
          accessibilityLabel="모임"
          color={BRAND}
          spring={SPRING}
          renderItem={(c) => (
            <View style={[fs.card, gradient(c.c[0], c.c[1], 165)]}>
              <Text style={fs.tag}>{c.tag}</Text>
              <Text style={fs.name}>{c.name}</Text>
              <Text style={fs.sub}>멤버 {c.n}명 · 이번 주 모임 있음</Text>
              <View style={fs.join}>
                <MorphingActionButton
                  label="가입하기"
                  doneLabel="가입했어요"
                  color="#FFFFFF"
                  labelColor="#191F28"
                  height={48}
                  spring={SPRING}
                  onPress={async () => {
                    await new Promise((r) => setTimeout(r, 900));
                    // 가입이 끝나면 카드가 그대로 대화방으로 펼쳐진다
                    timer.current = setTimeout(() => setRoom(F_CLUBS.indexOf(c)), 600);
                  }}
                />
              </View>
            </View>
          )}
        />
      </ScrollView>
      {room !== null && <FRoom j={room} onClose={() => setRoom(null)} topInset={topInset} />}
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { gap: 12, paddingBottom: 24 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800", paddingHorizontal: 16 },
  tags: { gap: 6, paddingHorizontal: 16 },
  card: { borderRadius: 24, flex: 1, justifyContent: "flex-end", padding: 20 },
  tag: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 99, color: "#fff", fontSize: 12, fontWeight: "700", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 4 },
  name: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 8 },
  sub: { color: "rgba(255,255,255,0.8)", fontSize: 13 },
  join: { marginTop: 16 },
  room: { backgroundColor: "#fff" },
  roomHead: { gap: 2, paddingBottom: 16, paddingHorizontal: 16, paddingTop: 12 },
  back: { color: "#fff", fontSize: 26 },
  roomName: { color: "#fff", fontSize: 20, fontWeight: "800" },
  roomSub: { color: "rgba(255,255,255,0.8)", fontSize: 13 },
  welcome: { gap: 10, padding: 16 },
  say: { alignSelf: "flex-start", backgroundColor: "#F2F4F6", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  sayText: { color: "#191F28", fontSize: 15 },
});
`,
  );

/* ───────────── 데이팅: 카드를 넘기고, 서로 좋아하면 축하 ───────────── */

const dating = () =>
  frame(
    ["swipe-card-deck", "expandable-tile", "confetti-burst"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}${BTN}
const F_PEOPLE = [
  { name: "서연", age: 28, tags: ["등산", "커피", "고양이"], c: ["#FDA4AF", "#BE123C"], bio: "주말마다 낮은 산을 올라요. 내려와서 마시는 커피가 제일 좋아요.", match: false },
  { name: "지후", age: 30, tags: ["요리", "여행"], c: ["#93C5FD", "#1D4ED8"], bio: "냉장고 털어서 요리하는 걸 좋아해요. 같이 먹을 사람 구해요.", match: true },
  { name: "하은", age: 27, tags: ["사진", "전시"], c: ["#C4B5FD", "#6D28D9"], bio: "필름 카메라 들고 골목 걷는 게 취미예요.", match: false },
  { name: "도윤", age: 31, tags: ["달리기", "음악"], c: ["#86EFAC", "#15803D"], bio: "아침 달리기 하고 하루를 시작해요.", match: false },
];

/** 두 사람 사진이 양쪽에서 날아와 맞닿는다 */
function FMatch({ p, onClose }: { p: (typeof F_PEOPLE)[number]; onClose: () => void }) {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: 1, useNativeDriver: true, stiffness: 260, damping: 14, mass: 1 }).start();
  }, [s]);
  const face = (from: number) => ({ transform: [{ translateX: s.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }, { rotate: s.interpolate({ inputRange: [0, 1], outputRange: [\`\${from / 6}deg\`, \`\${from / 15}deg\`] }) }] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fs.match, { opacity: s.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: "clamp" }) }]}>
      <View style={fs.faces}>
        <Animated.View style={[fs.face, gradient("#FDE68A", "#F59E0B"), face(-120)]} />
        <Animated.View style={[fs.face, gradient(p.c[0], p.c[1]), face(120)]} />
      </View>
      <Text style={fs.matchTitle}>서로 좋아해요!</Text>
      <Text style={fs.matchSub}>{p.name}님도 회원님을 좋아해요</Text>
      <View style={fs.matchBtn}>
        <FBtn label="메시지 보내기" bg="#fff" ink="#E11D48" height={52} onPress={onClose} />
      </View>
      <Pressable accessibilityRole="button" onPress={onClose} style={fs.later}>
        <Text style={fs.laterText}>계속 둘러보기</Text>
      </Pressable>
    </Animated.View>
  );
}

/** 분야 화면 — 첫 탭. 카드를 넘기고, 서로 좋아하면 축하 */
function Frame({ topInset }: { topInset: number }) {
  const deck = useRef<SwipeCardDeckHandle>(null);
  const confetti = useRef<ConfettiBurstHandle>(null);
  const [seen, setSeen] = useState(0);
  const [round, setRound] = useState(0);
  const [match, setMatch] = useState<(typeof F_PEOPLE)[number] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const top = F_PEOPLE[seen];
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.page, { paddingTop: topInset + 8 }]}>
        <ScrollView contentContainerStyle={fs.body}>
          <Text style={fs.title}>오늘의 소개</Text>
          <View style={fs.deck}>
            {top ? (
              <SwipeCardDeck
                key={round}
                ref={deck}
                items={F_PEOPLE}
                keyOf={(p) => p.name}
                inScroll
                spring={SPRING}
                onSwipe={(p, dir) => {
                  setSeen((n) => n + 1);
                  if (dir === "right" && p.match) {
                    timer.current = setTimeout(() => {
                      setMatch(p);
                      confetti.current?.burst(); // 터질 때 heavyImpact 가 함께 울린다
                    }, 250);
                  }
                }}
                renderCard={(p) => (
                  <FGrad a={p.c[0]} b={p.c[1]} deg={170} style={fs.card}>
                    <View pointerEvents="none" style={[gradient("rgba(0,0,0,0)", "rgba(0,0,0,0.7)", 180), fs.dim]} />
                    <Text style={fs.name}>
                      {p.name} <Text style={fs.age}>{p.age}</Text>
                    </Text>
                    <View style={fs.tags}>
                      {p.tags.map((t) => (
                        <Text key={t} style={fs.tag}>
                          {t}
                        </Text>
                      ))}
                    </View>
                  </FGrad>
                )}
              />
            ) : (
              <View style={fs.done}>
                <Text style={fs.muted}>오늘 소개를 다 봤어요</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSeen(0);
                    setRound((r) => r + 1);
                  }}
                >
                  <Text style={fs.again}>다시 보기</Text>
                </Pressable>
              </View>
            )}
          </View>
          {top && (
            <>
              <ExpandableTile key={top.name} title={\`\${top.name} 소개 더 보기\`} spring={SPRING}>
                <Text style={fs.bio}>{top.bio}</Text>
              </ExpandableTile>
              <View style={fs.btns}>
                <Pressable accessibilityRole="button" accessibilityLabel="패스" onPress={() => deck.current?.swipe("left")} style={({ pressed }) => [fs.round, pressed && fs.pressed]}>
                  <Text style={fs.roundText}>✕</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="좋아요" onPress={() => deck.current?.swipe("right")} style={({ pressed }) => [fs.round, fs.like, pressed && fs.pressed]}>
                  <Text style={[fs.roundText, fs.white]}>♥</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
        {match && <FMatch p={match} onClose={() => setMatch(null)} />}
      </View>
    </ConfettiBurst>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { flexGrow: 1, gap: 12, paddingBottom: 12, paddingHorizontal: 16 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  deck: { flexGrow: 1, minHeight: 430 },
  dim: { backgroundColor: "transparent", bottom: 0, height: 150, left: 0, position: "absolute", right: 0 },
  card: { borderRadius: 24, height: 430, justifyContent: "flex-end", padding: 20 },
  name: { color: "#fff", fontSize: 26, fontWeight: "800" },
  age: { color: "rgba(255,255,255,0.8)", fontSize: 22, fontWeight: "600" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 99, color: "#fff", fontSize: 12, fontWeight: "600", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 4 },
  done: { alignItems: "center", flex: 1, gap: 8, justifyContent: "center" },
  muted: { color: "rgba(0,0,0,0.5)" },
  again: { color: "#E11D48", fontWeight: "700" },
  bio: { color: "rgba(0,0,0,0.6)", fontSize: 14, lineHeight: 21 },
  btns: { flexDirection: "row", gap: 24, justifyContent: "center" },
  round: { alignItems: "center", backgroundColor: "#fff", borderRadius: 28, elevation: 4, height: 56, justifyContent: "center", shadowOpacity: 0.12, shadowRadius: 12, width: 56 },
  like: { backgroundColor: "#E11D48" },
  pressed: { transform: [{ scale: 0.85 }] },
  roundText: { color: "#191F28", fontSize: 22 },
  white: { color: "#fff" },
  match: { alignItems: "stretch", backgroundColor: "rgba(225,29,72,0.95)", justifyContent: "center", paddingHorizontal: 32 },
  faces: { flexDirection: "row", justifyContent: "center" },
  face: { borderColor: "#fff", borderRadius: 48, borderWidth: 4, height: 96, marginHorizontal: -6, width: 96 },
  matchTitle: { color: "#fff", fontSize: 30, fontWeight: "800", marginTop: 24, textAlign: "center" },
  matchSub: { color: "rgba(255,255,255,0.85)", fontSize: 15, marginTop: 8, textAlign: "center" },
  matchBtn: { marginTop: 32 },
  later: { alignItems: "center", padding: 12 },
  laterText: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: "600" },
});
`,
  );

/* ───────────── 설문·투표: 한 화면 한 질문 → 결과 막대 ───────────── */

const survey = () =>
  frame(
    ["progress-ring"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_QS = [
  { q: "점심 메뉴는?", a: ["국밥", "샐러드", "김밥", "짜장면"], r: [38, 17, 21, 24] },
  { q: "회식은 언제가 좋아요?", a: ["금요일 저녁", "수요일 점심", "안 해도 돼요"], r: [31, 22, 47] },
  { q: "사무실 온도는?", a: ["더 시원하게", "지금 딱 좋아요", "더 따뜻하게"], r: [29, 44, 27] },
];

/** 결과 막대가 0에서 쭉 늘어난다 */
function FBar({ label, pct, mine, delay }: { label: string; pct: number; mine: boolean; delay: number }) {
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(w, { toValue: pct, delay, useNativeDriver: false, stiffness: 120, damping: 20, mass: 1 }).start();
  }, [pct, delay, w]);
  return (
    <View style={fs.bar}>
      <Animated.View style={[fs.barFill, { backgroundColor: mine ? "#A9CDFF" : "#D1D6DB", width: w.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] }) }]} />
      <View style={fs.barRow}>
        <Text numberOfLines={1} style={[fs.barText, mine && fs.barMine]}>
          {label}
          {mine ? " · 내 선택" : ""}
        </Text>
        <Text style={fs.barPct}>{pct}%</Text>
      </View>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 한 화면 한 질문 → 결과 막대 */
function Frame({ topInset }: { topInset: number }) {
  const [k, setK] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const prog = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(1)).current;
  const done = k >= F_QS.length;
  useEffect(() => {
    Animated.spring(prog, { toValue: Math.min(k, F_QS.length) / F_QS.length, useNativeDriver: false, ...SPRING }).start();
    slide.setValue(0);
    Animated.spring(slide, { toValue: 1, useNativeDriver: true, stiffness: 400, damping: 34, mass: 1 }).start();
  }, [k, prog, slide]);
  const pick = (j: number) => {
    Haptics.selectionAsync();
    setPicks((p) => [...p, j]);
    setTimeout(() => setK((x) => x + 1), 220);
  };
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 12 }]}>
      <View style={fs.track}>
        <Animated.View style={[fs.trackFill, { width: prog.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
      </View>
      <Text style={fs.step}>{done ? "결과" : \`\${k + 1} / \${F_QS.length}\`}</Text>
      <Animated.View style={{ opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
        {!done ? (
          <View style={fs.gap}>
            <Text style={fs.q}>{F_QS[k].q}</Text>
            {F_QS[k].a.map((a, j) => (
              <Pressable key={a} accessibilityRole="button" onPress={() => pick(j)} style={({ pressed }) => [fs.answer, pressed && fs.answerOn]}>
                <Text style={fs.answerText}>{a}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={fs.gap}>
            <View style={fs.head}>
              <ProgressRing progress={0.68} size={72} label="참여율 68%">
                <Text style={fs.ring}>68%</Text>
              </ProgressRing>
              <View>
                <Text style={fs.headTitle}>팀 34명 중 23명 참여</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setK(0);
                    setPicks([]);
                  }}
                >
                  <Text style={fs.again}>다시 하기</Text>
                </Pressable>
              </View>
            </View>
            {F_QS.map((q, qi) => (
              <View key={q.q} style={fs.result}>
                <Text style={fs.rq}>{q.q}</Text>
                {q.a.map((a, j) => (
                  <FBar key={a} label={a} pct={q.r[j]} mine={picks[qi] === j} delay={qi * 150 + j * 50} />
                ))}
              </View>
            ))}
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { gap: 8, paddingBottom: 24, paddingHorizontal: 20 },
  track: { backgroundColor: "#F2F4F6", borderRadius: 3, height: 6, overflow: "hidden" },
  trackFill: { backgroundColor: "#3182F6", borderRadius: 3, height: 6 },
  step: { color: "rgba(0,0,0,0.4)", fontSize: 13, fontWeight: "600", marginBottom: 8 },
  gap: { gap: 10 },
  q: { color: "#191F28", fontSize: 26, fontWeight: "800", marginBottom: 14 },
  answer: { borderColor: "rgba(0,0,0,0.1)", borderRadius: 16, borderWidth: 1, height: 56, justifyContent: "center", paddingHorizontal: 20 },
  answerOn: { borderColor: "#3182F6", transform: [{ scale: 0.97 }] },
  answerText: { color: "#191F28", fontSize: 17, fontWeight: "600" },
  head: { alignItems: "center", flexDirection: "row", gap: 16 },
  ring: { color: "#191F28", fontSize: 16, fontWeight: "800" },
  headTitle: { color: "#191F28", fontSize: 18, fontWeight: "800" },
  again: { color: "#3182F6", fontSize: 14, fontWeight: "600", marginTop: 4 },
  result: { gap: 6, marginTop: 8 },
  rq: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  bar: { backgroundColor: "#F2F4F6", borderRadius: 10, height: 36, justifyContent: "center", overflow: "hidden" },
  barFill: { bottom: 0, left: 0, position: "absolute", top: 0 },
  barRow: { alignItems: "center", flexDirection: "row", paddingHorizontal: 12 },
  barText: { color: "#191F28", flex: 1, fontSize: 14, fontWeight: "600" },
  barMine: { fontWeight: "800" },
  barPct: { color: "rgba(0,0,0,0.5)", fontSize: 14, fontWeight: "600" },
});
`,
  );

/* ───────────── 취업: 공고 카드 넘기기 → 한 번에 지원 → 진행 단계 ───────────── */

const jobs = () =>
  frame(
    ["swipe-card-deck", "morphing-action-button", "live-tracker"],
    [react("useEffect", "useRef", "useState"), rn("ScrollView", "StyleSheet", "Text", "View")],
    `
const F_JOBS = [
  { co: "동네 빵집 연구소", role: "모바일 앱 디자이너", pay: "연 4,200만", where: "판교 · 경력 2년+", c: "#F59E0B" },
  { co: "초록 물류", role: "프런트엔드 개발자", pay: "연 5,000만", where: "성수 · 경력 3년+", c: "#10B981" },
  { co: "하늘 여행사", role: "서비스 기획자", pay: "연 4,600만", where: "을지로 · 신입 가능", c: "#3B82F6" },
];

/** 분야 화면 — 첫 탭. 공고 카드 넘기기 → 한 번에 지원 → 진행 단계 */
function Frame({ topInset }: { topInset: number }) {
  const deck = useRef<SwipeCardDeckHandle>(null);
  const [seen, setSeen] = useState(0);
  const [applied, setApplied] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);
  const apply = async () => {
    const j = seen;
    await new Promise((r) => setTimeout(r, 900));
    setApplied(j);
    setStep(1);
    timers.current.push(
      setTimeout(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setStep(2);
      }, 1700),
      // 지원한 카드는 저장 쪽으로 날아가고 다음 공고가 올라온다
      setTimeout(() => deck.current?.swipe("right"), 1200),
    );
  };
  const left = seen < F_JOBS.length;
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
      <Text style={fs.title}>나에게 맞는 공고</Text>
      <View style={fs.deck}>
        {left ? (
          <SwipeCardDeck
            ref={deck}
            items={F_JOBS}
            keyOf={(j) => j.co}
            likeLabel="저장"
            passLabel="넘기기"
            inScroll
            spring={SPRING}
            onSwipe={() => setSeen((n) => n + 1)}
            renderCard={(j) => (
              <View style={fs.card}>
                <View style={[fs.logo, { backgroundColor: j.c }]}>
                  <Text style={fs.logoText}>{j.co[0]}</Text>
                </View>
                <Text style={fs.co}>{j.co}</Text>
                <Text style={fs.role}>{j.role}</Text>
                <Text style={fs.meta}>
                  {j.where} · {j.pay}
                </Text>
              </View>
            )}
          />
        ) : (
          <View style={[fs.card, fs.center]}>
            <Text style={fs.meta}>새 공고가 오면 알려 드릴게요</Text>
          </View>
        )}
      </View>
      {left && <MorphingActionButton label="이력서로 바로 지원" doneLabel="지원 완료" color="#191F28" resetAfter={1600} spring={SPRING} onPress={apply} />}
      {applied !== null && (
        <View style={fs.track}>
          <Text style={fs.trackTitle}>
            {F_JOBS[applied].co} · {F_JOBS[applied].role}
          </Text>
          <LiveTracker steps={["지원", "서류 확인", "면접", "결과"]} current={step} color="#20C997" spring={SPRING} />
        </View>
      )}
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F7F8FA", flex: 1 },
  body: { gap: 12, paddingBottom: 24, paddingHorizontal: 16 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  deck: { height: 260 },
  card: { backgroundColor: "#fff", borderRadius: 22, elevation: 4, height: 250, padding: 20, shadowOpacity: 0.07, shadowRadius: 24 },
  center: { alignItems: "center", justifyContent: "center" },
  logo: { alignItems: "center", borderRadius: 12, height: 44, justifyContent: "center", width: 44 },
  logoText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  co: { color: "rgba(0,0,0,0.5)", fontSize: 13, marginTop: 12 },
  role: { color: "#191F28", fontSize: 21, fontWeight: "800" },
  meta: { color: "rgba(0,0,0,0.6)", fontSize: 14, marginTop: 8 },
  track: { backgroundColor: "#fff", borderRadius: 20, gap: 12, marginTop: 8, padding: 16 },
  trackTitle: { color: "#191F28", fontSize: 15, fontWeight: "700" },
});
`,
  );

/* ───────────── 학교·학원: 알림장을 눌러 확인 도장 ───────────── */

const school = () =>
  frame(
    ["expandable-tile"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}${BTN}
const F_NOTES = [
  { t: "내일 현장 체험 학습", d: "도시락과 물을 챙겨 주세요. 8시 40분까지 등교해요.", who: "3학년 2반 담임" },
  { t: "수학 학원 보강 안내", d: "목요일 수업이 토요일 오전 10시로 바뀌었어요.", who: "수학 학원" },
  { t: "급식 알레르기 조사", d: "금요일까지 알레르기 정보를 보내 주세요.", who: "보건실" },
];

/** 쾅 찍히는 확인 도장 */
function FStamp() {
  const s = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: 1, useNativeDriver: true, stiffness: 500, damping: 18, mass: 1 }).start();
  }, [s]);
  return (
    <Animated.View
      style={[
        fs.stamp,
        {
          opacity: s,
          transform: [{ scale: s.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }, { rotate: s.interpolate({ inputRange: [0, 1], outputRange: ["-30deg", "-14deg"] }) }],
        },
      ]}
    >
      <Text style={fs.stampText}>확인</Text>
    </Animated.View>
  );
}

/** 분야 화면 — 첫 탭. 알림장을 눌러 확인 도장 */
function Frame({ topInset }: { topInset: number }) {
  const [ok, setOk] = useState<number[]>([]);
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 8 }]}>
      <View style={fs.head}>
        <FGrad a="#FDE68A" b="#F59E0B" style={fs.avatar} />
        <View>
          <Text style={fs.title}>하늘이의 알림장</Text>
          <Text style={fs.muted}>새 알림 {F_NOTES.length - ok.length}개</Text>
        </View>
      </View>
      {F_NOTES.map((n, j) => (
        <View key={n.t} style={fs.note}>
          <Text style={fs.who}>{n.who}</Text>
          <Text style={fs.noteTitle}>{n.t}</Text>
          <Text style={fs.noteText}>{n.d}</Text>
          {!ok.includes(j) ? (
            <View style={fs.ok}>
              <FBtn
                label="확인했어요"
                bg="#FFF4E5"
                ink="#E8590C"
                height={40}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setOk((l) => [...l, j]);
                }}
              />
            </View>
          ) : (
            <FStamp />
          )}
        </View>
      ))}
      <ExpandableTile title="오늘 시간표" backgroundColor="#fff" spring={SPRING}>
        {["국어", "수학", "과학", "체육", "음악"].map((s, j) => (
          <Text key={s} style={fs.noteText}>
            {j + 1}교시 · {s}
          </Text>
        ))}
      </ExpandableTile>
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F7F8FA", flex: 1 },
  body: { gap: 12, paddingBottom: 24, paddingHorizontal: 16 },
  head: { alignItems: "center", flexDirection: "row", gap: 12, marginBottom: 4 },
  avatar: { borderRadius: 22, height: 44, width: 44 },
  title: { color: "#191F28", fontSize: 18, fontWeight: "800" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
  note: { backgroundColor: "#fff", borderRadius: 18, gap: 2, overflow: "hidden", padding: 16 },
  who: { color: "rgba(0,0,0,0.45)", fontSize: 12, fontWeight: "600" },
  noteTitle: { color: "#191F28", fontSize: 17, fontWeight: "700", paddingRight: 72 },
  noteText: { color: "rgba(0,0,0,0.6)", fontSize: 14, lineHeight: 21 },
  ok: { alignSelf: "flex-start", marginTop: 10, width: 120 },
  stamp: { alignItems: "center", borderColor: "#E03131", borderRadius: 32, borderWidth: 3, height: 64, justifyContent: "center", position: "absolute", right: 16, top: 16, width: 64 },
  stampText: { color: "#E03131", fontSize: 15, fontWeight: "800" },
});
`,
  );

/* ───────────── 미디어 분야 ───────────── */

/* ───────────── 영상: 끌어서 작은 창으로, 둘러보는 동안 계속 재생 ───────────── */

const video = () =>
  frame(
    ["skeleton-shimmer"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("AccessibilityInfo", "Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}
const F_VIDEOS = [
  { title: "새벽의 추적자 1화", ch: "드라마 채널", len: "52:10", c: ["#1E3A8A", "#0F172A"] },
  { title: "우리 동네 요리왕 · 김치찌개 편", ch: "예능 채널", len: "18:42", c: ["#EA580C", "#7C2D12"] },
  { title: "바다 건너 일주일 · 첫날", ch: "여행 채널", len: "24:05", c: ["#0891B2", "#164E63"] },
  { title: "5분 만에 끝내는 스트레칭", ch: "운동 채널", len: "5:12", c: ["#16A34A", "#14532D"] },
  { title: "고양이가 상자를 좋아하는 이유", ch: "동물 채널", len: "9:30", c: ["#CA8A04", "#713F12"] },
];
const F_MW = 168;
const F_MH = 94;

/** 분야 화면 — 첫 탭. 끌어서 작은 창으로, 둘러보는 동안 계속 재생 */
function Frame({ topInset }: { topInset: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [loading, setLoading] = useState(true);
  const [cur, setCur] = useState<number | null>(null);
  const [sec, setSec] = useState(0);
  const [mini, setMini] = useState(false);
  const p = useRef(new Animated.Value(0)).current; // 0 = 크게, 1 = 작은 창
  const live = useRef({ mini, h: 0, p0: 0, reduce: false });
  live.current.mini = mini;
  live.current.h = box.h;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (live.current.reduce = r));
    const id = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (cur === null) return;
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [cur]);
  const to = (m: boolean, velocity = 0) => {
    if (m !== live.current.mini) Haptics.selectionAsync();
    setMini(m);
    if (live.current.reduce) p.setValue(m ? 1 : 0);
    else Animated.spring(p, { toValue: m ? 1 : 0, velocity, useNativeDriver: false, ...SPRING }).start();
  };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        p.stopAnimation((v) => (live.current.p0 = v));
      },
      onPanResponderMove: (_, g) => p.setValue(Math.min(1, Math.max(0, live.current.p0 + g.dy / (live.current.h * 0.7)))),
      onPanResponderRelease: (_, g) => {
        const v = g.vy;
        const now = Math.min(1, Math.max(0, live.current.p0 + g.dy / (live.current.h * 0.7)));
        to(Math.abs(v) > 0.5 ? v > 0 : now > 0.4, v * 2);
      },
    }),
  ).current;
  const open = (j: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    p.setValue(0);
    setCur(j);
    setSec(0);
    setMini(false);
  };
  const { w: W, h: H } = box;
  const full = (W * 9) / 16;
  const v = cur === null ? null : F_VIDEOS[cur];
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <ScrollView contentContainerStyle={fs.list}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.cats}>
            {["전체", "드라마", "예능", "여행", "운동"].map((c, j) => (
              <Text key={c} style={[fs.cat, j === 0 && fs.catOn]}>
                {c}
              </Text>
            ))}
          </ScrollView>
          {F_VIDEOS.map((x, j) =>
            loading ? (
              <Shimmer key={x.title} base="#222" highlight="#333">
                <View style={fs.item}>
                  <SkeletonBox height={W ? full : 200} radius={0} />
                  <View style={fs.meta}>
                    <SkeletonBox height={36} circle />
                    <View style={fs.flex}>
                      <SkeletonText lines={2} />
                    </View>
                  </View>
                </View>
              </Shimmer>
            ) : (
              <Pressable key={x.title} accessibilityRole="button" accessibilityLabel={\`\${x.title}, \${x.ch}, \${x.len}\`} onPress={() => open(j)} style={fs.item}>
                <FGrad a={x.c[0]} b={x.c[1]} style={[fs.thumb, { height: W ? full : 200 }]}>
                  <Text style={fs.len}>{x.len}</Text>
                </FGrad>
                <View style={fs.meta}>
                  <View style={[fs.avatar, { backgroundColor: x.c[0] }]} />
                  <View style={fs.flex}>
                    <Text style={fs.title}>{x.title}</Text>
                    <Text style={fs.sub}>
                      {x.ch} · 조회수 {(j + 3) * 7}만회
                    </Text>
                  </View>
                </View>
              </Pressable>
            ),
          )}
        </ScrollView>
        {v && W > 0 && (
          <>
            <Animated.View
              pointerEvents={mini ? "none" : "auto"}
              style={[fs.sheet, { top: p.interpolate({ inputRange: [0, 1], outputRange: [full, full + H] }), height: H - full, opacity: p.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" }) }]}
            >
              <ScrollView contentContainerStyle={fs.sheetBody}>
                <Text style={fs.bigTitle}>{v.title}</Text>
                <Text style={fs.sub}>{v.ch} · 아래로 끌면 작게 볼 수 있어요</Text>
                <Text style={fs.next}>다음 영상</Text>
                {F_VIDEOS.filter((_, j) => j !== cur).map((x) => (
                  <Pressable key={x.title} accessibilityRole="button" onPress={() => open(F_VIDEOS.indexOf(x))} style={fs.nextRow}>
                    <FGrad a={x.c[0]} b={x.c[1]} style={fs.nextThumb} />
                    <Text style={[fs.title, fs.flex]}>{x.title}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Animated.View>
            <Animated.View
              {...pan.panHandlers}
              accessibilityLabel={\`\${v.title} 재생 중, \${mini ? "작은 창" : "크게"}\`}
              accessibilityHint={mini ? "누르면 크게" : "아래로 끌면 작은 창"}
              style={[
                fs.player,
                {
                  left: p.interpolate({ inputRange: [0, 1], outputRange: [0, W - F_MW - 10] }),
                  top: p.interpolate({ inputRange: [0, 1], outputRange: [0, H - F_MH - 10] }),
                  width: p.interpolate({ inputRange: [0, 1], outputRange: [W, F_MW] }),
                  height: p.interpolate({ inputRange: [0, 1], outputRange: [full, F_MH] }),
                  borderRadius: p.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }),
                  backgroundColor: v.c[0],
                },
              ]}
            >
              <Pressable accessibilityRole="button" accessibilityLabel={mini ? "크게 보기" : "재생 화면"} disabled={!mini} onPress={() => to(false)} style={fs.center}>
                <Text style={fs.play}>▶︎</Text>
              </Pressable>
              <View style={fs.bar}>
                <View style={[fs.barFill, { width: \`\${((sec % 60) / 60) * 100}%\` }]} />
              </View>
              {mini && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                  hitSlop={6}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setCur(null);
                  }}
                  style={fs.close}
                >
                  <Text style={fs.closeText}>✕</Text>
                </Pressable>
              )}
            </Animated.View>
          </>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#0F0F0F", flex: 1 },
  flex: { flex: 1 },
  list: { gap: 20, paddingBottom: 24 },
  cats: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  cat: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff", fontSize: 13, fontWeight: "600", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 },
  catOn: { backgroundColor: "#fff", color: "#000" },
  item: { gap: 12 },
  thumb: { alignItems: "flex-end", justifyContent: "flex-end", padding: 8 },
  len: { backgroundColor: "rgba(0,0,0,0.8)", borderRadius: 4, color: "#fff", fontSize: 11, fontWeight: "600", overflow: "hidden", paddingHorizontal: 6, paddingVertical: 2 },
  meta: { flexDirection: "row", gap: 12, paddingHorizontal: 16 },
  avatar: { borderRadius: 18, height: 36, width: 36 },
  title: { color: "#fff", fontSize: 15, fontWeight: "600" },
  sub: { color: "rgba(255,255,255,0.55)", fontSize: 12 },
  sheet: { backgroundColor: "#0F0F0F", left: 0, position: "absolute", right: 0 },
  sheetBody: { padding: 16 },
  bigTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },
  next: { color: "#fff", fontSize: 14, fontWeight: "700", marginBottom: 8, marginTop: 20 },
  nextRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  nextThumb: { borderRadius: 6, height: 79, width: 140 },
  player: { elevation: 10, overflow: "hidden", position: "absolute", shadowOpacity: 0.5, shadowRadius: 24 },
  center: { alignItems: "center", flex: 1, justifyContent: "center" },
  play: { color: "rgba(255,255,255,0.7)", fontSize: 28 },
  bar: { backgroundColor: "rgba(255,255,255,0.25)", bottom: 0, height: 3, left: 0, position: "absolute", right: 0 },
  barFill: { backgroundColor: "#FF0033", height: 3 },
  close: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 14, height: 28, justifyContent: "center", position: "absolute", right: 4, top: 4, width: 28 },
  closeText: { color: "#fff", fontSize: 13 },
});
`,
  );

/* ───────────── 웹툰: 세로로 내려 보다가 끝에서 당기면 다음 화 ───────────── */

const toon = () =>
  frame(
    ["double-tap-like"],
    [react("useRef", "useState"), rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
const F_CUTS = [
  { bg: ["#FDE68A", "#FCA5A5"], say: "오늘따라 이상하게 조용하네…", h: 360 },
  { bg: ["#BFDBFE", "#A5B4FC"], say: "저기 누구 있어요?", h: 300 },
  { bg: ["#1F2937", "#111827"], say: "……", h: 420 },
  { bg: ["#FBCFE8", "#F9A8D4"], say: "깜짝이야! 너였구나!", h: 340 },
  { bg: ["#BBF7D0", "#86EFAC"], say: "다음 이야기에 계속", h: 280 },
];

/** 분야 화면 — 첫 탭. 세로로 내려 보다가 끝에서 당기면 다음 화 */
function Frame({ topInset }: { topInset: number }) {
  const box = useRef<ScrollView>(null);
  const [ep, setEp] = useState(12);
  const [liked, setLiked] = useState<number[]>([]);
  const [pull, setPull] = useState(0);
  const bar = useRef(new Animated.Value(0)).current;
  const last = useRef({ y: 0, shown: true, pull: 0 });
  const next = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setEp((e) => e + 1);
    setPull(0);
    setLiked([]);
    box.current?.scrollTo({ y: 0, animated: true });
  };
  const live = useRef({ next });
  live.current.next = next;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy < -8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        const v = Math.min(1, Math.max(0, -g.dy / 140));
        if (v >= 1 && last.current.pull < 1) Haptics.selectionAsync();
        last.current.pull = v;
        setPull(v);
      },
      onPanResponderRelease: () => {
        if (last.current.pull >= 1) live.current.next();
        else setPull(0);
        last.current.pull = 0;
      },
    }),
  ).current;
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <ScrollView
        ref={box}
        scrollEventThrottle={16}
        contentContainerStyle={fs.body}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (Math.abs(y - last.current.y) > 8) {
            const show = y < last.current.y || y < 40;
            last.current.y = y;
            if (show !== last.current.shown) {
              last.current.shown = show;
              Animated.spring(bar, { toValue: show ? 0 : -56, useNativeDriver: true, ...SPRING }).start();
            }
          }
        }}
      >
        {F_CUTS.map((c, j) => (
          <DoubleTapLike
            key={\`\${ep}-\${j}\`}
            liked={liked.includes(j)}
            onChange={(v) => setLiked((l) => (v ? [...l, j] : l.filter((x) => x !== j)))}
            accessibilityLabel={\`\${j + 1}번째 컷 좋아요\`}
          >
            <View style={[fs.cut, gradient(c.bg[0], c.bg[1], 180), { height: c.h }]}>
              <View style={fs.moon} />
              <Text style={[fs.say, j === 2 && fs.sayDark]}>{c.say}</Text>
            </View>
          </DoubleTapLike>
        ))}
        <View {...pan.panHandlers}>
          <Pressable accessibilityRole="button" accessibilityLabel={\`\${ep + 1}화 보기\`} onPress={next} style={fs.end}>
            <View style={fs.ring}>
              <View style={[fs.ringFill, { height: \`\${pull * 100}%\` }]} />
            </View>
            <Text style={fs.endText}>{pull >= 1 ? "놓으면 다음 화" : \`위로 당겨서 \${ep + 1}화\`}</Text>
          </Pressable>
        </View>
      </ScrollView>
      <Animated.View style={[fs.head, { top: topInset, transform: [{ translateY: bar }] }]}>
        <Text style={fs.headTitle}>골목 끝 고양이 · {ep}화</Text>
        <Text style={fs.headLikes}>♥ {liked.length}</Text>
      </Animated.View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#fff", flex: 1 },
  body: { paddingTop: 48 },
  cut: { alignItems: "center", justifyContent: "flex-end", padding: 24 },
  moon: { backgroundColor: "rgba(255,255,255,0.4)", borderRadius: 48, height: 96, marginTop: -48, position: "absolute", top: "50%", width: 96 },
  say: { backgroundColor: "#fff", borderRadius: 20, color: "#191F28", fontSize: 15, fontWeight: "600", overflow: "hidden", paddingHorizontal: 16, paddingVertical: 10 },
  sayDark: { backgroundColor: "#000", color: "#fff" },
  end: { alignItems: "center", backgroundColor: "#F7F8FA", gap: 8, height: 200, justifyContent: "center" },
  ring: { backgroundColor: "#E5E8EB", borderRadius: 28, height: 56, justifyContent: "flex-end", overflow: "hidden", width: 56 },
  ringFill: { backgroundColor: "#00C473", width: "100%" },
  endText: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  head: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.95)", borderBottomColor: "rgba(0,0,0,0.06)", borderBottomWidth: 1, flexDirection: "row", height: 48, justifyContent: "space-between", left: 0, paddingHorizontal: 16, position: "absolute", right: 0 },
  headTitle: { color: "#191F28", fontSize: 16, fontWeight: "700" },
  headLikes: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
});
`,
  );

/* ───────────── 독서: 표지를 누르면 그 자리에서 커지며 책이 열린다 ───────────── */

const book = () =>
  frame(
    ["page-turn"],
    [react("useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}
const F_BOOKS = [
  { title: "달빛 정원", by: "한여름", c: ["#4338CA", "#1E1B4B"], at: 0.42 },
  { title: "작은 섬의 하루", by: "윤바다", c: ["#0E7490", "#164E63"], at: 0.15 },
  { title: "느리게 걷는 법", by: "숲길", c: ["#B45309", "#78350F"], at: 0.78 },
  { title: "고양이의 서랍", by: "도토리", c: ["#BE185D", "#831843"], at: 0 },
  { title: "겨울 기차", by: "이눈", c: ["#475569", "#1E293B"], at: 0 },
  { title: "여름 레몬", by: "새콤", c: ["#CA8A04", "#713F12"], at: 0 },
];
const F_PAGES = [
  "창문을 열자 밤공기가 방 안으로 천천히 들어왔다. 정원 끝 오래된 벤치 위에 달빛이 고여 있었다.",
  "그녀는 신발을 신지 않은 채 잔디를 밟았다. 이슬이 발등을 적셨지만, 이상하게 차갑지 않았다.",
  "벤치에 앉자 어디선가 낮은 노랫소리가 들렸다. 오래전에 잊었다고 생각한 노래였다.",
  "노래는 정원 한가운데 우물에서 올라오고 있었다. 그녀는 한 걸음, 또 한 걸음 다가갔다.",
];
type FRect = { x: number; y: number; w: number; h: number };

/** 분야 화면 — 첫 탭. 표지를 누르면 그 자리에서 커지며 책이 열린다 */
function Frame({ topInset }: { topInset: number }) {
  const [open, setOpen] = useState<number | null>(null);
  const [whole, setWhole] = useState<FRect>({ x: 0, y: 0, w: 0, h: 0 });
  const rects = useRef<FRect[]>([]);
  const [from, setFrom] = useState<FRect | null>(null);
  const t = useRef(new Animated.Value(0)).current;
  const show = (j: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFrom(rects.current[j] ?? null);
    setOpen(j);
    t.setValue(0);
    Animated.spring(t, { toValue: 1, useNativeDriver: false, ...SPRING }).start();
  };
  const close = () => {
    Haptics.selectionAsync();
    Animated.timing(t, { toValue: 0, duration: 260, useNativeDriver: false }).start(() => setOpen(null));
  };
  const f = from ?? whole;
  const b = open === null ? null : F_BOOKS[open];
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={(e) => setWhole({ x: 0, y: 0, w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <ScrollView contentContainerStyle={fs.body} scrollEnabled={open === null}>
          <Text style={fs.h1}>내 서재</Text>
          <Text style={fs.h2}>이어 읽기</Text>
          <View style={fs.grid}>
            {F_BOOKS.map((x, j) => (
              <Pressable
                key={x.title}
                accessibilityRole="button"
                accessibilityLabel={\`\${x.title} 열기\`}
                onPress={() => show(j)}
                style={fs.cell}
                onLayout={(e) => {
                  const l = e.nativeEvent.layout;
                  // 격자 안 자리 → 화면 자리 (머리 글 높이만큼 내려간다)
                  rects.current[j] = { x: l.x + 16, y: l.y + 92, w: l.width, h: l.width * 1.47 };
                }}
              >
                <FGrad a={x.c[0]} b={x.c[1]} deg={160} style={[fs.cover, { opacity: open === j ? 0 : 1 }]}>
                  <Text style={fs.coverTitle}>{x.title}</Text>
                  <Text style={fs.coverBy}>{x.by}</Text>
                </FGrad>
                <View style={fs.prog}>
                  <View style={[fs.progFill, { width: \`\${x.at * 100}%\` }]} />
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        {b && (
          <Animated.View
            style={[
              fs.open,
              {
                left: t.interpolate({ inputRange: [0, 1], outputRange: [f.x, 0] }),
                top: t.interpolate({ inputRange: [0, 1], outputRange: [f.y, 0] }),
                width: t.interpolate({ inputRange: [0, 1], outputRange: [f.w, whole.w] }),
                height: t.interpolate({ inputRange: [0, 1], outputRange: [f.h, whole.h] }),
                borderRadius: t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
              },
            ]}
          >
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: b.c[0], opacity: t.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: "clamp" }) }]} />
            <Animated.View style={[fs.reader, { width: whole.w, height: whole.h, opacity: t.interpolate({ inputRange: [0.35, 1], outputRange: [0, 1], extrapolate: "clamp" }) }]}>
              <View style={fs.bar}>
                <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={close} hitSlop={10}>
                  <Text style={fs.back}>‹</Text>
                </Pressable>
                <Text style={fs.barTitle}>{b.title}</Text>
                <View style={fs.gap} />
              </View>
              <View style={fs.pages}>
                <PageTurn pages={F_PAGES} height={420} label={b.title} spring={SPRING} />
                <Text style={fs.hint}>오른쪽을 누르거나 밀면 다음 쪽</Text>
              </View>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#FAF7F2", flex: 1 },
  flex: { flex: 1 },
  body: { paddingBottom: 24, paddingHorizontal: 16, paddingTop: 8 },
  h1: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  h2: { color: "rgba(0,0,0,0.55)", fontSize: 14, fontWeight: "700", marginBottom: 8, marginTop: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cell: { width: "30.5%" },
  cover: { aspectRatio: 3 / 4.4, borderBottomLeftRadius: 4, borderBottomRightRadius: 10, borderTopLeftRadius: 4, borderTopRightRadius: 10, elevation: 4, justifyContent: "space-between", padding: 8, paddingTop: 12, shadowOpacity: 0.22, shadowRadius: 14 },
  coverTitle: { color: "#fff", fontSize: 13, fontWeight: "800" },
  coverBy: { color: "rgba(255,255,255,0.7)", fontSize: 10 },
  prog: { backgroundColor: "rgba(0,0,0,0.1)", borderRadius: 2, height: 4, marginTop: 6, overflow: "hidden" },
  progFill: { backgroundColor: "#191F28", height: 4 },
  open: { backgroundColor: "#FFFDF8", overflow: "hidden", position: "absolute" },
  reader: { left: 0, position: "absolute", top: 0 },
  bar: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  back: { color: "#191F28", fontSize: 26 },
  barTitle: { color: "#191F28", fontSize: 14, fontWeight: "700" },
  gap: { width: 20 },
  pages: { gap: 16, paddingHorizontal: 20, paddingTop: 8 },
  hint: { color: "rgba(0,0,0,0.4)", fontSize: 12, textAlign: "center" },
});
`,
  );

/* ───────────── 뉴스: 카드로 넘기고 이모지로 반응 ───────────── */

const news = () =>
  frame(
    ["skeleton-shimmer", "swipe-card-deck"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "Pressable", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}
const F_NEWS = [
  { cat: "경제", head: "동네 시장 상인들, 함께 쓰는 배달 앱 만들었다", sum: "작은 가게 열두 곳이 모여 수수료 없는 배달을 시작했다.", c: "#3B82F6" },
  { cat: "과학", head: "올겨울 유성우, 자정 넘어 가장 잘 보인다", sum: "도심을 벗어나 북동쪽 하늘을 보면 시간당 수십 개를 볼 수 있다.", c: "#8B5CF6" },
  { cat: "생활", head: "버스 도착 알림, 다음 달부터 한 정거장 전에", sum: "정류장 앞에서 기다리는 시간을 줄이려는 시도다.", c: "#10B981" },
  { cat: "스포츠", head: "마지막 1분 역전골, 동네 축구팀 첫 우승", sum: "창단 7년 만의 우승에 경기장이 들썩였다.", c: "#F59E0B" },
  { cat: "문화", head: "폐교가 작은 미술관으로 돌아왔다", sum: "교실마다 마을 사람들이 그린 그림이 걸렸다.", c: "#EC4899" },
];
const F_EMOJI = ["👍", "😮", "😢", "😡"];

/** 누른 이모지가 떠오르며 사라진다 */
function FFloat({ e, x, onDone }: { e: string; x: number; onDone: () => void }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 900, useNativeDriver: true }).start(onDone);
    // onDone 은 처음 것만 쓴다 (매번 새로 만들어져도 다시 시작하지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  return (
    <Animated.Text
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x,
        top: 0,
        fontSize: 26,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -120] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.4] }) }],
      }}
    >
      {e}
    </Animated.Text>
  );
}

/** 분야 화면 — 첫 탭. 카드로 넘기고 이모지로 반응 */
function Frame({ topInset }: { topInset: number }) {
  const [loading, setLoading] = useState(true);
  const [seen, setSeen] = useState(0);
  const [round, setRound] = useState(0);
  const [count, setCount] = useState([12, 4, 2, 1]);
  const [floats, setFloats] = useState<{ id: number; j: number }[]>([]);
  const n = useRef(0);
  useEffect(() => {
    const id = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(id);
  }, []);
  const react = (j: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCount((c) => c.map((v, k) => (k === j ? v + 1 : v)));
    const id = n.current++;
    setFloats((f) => [...f, { id, j }]);
  };
  const left = F_NEWS.length - seen;
  return (
    <View style={[fs.page, { paddingTop: topInset + 8 }]}>
      <View style={fs.head}>
        <Text style={fs.h1}>오늘의 뉴스</Text>
        <Text style={fs.left}>{left}개 남음</Text>
      </View>
      <View style={fs.deck}>
        {loading ? (
          <View style={fs.card}>
            <Shimmer>
              <View style={fs.gap}>
                <SkeletonBox width={64} height={20} />
                <SkeletonText lines={2} lineHeight={26} />
                <SkeletonBox height={160} />
              </View>
            </Shimmer>
          </View>
        ) : left > 0 ? (
          <SwipeCardDeck
            key={round}
            items={F_NEWS}
            keyOf={(x) => x.head}
            likeLabel="저장"
            passLabel="넘기기"
            spring={SPRING}
            onSwipe={() => setSeen((s) => s + 1)}
            renderCard={(x) => (
              <View style={fs.card}>
                <Text style={[fs.cat, { backgroundColor: x.c }]}>{x.cat}</Text>
                <Text style={fs.title}>{x.head}</Text>
                <Text style={fs.sum}>{x.sum}</Text>
                <FGrad a={x.c} b="#F2F4F6" deg={160} style={fs.art} />
              </View>
            )}
          />
        ) : (
          <View style={[fs.card, fs.center]}>
            <Text style={fs.check}>✓</Text>
            <Text style={fs.done}>오늘 뉴스를 다 봤어요</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSeen(0);
                setRound((r) => r + 1);
              }}
            >
              <Text style={fs.again}>처음부터 다시</Text>
            </Pressable>
          </View>
        )}
      </View>
      <View style={fs.reacts}>
        {F_EMOJI.map((e, j) => (
          <Pressable key={e} accessibilityRole="button" accessibilityLabel={\`\${e} 반응, \${count[j]}\`} onPress={() => react(j)} style={({ pressed }) => [fs.react, { transform: [{ scale: pressed ? 1.4 : 1 }] }]}>
            <Text style={fs.emoji}>{e}</Text>
            <Text style={fs.count}>{count[j]}</Text>
          </Pressable>
        ))}
        {floats.map((f) => (
          <FFloat key={f.id} e={F_EMOJI[f.j]} x={16 + f.j * 76} onDone={() => setFloats((l) => l.filter((x) => x.id !== f.id))} />
        ))}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#F2F4F6", flex: 1, paddingHorizontal: 16 },
  head: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between" },
  h1: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  left: { color: "rgba(0,0,0,0.45)", fontSize: 13 },
  deck: { flex: 1, marginTop: 12 },
  card: { backgroundColor: "#fff", borderRadius: 24, elevation: 4, height: 380, padding: 24, shadowOpacity: 0.08, shadowRadius: 30 },
  gap: { gap: 12 },
  center: { alignItems: "center", gap: 8, justifyContent: "center" },
  cat: { alignSelf: "flex-start", borderRadius: 99, color: "#fff", fontSize: 12, fontWeight: "700", overflow: "hidden", paddingHorizontal: 10, paddingVertical: 4 },
  title: { color: "#191F28", fontSize: 22, fontWeight: "800", lineHeight: 30, marginTop: 12 },
  sum: { color: "rgba(0,0,0,0.6)", fontSize: 15, lineHeight: 24, marginTop: 12 },
  art: { borderRadius: 16, height: 112, marginTop: "auto" },
  check: { fontSize: 36 },
  done: { color: "#191F28", fontWeight: "700" },
  again: { color: "#3182F6", fontSize: 14, fontWeight: "600" },
  reacts: { backgroundColor: "#fff", borderRadius: 20, flexDirection: "row", justifyContent: "space-between", marginBottom: 16, paddingHorizontal: 16, paddingVertical: 12 },
  react: { alignItems: "center", flexDirection: "row", gap: 6 },
  emoji: { fontSize: 22 },
  count: { color: "rgba(0,0,0,0.55)", fontSize: 14, fontWeight: "700" },
});
`,
  );

/* ───────────── 사진: 필터를 넘기고, 누르고 있으면 원본 ───────────── */

const photo = () =>
  frame(
    ["pinch-zoom", "hold-compare"],
    [react("useState"), rn("Pressable", "ScrollView", "StyleSheet", "Text", "View")],
    `
// 하늘 위, 하늘 아래, 해, 산 — 필터마다 색이 달라진다
// 하늘 네 색(위→아래), 해, 산
const F_FILTERS = [
  { name: "원본", c: ["#F9A86B", "#F47C6B", "#7A5BA8", "#2E3A6B", "#FFE29A", "#1F2A4A"] },
  { name: "따뜻하게", c: ["#FFB173", "#FF8879", "#8368A2", "#334162", "#FFED98", "#232F43"] },
  { name: "선명하게", c: ["#FFAD39", "#FF6E4D", "#8449DB", "#112783", "#FFFD76", "#001450"] },
  { name: "흑백", c: ["#BABABA", "#969696", "#646464", "#343434", "#ECECEC", "#212121"] },
  { name: "시원하게", c: ["#EEBA49", "#FA8841", "#9E56B1", "#43357B", "#F0F78B", "#2D2757"] },
  { name: "필름", c: ["#F4BF91", "#E89987", "#87719E", "#444967", "#FDF5BE", "#33394B"] },
];
const F_PEAKS = [[0, 0.4], [0.18, 0.1], [0.35, 0.35], [0.55, 0], [0.75, 0.3], [1, 0.08]];

/** 노을 진 산 */
function FScene({ c }: { c: string[] }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View style={[StyleSheet.absoluteFill, fs.clip, gradient(\`\${c[0]} 0%, \${c[1]} 35%\`, \`\${c[2]} 70%, \${c[3]} 100%\`, 180), { backgroundColor: c[1] }]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height * 0.38 })}>
      <View style={[fs.sun, { backgroundColor: c[4], width: size.w * 0.274, marginLeft: size.w * -0.137 }]} />
      <View style={fs.hills}>
        {F_PEAKS.slice(1).map(([x, y], j) => {
          const [px, py] = F_PEAKS[j];
          const w = (x - px) * size.w;
          // 봉우리 사이를 기울인 기둥으로 채운다
          return <View key={j} style={{ position: "absolute", left: px * size.w, width: w + 1, top: ((py + y) / 2) * size.h, height: size.h, backgroundColor: c[5], transform: [{ skewY: \`\${Math.atan2((y - py) * size.h, w || 1)}rad\` }] }} />;
        })}
      </View>
    </View>
  );
}

/** 분야 화면 — 첫 탭. 필터를 넘기고, 누르고 있으면 원본 */
function Frame({ topInset }: { topInset: number }) {
  const [fx, setFx] = useState(2);
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.top}>
        <Text style={fs.cancel}>취소</Text>
        <Text style={fs.topTitle}>편집</Text>
        <Text style={fs.save}>저장</Text>
      </View>
      <View style={fs.stage}>
        <PinchZoom accessibilityLabel="사진" spring={SPRING}>
          <HoldCompare label="사진 보정" before={<FScene c={F_FILTERS[0].c} />} after={<FScene c={F_FILTERS[fx].c} />} beforeLabel="원본" afterLabel={F_FILTERS[fx].name} height={420} />
        </PinchZoom>
        <Text style={fs.hint}>꾹 누르면 원본 · 두 번 누르면 확대</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={fs.stripBox} contentContainerStyle={fs.strip}>
        {F_FILTERS.map((x, j) => (
          <Pressable
            key={x.name}
            accessibilityRole="button"
            accessibilityLabel={x.name}
            accessibilityState={{ selected: j === fx }}
            onPress={() => {
              Haptics.selectionAsync();
              setFx(j);
            }}
            style={fs.chip}
          >
            <View style={[fs.thumb, j === fx && fs.thumbOn]}>
              <FScene c={x.c} />
            </View>
            <Text style={[fs.name, j === fx && fs.nameOn]}>{x.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#000", flex: 1 },
  top: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 8 },
  cancel: { color: "rgba(255,255,255,0.7)", fontSize: 15 },
  topTitle: { color: "#fff", fontSize: 15, fontWeight: "700" },
  save: { color: "#FFD60A", fontSize: 15, fontWeight: "700" },
  stage: { flex: 1, gap: 8, paddingHorizontal: 12 },
  hint: { color: "rgba(255,255,255,0.45)", fontSize: 12, textAlign: "center" },
  clip: { overflow: "hidden" },
  sun: { aspectRatio: 1, borderRadius: 999, left: "50%", position: "absolute", top: "38%" },
  hills: { bottom: 0, height: "38%", left: 0, position: "absolute", right: 0 },
  stripBox: { flexGrow: 0 },
  strip: { gap: 10, paddingBottom: 16, paddingHorizontal: 16, paddingTop: 12 },
  chip: { alignItems: "center", gap: 4 },
  thumb: { borderColor: "transparent", borderRadius: 10, borderWidth: 2, height: 68, overflow: "hidden", width: 68 },
  thumbOn: { borderColor: "#FFD60A", transform: [{ scale: 1.06 }] },
  name: { color: "rgba(255,255,255,0.6)", fontSize: 11 },
  nameOn: { color: "#FFD60A", fontWeight: "700" },
});
`,
  );

/* ───────────── 팬덤: 라이브에 하트 쏟기, 글·라이브·굿즈 오가기 ───────────── */

const fandom = () =>
  frame(
    ["gooey-segmented", "floating-hearts", "double-tap-like"],
    [react("useEffect", "useState", "type ReactNode"), rn("ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}
const F_CHAT = ["오늘 노래 너무 좋다", "처음 왔어요!", "목소리 무슨 일", "앵콜 앵콜", "사랑해요", "여기 새벽 3시예요"];
const F_POSTS = [
  { t: "연습실에서 한 컷 📸", c: "#F472B6" },
  { t: "오늘 무대 고마웠어요", c: "#60A5FA" },
  { t: "새 앨범 녹음 끝!", c: "#FBBF24" },
];
const F_GOODS = [
  { t: "응원봉", c: "#A78BFA" },
  { t: "포토카드 세트", c: "#F9A8D4" },
  { t: "후드티", c: "#93C5FD" },
  { t: "키링", c: "#FDE68A" },
];

/** 분야 화면 — 첫 탭. 라이브에 하트 쏟기, 글·라이브·굿즈 오가기 */
function Frame({ topInset }: { topInset: number }) {
  const [tab, setTab] = useState(1);
  const [hearts, setHearts] = useState(1280);
  const [likes, setLikes] = useState<number[]>([]);
  const [msgs, setMsgs] = useState(() => F_CHAT.slice(0, 3).map((t, id) => ({ id, t })));
  useEffect(() => {
    let k = 3;
    const id = setInterval(() => {
      const m = { id: k, t: F_CHAT[k % F_CHAT.length] };
      k++;
      setMsgs((l) => [...l.slice(-4), m]);
    }, 1600);
    return () => clearInterval(id);
  }, []);
  return (
    <ScrollView style={fs.page} contentContainerStyle={[fs.body, { paddingTop: topInset + 4 }]}>
      <View style={fs.head}>
        <FGrad a="#F472B6" b="#7C3AED" style={fs.avatar} />
        <View>
          <Text style={fs.name}>별빛 소년단</Text>
          <Text style={fs.sub}>멤버십 · 팬 12만 명</Text>
        </View>
      </View>
      <GooeySegmentedControl labels={["글", "라이브", "굿즈"]} selected={tab} onChange={setTab} trackColor="#1F1F1F" color={BRAND} spring={SPRING} />
      {tab === 1 && (
        <FGrad a="#7C3AED" b="#DB2777" deg={160} style={fs.live}>
          <Text style={fs.badge}>LIVE</Text>
          <View pointerEvents="none" style={fs.chat}>
            {msgs.map((m) => (
              <Text key={m.id} style={fs.msg}>
                {m.t}
              </Text>
            ))}
          </View>
          <View style={fs.hearts}>
            <FloatingHearts count={hearts} onTap={() => setHearts((h) => h + 1)} label="하트 보내기" color="#FF4D8D" height={330} />
          </View>
        </FGrad>
      )}
      {tab === 0 &&
        F_POSTS.map((x, j) => (
          <View key={x.t} style={fs.post}>
            <DoubleTapLike liked={likes.includes(j)} onChange={(v) => setLikes((l) => (v ? [...l, j] : l.filter((k) => k !== j)))} accessibilityLabel={\`\${x.t} 좋아요\`}>
              <FGrad a={x.c} b="#111" deg={160} style={fs.postArt} />
            </DoubleTapLike>
            <Text style={fs.postText}>{x.t}</Text>
          </View>
        ))}
      {tab === 2 && (
        <View style={fs.goods}>
          {F_GOODS.map((g, j) => (
            <View key={g.t} style={fs.good}>
              <FGrad a={g.c} b="#222" deg={150} style={fs.goodArt} />
              <Text style={fs.goodName}>{g.t}</Text>
              <Text style={fs.sub}>{((j + 2) * 9000).toLocaleString("ko-KR")}원</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#000", flex: 1 },
  body: { gap: 12, paddingBottom: 16, paddingHorizontal: 16 },
  head: { alignItems: "center", flexDirection: "row", gap: 12 },
  avatar: { borderRadius: 22, height: 44, width: 44 },
  name: { color: "#fff", fontSize: 17, fontWeight: "800" },
  sub: { color: "rgba(255,255,255,0.55)", fontSize: 12 },
  live: { borderRadius: 18, height: 360 },
  badge: { backgroundColor: "#FF0050", borderRadius: 4, color: "#fff", fontSize: 12, fontWeight: "800", left: 12, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2, position: "absolute", top: 12, zIndex: 2 },
  chat: { bottom: 56, gap: 4, left: 12, position: "absolute", zIndex: 2 },
  msg: { alignSelf: "flex-start", backgroundColor: "rgba(0,0,0,0.35)", borderRadius: 99, color: "#fff", fontSize: 12, overflow: "hidden", paddingHorizontal: 10, paddingVertical: 4 },
  hearts: { alignItems: "center", bottom: 0, left: 0, position: "absolute", right: 0 },
  post: { backgroundColor: "#161616", borderRadius: 18, overflow: "hidden" },
  postArt: { height: 220 },
  postText: { color: "#fff", fontSize: 14, padding: 12 },
  goods: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  good: { width: "47%" },
  goodArt: { aspectRatio: 1, borderRadius: 14 },
  goodName: { color: "#fff", fontSize: 14, fontWeight: "600", marginTop: 6 },
});
`,
  );

/* ───────────── 공연: 대기 순서 → 좌석 확대 → 등급 색으로 거르기 ───────────── */

const seats = () =>
  frame(
    ["pinch-zoom"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `${WON}${BTN}
type FGrade = "VIP" | "R" | "S";
const F_GRADE: Record<FGrade, { c: string; price: number }> = { VIP: { c: "#A855F7", price: 154000 }, R: { c: "#F43F5E", price: 132000 }, S: { c: "#0EA5E9", price: 99000 } };
const F_ROWS = "ABCDEFGHIJ".split("");
const fGradeOf = (r: number): FGrade => (r < 3 ? "VIP" : r < 6 ? "R" : "S");
const fTaken = (r: number, c: number) => (r * 7 + c * 13) % 5 < 3;

/** 분야 화면 — 첫 탭. 대기 순서 → 좌석 확대 → 등급 색으로 거르기 */
function Frame({ topInset }: { topInset: number }) {
  const [queue, setQueue] = useState(1240);
  const [grades, setGrades] = useState<FGrade[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const gauge = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(gauge, { toValue: 1 - queue / 1240, duration: 240, useNativeDriver: false }).start();
    if (queue <= 0) return;
    const id = setTimeout(() => {
      const nx = Math.max(0, queue - 97);
      if (nx === 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setQueue(nx);
    }, 250);
    return () => clearTimeout(id);
  }, [queue, gauge]);
  const [paid, setPaid] = useState(false);
  const total = picked.reduce((s, k) => s + F_GRADE[fGradeOf(F_ROWS.indexOf(k[0]))].price, 0);
  if (queue > 0)
    return (
      <View style={[fs.page, fs.center, { paddingTop: topInset }]}>
        <Text style={fs.waitSub}>앞에 기다리는 사람</Text>
        <Text style={fs.waitNum}>{queue.toLocaleString("ko-KR")}명</Text>
        <View style={fs.gauge}>
          <Animated.View style={[fs.gaugeFill, { width: gauge.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }]} />
        </View>
        <Text style={fs.waitHint}>이 화면을 나가면 순서가 뒤로 가요</Text>
      </View>
    );
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.top}>
        <Text style={fs.show}>별빛 콘서트 · 토 19:00</Text>
        <View style={fs.chips}>
          {(Object.keys(F_GRADE) as FGrade[]).map((g) => {
            const on = grades.includes(g);
            return (
              <Pressable
                key={g}
                accessibilityRole="button"
                accessibilityLabel={\`\${g}석만 보기\`}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setGrades((l) => (on ? l.filter((x) => x !== g) : [...l, g]));
                }}
                style={({ pressed }) => [fs.chip, on && fs.chipOn, pressed && { transform: [{ scale: 0.94 }] }]}
              >
                <View style={[fs.chipDot, { backgroundColor: F_GRADE[g].c }]} />
                <Text style={[fs.chipText, on && fs.chipTextOn]}>{g}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={fs.mapBox}>
        <PinchZoom accessibilityLabel="좌석 배치도" maxScale={3} spring={SPRING}>
          <View style={fs.map}>
            <Text style={fs.stage}>무대</Text>
            {F_ROWS.map((r, ri) => (
              <View key={r} style={fs.row}>
                <Text style={fs.rowName}>{r}</Text>
                {Array.from({ length: 14 }, (_, c) => {
                  const k = \`\${r}\${c + 1}\`;
                  const g = fGradeOf(ri);
                  const off = fTaken(ri, c);
                  const dim = grades.length > 0 && !grades.includes(g);
                  const on = picked.includes(k);
                  return (
                    <Pressable
                      key={k}
                      disabled={off}
                      accessibilityRole="button"
                      accessibilityLabel={\`\${k} \${g}석\${off ? " 팔림" : ""}\`}
                      accessibilityState={{ selected: on, disabled: off }}
                      onPress={() => {
                        if (on) Haptics.selectionAsync();
                        else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setPaid(false);
                        setPicked((l) => (on ? l.filter((x) => x !== k) : l.length >= 2 ? [l[1], k] : [...l, k]));
                      }}
                      style={({ pressed }) => [
                        fs.seat,
                        c === 6 && fs.aisle,
                        { backgroundColor: off ? "#333" : on ? "#fff" : F_GRADE[g].c, opacity: dim && !off ? 0.15 : 1, transform: [{ scale: pressed ? 1.6 : on ? 1.2 : 1 }] },
                      ]}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </PinchZoom>
        <Text style={fs.hint}>두 번 누르면 확대 · 최대 2자리</Text>
      </View>
      <View style={fs.foot}>
        <View style={fs.flex}>
          <Text style={fs.picked}>{picked.length ? picked.join(", ") + (paid ? " 예매했어요" : "") : "자리를 골라 주세요"}</Text>
          <Text style={fs.total}>{fWon(total)}</Text>
        </View>
        <View style={[fs.pay, !picked.length && fs.off]}>
          <FBtn
            label={paid ? "예매 완료 ✓" : "결제하기"}
            bg={paid ? "#3A3A3A" : "#F43F5E"}
            ink="#fff"
            height={48}
            onPress={() => {
              if (!picked.length || paid) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setPaid(true); // 실제 앱: 결제 화면으로 넘어간다
            }}
          />
        </View>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#111", flex: 1 },
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  waitSub: { color: "rgba(255,255,255,0.6)", fontSize: 15 },
  waitNum: { color: "#fff", fontSize: 44, fontVariant: ["tabular-nums"], fontWeight: "800", marginTop: 4 },
  gauge: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 4, height: 8, marginTop: 20, overflow: "hidden", width: 260 },
  gaugeFill: { backgroundColor: "#F43F5E", height: 8 },
  waitHint: { color: "rgba(255,255,255,0.45)", fontSize: 13, marginTop: 16 },
  top: { gap: 8, paddingHorizontal: 16, paddingTop: 4 },
  show: { color: "rgba(255,255,255,0.55)", fontSize: 13 },
  chips: { flexDirection: "row", gap: 8 },
  chip: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 99, flexDirection: "row", gap: 6, height: 36, paddingHorizontal: 14 },
  chipOn: { backgroundColor: "#fff" },
  chipDot: { borderRadius: 4, height: 8, width: 8 },
  chipText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  chipTextOn: { color: "#000" },
  mapBox: { flex: 1, gap: 8, paddingHorizontal: 12, paddingTop: 8 },
  map: { backgroundColor: "#1A1A1A", borderRadius: 14, gap: 4, padding: 12 },
  stage: { alignSelf: "center", backgroundColor: "rgba(255,255,255,0.15)", borderBottomLeftRadius: 40, borderBottomRightRadius: 40, color: "rgba(255,255,255,0.6)", fontSize: 11, height: 28, lineHeight: 28, marginBottom: 12, overflow: "hidden", textAlign: "center", width: "75%" },
  row: { alignItems: "center", flexDirection: "row", gap: 3, justifyContent: "center" },
  rowName: { color: "rgba(255,255,255,0.35)", fontSize: 8, width: 12 },
  seat: { borderRadius: 4, height: 17, width: 17 },
  aisle: { marginRight: 8 },
  hint: { color: "rgba(255,255,255,0.4)", fontSize: 12, textAlign: "center" },
  foot: { alignItems: "center", borderTopColor: "rgba(255,255,255,0.1)", borderTopWidth: 1, flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  picked: { color: "rgba(255,255,255,0.55)", fontSize: 13 },
  total: { color: "#fff", fontSize: 18, fontVariant: ["tabular-nums"], fontWeight: "800" },
  pay: { width: 120 },
  off: { opacity: 0.3 },
});
`,
  );

/* ───────────── 지도 분야 공통 ───────────── */

/** 지도 보기: 옮김은 스프링, 확대는 단계. 지도 좌표 900×900 */
const VIEW = `
type FView = ReturnType<typeof fUseView>;
function fUseView(min: number, max: number) {
  const mx = useRef(new Animated.Value(0)).current;
  const my = useRef(new Animated.Value(0)).current;
  const [zoom, setZoom] = useState(1);
  const now = useRef({ x: 0, y: 0, z: 1 });
  useEffect(() => {
    const a = mx.addListener(({ value }) => (now.current.x = value));
    const b = my.addListener(({ value }) => (now.current.y = value));
    return () => {
      mx.removeListener(a);
      my.removeListener(b);
    };
  }, [mx, my]);
  const go = (x: number, y: number) => {
    Animated.spring(mx, { toValue: x, useNativeDriver: false, ...SPRING }).start();
    Animated.spring(my, { toValue: y, useNativeDriver: false, ...SPRING }).start();
  };
  const setZ = (z: number) => {
    now.current.z = z;
    setZoom(z);
  };
  return {
    mx,
    my,
    zoom,
    /** 지도의 (x, y) 를 화면의 (sx, sy) 로 */
    moveTo: (x: number, y: number, sx: number, sy: number, z?: number) => {
      if (z !== undefined) {
        // 확대가 바뀌면 지금 화면 가운데가 그대로 있도록 먼저 맞춘 뒤 옮긴다
        mx.setValue(sx - ((sx - now.current.x) / now.current.z) * z);
        my.setValue(sy - ((sy - now.current.y) / now.current.z) * z);
        setZ(z);
      }
      go(sx - x * now.current.z, sy - y * now.current.z);
    },
    jumpTo: (x: number, y: number, sx: number, sy: number) => {
      mx.setValue(sx - x * now.current.z);
      my.setValue(sy - y * now.current.z);
    },
    zoomBy: (f: number, sx: number, sy: number) => {
      const next = Math.min(max, Math.max(min, Math.round(now.current.z * f * 10) / 10));
      if (next === now.current.z) return Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Haptics.selectionAsync();
      const cx = (sx - now.current.x) / now.current.z;
      const cy = (sy - now.current.y) / now.current.z;
      mx.setValue(sx - cx * next);
      my.setValue(sy - cy * next);
      setZ(next);
    },
    world: (lx: number, ly: number) => ({ x: (lx - now.current.x) / now.current.z, y: (ly - now.current.y) / now.current.z }),
    now,
  };
}
`;

/** 지도 판: 끌어서 옮기고, 누른 자리를 지도 좌표로. 표시(marks)는 지도 좌표에 놓인다 */
const MAP = `
type FMark = { key: string; x: number; y: number; center?: boolean; node: ReactNode };
function FMap({ view, onTap, onPan, onPanEnd, art, marks }: { view: FView; onTap?: (x: number, y: number) => void; onPan?: () => void; onPanEnd?: () => void; art: (z: number) => ReactNode; marks: FMark[] }) {
  const live = useRef({ onTap, onPan, onPanEnd, view, start: { x: 0, y: 0 }, moved: false });
  live.current.onTap = onTap;
  live.current.onPan = onPan;
  live.current.onPanEnd = onPanEnd;
  live.current.view = view;
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        const v = live.current.view;
        v.mx.stopAnimation();
        v.my.stopAnimation();
        live.current.start = { x: v.now.current.x, y: v.now.current.y };
        live.current.moved = false;
      },
      onPanResponderMove: (_, g) => {
        const l = live.current;
        if (!l.moved && Math.hypot(g.dx, g.dy) > 5) {
          l.moved = true;
          l.onPan?.();
        }
        if (!l.moved) return;
        l.view.mx.setValue(l.start.x + g.dx);
        l.view.my.setValue(l.start.y + g.dy);
      },
      onPanResponderRelease: (e) => {
        const l = live.current;
        if (l.moved) return l.onPanEnd?.();
        const p = l.view.world(e.nativeEvent.locationX, e.nativeEvent.locationY);
        l.onTap?.(p.x, p.y);
      },
    }),
  ).current;
  const z = view.zoom;
  return (
    <View {...pan.panHandlers} accessibilityLabel="지도" style={fs.map}>
      <Animated.View pointerEvents="none" style={{ position: "absolute", left: view.mx, top: view.my, width: 900 * z, height: 900 * z }}>
        {art(z)}
      </Animated.View>
      {marks.map((k) => (
        <Animated.View
          key={k.key}
          pointerEvents="none"
          style={[k.center ? fs.markC : fs.markB, { left: Animated.add(view.mx, k.x * z - 100), top: Animated.add(view.my, k.y * z - (k.center ? 50 : 100)) }]}
        >
          {k.node}
        </Animated.View>
      ))}
    </View>
  );
}
`;

/** 동네 지도 그림 */
const MAPART = `
const F_ROADS_H = [140, 300, 430, 600];
const F_ROADS_V = [180, 340, 500, 660, 800];
const F_BLOCKS = [
  [200, 160, 120, 120],
  [360, 160, 120, 120],
  [200, 320, 120, 90],
  [360, 460, 120, 120],
  [520, 460, 120, 120],
  [680, 320, 100, 90],
];
function FMapArt({ z }: { z: number }) {
  const box = (l: number, t: number, w: number, h: number, c: string, r = 0, rot = 0) => ({ position: "absolute" as const, left: l * z, top: t * z, width: w * z, height: h * z, backgroundColor: c, borderRadius: r * z, transform: [{ rotate: \`\${rot}deg\` }] });
  return (
    <>
      <View style={box(560, 180, 220, 170, "#CFE6C9", 40)} />
      <View style={box(140, 560, 160, 140, "#CFE6C9", 30)} />
      <View style={box(-40, 700, 1000, 70, "#BFDDF2", 0, -6)} />
      {F_ROADS_H.map((y) => (
        <View key={\`h\${y}\`} style={box(0, y, 900, y === 430 ? 20 : 12, "#fff")} />
      ))}
      {F_ROADS_V.map((x) => (
        <View key={\`v\${x}\`} style={box(x, 0, x === 500 ? 20 : 12, 900, "#fff")} />
      ))}
      {F_BLOCKS.map(([l, t, w, h]) => (
        <View key={\`\${l}-\${t}\`} style={box(l, t, w, h, "#E2E5DE", 6)} />
      ))}
    </>
  );
}
`;

/** 지도 핀 */
const PIN = `
function FPin({ on, icon, text }: { on: boolean; icon?: string; text?: string }) {
  const s = useRef(new Animated.Value(on ? 1.2 : 1)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: on ? 1.2 : 1, useNativeDriver: true, stiffness: 500, damping: 14, mass: 1 }).start();
  }, [on, s]);
  return (
    <Animated.View style={{ alignItems: "center", transform: [{ scale: s }] }}>
      <Text style={[fs.pin, on && fs.pinOn]}>{[icon, text].filter(Boolean).join(" ")}</Text>
      <View style={[fs.stick, on && fs.stickOn]} />
    </Animated.View>
  );
}
`;

/** 검색 칸 · 확대 버튼 · 분류 알약 */
const MAPUI = `
function FSearch({ text }: { text: string }) {
  return (
    <View style={fs.search}>
      <Text style={fs.searchText}>⌕ {text}</Text>
    </View>
  );
}
function FZoom({ onIn, onOut }: { onIn: () => void; onOut: () => void }) {
  return (
    <View style={fs.zoom}>
      <Pressable accessibilityRole="button" accessibilityLabel="확대" onPress={onIn} style={fs.zoomBtn}>
        <Text style={fs.zoomText}>+</Text>
      </Pressable>
      <View style={fs.zoomLine} />
      <Pressable accessibilityRole="button" accessibilityLabel="축소" onPress={onOut} style={fs.zoomBtn}>
        <Text style={fs.zoomText}>−</Text>
      </Pressable>
    </View>
  );
}
function FPill({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [fs.pill, on && fs.pillOn, pressed && { transform: [{ scale: 0.94 }] }]}
    >
      <Text style={[fs.pillText, on && fs.pillTextOn]}>{label}</Text>
    </Pressable>
  );
}
`;

/** 몇 단계 높이에 착 붙는 시트. stops 는 아래부터 잰 높이 */
const SNAP = `
function FSnap({ h, stops, stop, onStop, label, head, children }: { h: number; stops: number[]; stop: number; onStop: (k: number) => void; label: string; head: ReactNode; children: ReactNode }) {
  const y = useRef(new Animated.Value(h - stops[stop])).current;
  const live = useRef({ h, stops, stop, onStop, y0: 0 });
  live.current = { ...live.current, h, stops, stop, onStop };
  useEffect(() => {
    Animated.spring(y, { toValue: h - stops[stop], useNativeDriver: false, ...SPRING }).start();
    // stops 는 매번 새 배열이라 값으로 본다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h, stop, stops.join(",")]);
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        y.stopAnimation((v) => (live.current.y0 = v));
      },
      onPanResponderMove: (_, g) => {
        const l = live.current;
        const lo = l.h - l.stops[l.stops.length - 1];
        const hi = l.h - l.stops[0];
        let v = l.y0 + g.dy;
        if (v < lo) v = lo - (lo - v) * 0.3;
        if (v > hi) v = hi + (v - hi) * 0.3;
        y.setValue(v);
      },
      onPanResponderRelease: (_, g) => {
        const l = live.current;
        if (Math.abs(g.dy) < 6) return l.onStop(l.stop === 0 ? 1 : l.stop);
        const at = l.h - (l.y0 + g.dy);
        let k = l.stops.map((s, j) => ({ j, d: Math.abs(s - at) })).sort((a, b) => a.d - b.d)[0].j;
        if (g.vy < -0.6) k = Math.min(l.stops.length - 1, l.stops.filter((s) => s <= at + 1).length);
        if (g.vy > 0.6) k = Math.max(0, l.stops.filter((s) => s < at - 1).length - 1);
        if (k !== l.stop) Haptics.selectionAsync();
        l.onStop(k);
        if (k === l.stop) Animated.spring(y, { toValue: l.h - l.stops[k], velocity: g.vy, useNativeDriver: false, ...SPRING }).start();
      },
    }),
  ).current;
  return (
    <Animated.View accessibilityLabel={\`\${label}, \${stop + 1}/\${stops.length}단계\`} style={[fs.sheet, { top: y, height: h }]}>
      <View {...pan.panHandlers} style={fs.sheetHead}>
        <View style={fs.grip} />
        {head}
      </View>
      <ScrollView scrollEnabled={stop === stops.length - 1} contentContainerStyle={fs.sheetBody}>
        {children}
      </ScrollView>
    </Animated.View>
  );
}
`;

/** 지도 화면 공통 스타일 */
const MAPSTYLE = `
  map: { backgroundColor: "#EEF1EC", bottom: 0, left: 0, overflow: "hidden", position: "absolute", right: 0, top: 0 },
  markB: { alignItems: "center", height: 100, justifyContent: "flex-end", position: "absolute", width: 200 },
  markC: { alignItems: "center", height: 100, justifyContent: "center", position: "absolute", width: 200 },
  pin: { backgroundColor: "#fff", borderRadius: 99, color: "#191F28", elevation: 3, fontSize: 12, fontWeight: "700", overflow: "hidden", paddingHorizontal: 8, paddingVertical: 4, shadowOpacity: 0.2, shadowRadius: 6 },
  pinOn: { backgroundColor: "#191F28", color: "#fff" },
  stick: { backgroundColor: "#fff", height: 8, width: 2 },
  stickOn: { backgroundColor: "#191F28" },
`;
const UISTYLE = `
  search: { backgroundColor: "#fff", borderRadius: 14, elevation: 3, height: 48, justifyContent: "center", paddingHorizontal: 16, shadowOpacity: 0.12, shadowRadius: 12 },
  searchText: { color: "rgba(0,0,0,0.4)", fontSize: 15 },
  zoom: { backgroundColor: "#fff", borderRadius: 12, elevation: 3, overflow: "hidden", position: "absolute", right: 12, shadowOpacity: 0.15, shadowRadius: 10, top: 118 },
  zoomBtn: { alignItems: "center", height: 40, justifyContent: "center", width: 40 },
  zoomText: { color: "#191F28", fontSize: 20 },
  zoomLine: { backgroundColor: "rgba(0,0,0,0.1)", height: 1 },
  pill: { backgroundColor: "#fff", borderRadius: 99, elevation: 2, height: 36, justifyContent: "center", paddingHorizontal: 14, shadowOpacity: 0.12, shadowRadius: 8 },
  pillOn: { backgroundColor: "#191F28" },
  pillText: { color: "#191F28", fontSize: 13, fontWeight: "700" },
  pillTextOn: { color: "#fff" },
  overlay: { gap: 8, left: 12, position: "absolute", right: 12, top: 8 },
  pills: { flexDirection: "row", gap: 8 },
`;
const SNAPSTYLE = `
  sheet: { backgroundColor: "#fff", borderTopLeftRadius: 22, borderTopRightRadius: 22, elevation: 12, left: 0, position: "absolute", right: 0, shadowOpacity: 0.12, shadowRadius: 24 },
  sheetHead: { paddingBottom: 8, paddingHorizontal: 20, paddingTop: 10 },
  grip: { alignSelf: "center", backgroundColor: "rgba(0,0,0,0.15)", borderRadius: 3, height: 6, marginBottom: 12, width: 40 },
  sheetBody: { paddingBottom: 24, paddingHorizontal: 20 },
`;

const MAPRN = (more: string[] = []) => rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View", ...more);

/** 크기를 처음 알았을 때 한 번 자리 잡기 */
const BOXED = (x: string, y: string, sy: string) => `  const [box, setBox] = useState({ w: 0, h: 0 });
  const placed = useRef(false);
  const W = box.w;
  const H = box.h;
  useEffect(() => {
    if (!H || placed.current) return;
    placed.current = true;
    view.jumpTo(${x}, ${y}, W / 2, ${sy});
    // 크기를 처음 알았을 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H > 0]);
  const onLayout = (e: { nativeEvent: { layout: { width: number; height: number } } }) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
`;

/* ───────────── 장소 찾기: 세 단계 시트 + 분류 버튼 ───────────── */

const places = () =>
  frame(
    [],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN()],
    `${VIEW}${MAP}${MAPART}${PIN}${MAPUI}${SNAP}${BTN}
type FKind = "음식점" | "카페" | "약국" | "주유소";
const F_PLACES: { name: string; kind: FKind; x: number; y: number; dist: string; star: number; open: string }[] = [
  { name: "골목 국숫집", kind: "음식점", x: 380, y: 330, dist: "120m", star: 4.6, open: "21:00까지" },
  { name: "모퉁이 빵집", kind: "카페", x: 520, y: 400, dist: "240m", star: 4.8, open: "20:00까지" },
  { name: "온누리 약국", kind: "약국", x: 300, y: 470, dist: "310m", star: 4.4, open: "22:00까지" },
  { name: "숲속 카페", kind: "카페", x: 610, y: 260, dist: "450m", star: 4.7, open: "23:00까지" },
  { name: "한그릇 식당", kind: "음식점", x: 470, y: 560, dist: "520m", star: 4.5, open: "15:00 브레이크" },
  { name: "큰길 주유소", kind: "주유소", x: 700, y: 520, dist: "780m", star: 4.2, open: "24시간" },
  { name: "새봄 약국", kind: "약국", x: 230, y: 250, dist: "860m", star: 4.3, open: "19:00까지" },
];
const F_ICON: Record<FKind, string> = { 음식점: "🍜", 카페: "☕", 약국: "💊", 주유소: "⛽" };

/** 분야 화면 — 첫 탭. 세 단계 시트 + 분류 버튼 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.7, 2.2);
${BOXED("450", "420", "H / 2 - 30")}  const [kinds, setKinds] = useState<FKind[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [stop, setStop] = useState(0);
  // 출발 · 도착은 한 곳씩, 저장은 여러 곳
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const shown = F_PLACES.map((_, j) => j).filter((j) => !kinds.length || kinds.includes(F_PLACES[j].kind));
  const stops = [112, Math.round(H * 0.48), H - 8];
  const pick = (j: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const k = stop === 2 ? 1 : Math.max(stop, 1);
    setSel(j);
    setStop(k);
    view.moveTo(F_PLACES[j].x, F_PLACES[j].y, W / 2, (H - stops[k]) / 2 + 40);
  };
  const s = sel === null ? null : F_PLACES[sel];
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap
          view={view}
          art={(z) => <FMapArt z={z} />}
          onTap={(x, y) => {
            const near = shown.map((j) => ({ j, d: Math.hypot(F_PLACES[j].x - x, F_PLACES[j].y - y) })).sort((a, b) => a.d - b.d)[0];
            if (near && near.d < 40 / view.zoom) pick(near.j);
            else if (stop > 0) setStop(0);
          }}
          marks={shown.map((j) => ({ key: F_PLACES[j].name, x: F_PLACES[j].x, y: F_PLACES[j].y, node: <FPin on={sel === j} icon={F_ICON[F_PLACES[j].kind]} text={sel === j || view.zoom >= 1.2 ? F_PLACES[j].name : undefined} /> }))}
        />
        <View pointerEvents="box-none" style={fs.overlay}>
          <FSearch text="장소, 주소 검색" />
          <View style={fs.pills}>
            {(Object.keys(F_ICON) as FKind[]).map((k) => (
              <FPill
                key={k}
                label={\`\${F_ICON[k]} \${k}\`}
                on={kinds.includes(k)}
                onPress={() => {
                  const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
                  setKinds(next);
                  if (s && next.length && !next.includes(s.kind)) setSel(null);
                }}
              />
            ))}
          </View>
        </View>
        <FZoom onIn={() => view.zoomBy(1.25, W / 2, H / 2)} onOut={() => view.zoomBy(0.8, W / 2, H / 2)} />
        {H > 0 && (
          <FSnap
            h={H}
            stops={stops}
            stop={stop}
            onStop={setStop}
            label="장소 시트"
            head={
              s ? (
                <View>
                  <Text style={fs.h1}>
                    {s.name} <Text style={fs.kind}>{s.kind}</Text>
                  </Text>
                  <Text style={fs.muted}>
                    ★ {s.star} · {s.dist} · {s.open}
                  </Text>
                </View>
              ) : (
                <Text style={fs.h2}>내 주변 {shown.length}곳</Text>
              )
            }
          >
            {s && (
              <View style={fs.acts}>
                {(["출발", "도착", "저장"] as const).map((b) => {
                  const on = b === "출발" ? from === s.name : b === "도착" ? to === s.name : saved.includes(s.name);
                  return (
                    <View key={b} style={fs.flex}>
                      <FBtn
                        label={on ? (b === "저장" ? "저장됨 ✓" : \`\${b} ✓\`) : b}
                        bg={on ? "#191F28" : "#F2F4F6"}
                        ink={on ? "#fff" : "#333D4B"}
                        height={44}
                        onPress={() => {
                          if (b === "출발") setFrom(on ? null : s.name);
                          else if (b === "도착") setTo(on ? null : s.name);
                          else setSaved((l) => (on ? l.filter((x) => x !== s.name) : [...l, s.name]));
                        }}
                      />
                    </View>
                  );
                })}
              </View>
            )}
            {shown.map((j) => {
              const p = F_PLACES[j];
              return (
                <Pressable key={p.name} accessibilityRole="button" onPress={() => pick(j)} style={fs.row}>
                  <Text style={fs.icon}>{F_ICON[p.kind]}</Text>
                  <View style={fs.flex}>
                    <Text style={fs.name}>{p.name}</Text>
                    <Text style={fs.muted}>
                      {p.kind} · ★ {p.star} · {p.open}
                    </Text>
                  </View>
                  <Text style={fs.dist}>{p.dist}</Text>
                </Pressable>
              );
            })}
          </FSnap>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#EEF1EC", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}${UISTYLE}${SNAPSTYLE}
  h1: { color: "#191F28", fontSize: 19, fontWeight: "800" },
  h2: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  kind: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "400" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
  acts: { flexDirection: "row", gap: 8, marginBottom: 16 },
  row: { alignItems: "center", borderBottomColor: "rgba(0,0,0,0.05)", borderBottomWidth: 1, flexDirection: "row", gap: 12, paddingVertical: 12 },
  icon: { backgroundColor: "#F2F4F6", borderRadius: 20, fontSize: 18, height: 40, lineHeight: 40, overflow: "hidden", textAlign: "center", width: 40 },
  name: { color: "#191F28", fontSize: 15, fontWeight: "600" },
  dist: { color: "rgba(0,0,0,0.45)", fontSize: 13, fontWeight: "600" },
});
`,
  );

/* ───────────── 집 구하기: 동네 묶음 → 확대하면 가격 핀으로 흩어짐 ───────────── */

const homes = () =>
  frame(
    [],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN(["type StyleProp", "type ViewStyle"])],
    `${VIEW}${MAP}${MAPART}${PIN}${MAPUI}${SNAP}${GRAD}
type FDeal = "전세" | "월세" | "매매";
const F_AREAS = [
  { name: "강변동", x: 330, y: 300 },
  { name: "숲길동", x: 600, y: 330 },
  { name: "역앞동", x: 450, y: 560 },
];
const F_HOMES = (
  [
    [0, 280, 260, "전세", "2억 1천", "투룸", "45㎡"],
    [0, 360, 250, "월세", "500/45", "원룸", "23㎡"],
    [0, 320, 350, "전세", "1억 8천", "원룸", "28㎡"],
    [0, 390, 320, "매매", "5억 2천", "쓰리룸", "84㎡"],
    [0, 260, 330, "월세", "1000/60", "투룸", "39㎡"],
    [1, 560, 290, "전세", "3억", "투룸", "59㎡"],
    [1, 640, 300, "월세", "300/55", "원룸", "26㎡"],
    [1, 610, 380, "매매", "7억 4천", "쓰리룸", "101㎡"],
    [1, 680, 360, "전세", "2억 5천", "투룸", "49㎡"],
    [2, 420, 530, "월세", "500/70", "투룸", "42㎡"],
    [2, 490, 590, "전세", "1억 5천", "원룸", "25㎡"],
    [2, 400, 610, "월세", "200/40", "원룸", "19㎡"],
  ] as const
).map(([area, x, y, deal, price, rooms, size], id) => ({ id, area, x, y, deal: deal as FDeal, price, rooms, size }));
const F_TINT = ["#A5B4FC", "#FCA5A5", "#86EFAC"];

/** 분야 화면 — 첫 탭. 동네 묶음 → 확대하면 가격 핀으로 흩어짐 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.8, 2);
${BOXED("480", "430", "H / 2 - 40")}  const [deals, setDeals] = useState<FDeal[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [stop, setStop] = useState(0);
  // 흩어짐: 0 = 동네 가운데, 1 = 제자리
  const spread = useRef(new Animated.Value(0)).current;
  const [t, setT] = useState(0);
  const split = view.zoom >= 1.4;
  useEffect(() => {
    const id = spread.addListener(({ value }) => setT(value));
    return () => spread.removeListener(id);
  }, [spread]);
  useEffect(() => {
    Animated.spring(spread, { toValue: split ? 1 : 0, useNativeDriver: false, ...SPRING }).start();
  }, [split, spread]);
  const shown = F_HOMES.filter((h) => !deals.length || deals.includes(h.deal));
  const tap = (x: number, y: number) => {
    if (!split) {
      const a = F_AREAS.map((q, j) => ({ j, d: Math.hypot(q.x - x, q.y - y) })).sort((p, q) => p.d - q.d)[0];
      if (a.d < 60) {
        Haptics.selectionAsync();
        view.moveTo(F_AREAS[a.j].x, F_AREAS[a.j].y, W / 2, (H - 150) / 2, 1.6);
      }
      return;
    }
    const h = shown.map((q) => ({ q, d: Math.hypot(q.x - x, q.y - (y + 12)) })).sort((p, q) => p.d - q.d)[0];
    if (h && h.d < 34 / view.zoom) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSel(h.q.id);
      setStop(1);
    } else setSel(null);
  };
  const s = sel === null ? null : F_HOMES[sel];
  const list = s ? [s, ...shown.filter((h) => h.id !== s.id && h.area === s.area)] : shown;
  const marks: FMark[] = split
    ? shown.map((h) => {
        const a = F_AREAS[h.area];
        return { key: \`h\${h.id}\`, x: a.x + (h.x - a.x) * t, y: a.y + (h.y - a.y) * t, node: <FPin on={sel === h.id} text={\`\${h.deal === "매매" ? "" : h.deal + " "}\${h.price}\`} /> };
      })
    : F_AREAS.flatMap((a, j) => {
        const n = shown.filter((h) => h.area === j).length;
        return n
          ? [
              {
                key: a.name,
                x: a.x,
                y: a.y,
                center: true,
                node: (
                  <View style={fs.cluster}>
                    <Text style={fs.clusterName}>{a.name}</Text>
                    <Text style={fs.clusterNum}>{n}</Text>
                  </View>
                ),
              },
            ]
          : [];
      });
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap view={view} art={(z) => <FMapArt z={z} />} onTap={tap} marks={marks} />
        <View pointerEvents="box-none" style={fs.overlay}>
          <FSearch text="동네, 지하철역 검색" />
          <View style={fs.pills}>
            {(["전세", "월세", "매매"] as FDeal[]).map((k) => (
              <FPill key={k} label={k} on={deals.includes(k)} onPress={() => setDeals((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]))} />
            ))}
          </View>
        </View>
        <FZoom
          onIn={() => view.zoomBy(1.4, W / 2, H / 2 - 60)}
          onOut={() => {
            setSel(null);
            view.zoomBy(0.65, W / 2, H / 2 - 60);
          }}
        />
        {!split && (
          <View pointerEvents="none" style={fs.tipBox}>
            <Text style={fs.tip}>동네를 누르면 매물이 펼쳐져요</Text>
          </View>
        )}
        {H > 0 && (
          <FSnap h={H} stops={[112, Math.round(H * 0.5), H - 8]} stop={stop} onStop={setStop} label="매물 시트" head={<Text style={fs.h2}>{s ? \`\${F_AREAS[s.area].name} 매물\` : \`이 지도 안 매물 \${shown.length}개\`}</Text>}>
            {list.map((h) => (
              <Pressable
                key={h.id}
                accessibilityRole="button"
                accessibilityState={{ selected: sel === h.id }}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSel(h.id);
                }}
                style={[fs.home, sel === h.id && fs.homeOn]}
              >
                <FGrad a={F_TINT[h.area]} b="#E5E7EB" style={fs.thumb} />
                <View style={fs.flex}>
                  <Text style={fs.price}>
                    {h.deal} {h.price}
                  </Text>
                  <Text style={fs.muted}>
                    {h.rooms} · {h.size} · {F_AREAS[h.area].name}
                  </Text>
                </View>
              </Pressable>
            ))}
          </FSnap>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#EEF1EC", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}${UISTYLE}${SNAPSTYLE}
  cluster: { alignItems: "center", backgroundColor: "rgba(59,91,219,0.9)", borderColor: "rgba(59,91,219,0.2)", borderRadius: 40, borderWidth: 6, height: 80, justifyContent: "center", width: 80 },
  clusterName: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "600" },
  clusterNum: { color: "#fff", fontSize: 18, fontWeight: "800" },
  tipBox: { alignItems: "center", left: 0, position: "absolute", right: 0, top: 118 },
  tip: { backgroundColor: "rgba(0,0,0,0.7)", borderRadius: 99, color: "#fff", fontSize: 12, fontWeight: "600", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 },
  h2: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  home: { backgroundColor: "#F7F8FA", borderRadius: 14, flexDirection: "row", gap: 12, marginBottom: 10, padding: 8 },
  homeOn: { backgroundColor: "#EEF2FF" },
  thumb: { borderRadius: 10, height: 72, width: 72 },
  price: { color: "#191F28", fontSize: 16, fontWeight: "800", marginTop: 4 },
  muted: { color: "rgba(0,0,0,0.55)", fontSize: 13 },
});
`,
  );

/* ───────────── 여행: 분류 탭 + 사진 카드 줄, 카드와 핀이 서로 따라간다 ───────────── */

const trip = () =>
  frame(
    [],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN(["type StyleProp", "type ViewStyle"])],
    `${VIEW}${MAP}${MAPART}${PIN}${GRAD}
type FTripKind = "숙소" | "맛집" | "가 볼 곳" | "카페";
const F_TRIP: Record<FTripKind, { name: string; x: number; y: number; note: string; c: [string, string] }[]> = {
  숙소: [
    { name: "바다 앞 작은 호텔", x: 330, y: 620, note: "1박 9만 원 · ★4.8", c: ["#60A5FA", "#1E3A8A"] },
    { name: "돌담 한옥 스테이", x: 260, y: 360, note: "1박 14만 원 · ★4.9", c: ["#D6A77A", "#6B4423"] },
    { name: "숲속 오두막", x: 640, y: 250, note: "1박 11만 원 · ★4.7", c: ["#4ADE80", "#14532D"] },
    { name: "항구 게스트하우스", x: 560, y: 520, note: "1박 4만 원 · ★4.5", c: ["#F472B6", "#831843"] },
  ],
  맛집: [
    { name: "갈치 조림 골목", x: 410, y: 470, note: "점심 · ★4.6", c: ["#FB923C", "#7C2D12"] },
    { name: "흑돼지 거리", x: 520, y: 380, note: "저녁 · ★4.7", c: ["#F87171", "#7F1D1D"] },
    { name: "해녀 국수", x: 300, y: 560, note: "아침 · ★4.5", c: ["#FDE047", "#854D0E"] },
  ],
  "가 볼 곳": [
    { name: "해돋이 오름", x: 700, y: 300, note: "걸어서 40분", c: ["#FDBA74", "#9A3412"] },
    { name: "에메랄드 해변", x: 380, y: 680, note: "물놀이 · 노을", c: ["#2DD4BF", "#134E4A"] },
    { name: "동백 숲길", x: 220, y: 260, note: "산책 1시간", c: ["#F43F5E", "#4C0519"] },
  ],
  카페: [
    { name: "창 넓은 카페", x: 450, y: 600, note: "바다 보기 · ★4.8", c: ["#A78BFA", "#3B0764"] },
    { name: "귤밭 카페", x: 600, y: 420, note: "귤 라테 · ★4.6", c: ["#FB923C", "#C2410C"] },
  ],
};
const F_CARD = 260;

/** 저장 하트: 누르면 작아졌다 통통 */
function FHeart({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const s = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        if (on) Haptics.selectionAsync();
        else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        s.setValue(on ? 1 : 0.3);
        Animated.spring(s, { toValue: 1, useNativeDriver: true, stiffness: 500, damping: 12, mass: 1 }).start();
        onPress();
      }}
      style={fs.heart}
    >
      <Animated.Text style={[fs.heartText, { transform: [{ scale: s }] }]}>{on ? "♥" : "♡"}</Animated.Text>
    </Pressable>
  );
}

/** 분야 화면 — 첫 탭. 분류 탭 + 사진 카드 줄, 카드와 핀이 서로 따라간다 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.7, 2.2);
${BOXED("330", "620", "(H - 230) / 2 + 70")}  const [kind, setKind] = useState<FTripKind>("숙소");
  const [at, setAt] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const strip = useRef<ScrollView>(null);
  const list = F_TRIP[kind];
  const focus = (p: { x: number; y: number }) => view.moveTo(p.x, p.y, W / 2, (H - 230) / 2 + 70);
  const go = (i: number) => strip.current?.scrollTo({ x: i * (F_CARD + 10), animated: true });
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap
          view={view}
          art={(z) => <FMapArt z={z} />}
          onTap={(x, y) => {
            const n = list.map((q, j) => ({ j, d: Math.hypot(q.x - x, q.y - (y + 14)) })).sort((a, b) => a.d - b.d)[0];
            if (n && n.d < 40 / view.zoom) go(n.j);
          }}
          marks={list.map((p, j) => ({ key: kind + p.name, x: p.x, y: p.y, node: <FPin on={j === at} text={j === at ? p.name : String(j + 1)} /> }))}
        />
        <View style={fs.top}>
          <Text style={fs.trip}>바닷가 마을 · 3박 4일</Text>
          <View style={fs.tabs}>
            {(Object.keys(F_TRIP) as FTripKind[]).map((k) => (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityState={{ selected: k === kind }}
                onPress={() => {
                  Haptics.selectionAsync();
                  setKind(k);
                  setAt(0);
                  strip.current?.scrollTo({ x: 0, animated: false });
                  focus(F_TRIP[k][0]);
                }}
                style={fs.tab}
              >
                <Text style={[fs.tabText, k === kind && fs.tabOn]}>{k}</Text>
                <View style={[fs.under, k === kind && fs.underOn]} />
              </Pressable>
            ))}
          </View>
        </View>
        <ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={F_CARD + 10}
          decelerationRate="fast"
          scrollEventThrottle={16}
          style={fs.strip}
          contentContainerStyle={{ gap: 10, paddingHorizontal: Math.max(0, (W - F_CARD) / 2) }}
          onScroll={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / (F_CARD + 10));
            if (i !== at && list[i]) {
              Haptics.selectionAsync();
              setAt(i);
              focus(list[i]);
            }
          }}
        >
          {list.map((p, j) => (
            <FGrad key={kind + p.name} a={p.c[0]} b={p.c[1]} deg={160} style={[fs.card, { opacity: j === at ? 1 : 0.75, transform: [{ scale: j === at ? 1 : 0.92 }] }]}>
              <View pointerEvents="none" style={[gradient("rgba(0,0,0,0)", "rgba(0,0,0,0.6)", 180), fs.dim]} />
              <View style={fs.cardText}>
                <Text style={fs.cardName}>{p.name}</Text>
                <Text style={fs.cardNote}>{p.note}</Text>
              </View>
              <FHeart on={saved.includes(p.name)} label={\`\${p.name} 저장\`} onPress={() => setSaved((l) => (l.includes(p.name) ? l.filter((x) => x !== p.name) : [...l, p.name]))} />
            </FGrad>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#EEF1EC", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}
  top: { backgroundColor: "rgba(255,255,255,0.95)", elevation: 3, left: 0, paddingHorizontal: 16, paddingTop: 8, position: "absolute", right: 0, shadowOpacity: 0.06, shadowRadius: 10, top: 0 },
  trip: { color: "rgba(0,0,0,0.5)", fontSize: 13, fontWeight: "600" },
  tabs: { flexDirection: "row", gap: 20, marginTop: 4 },
  tab: { alignItems: "center" },
  tabText: { color: "rgba(0,0,0,0.35)", fontSize: 16, fontWeight: "700", paddingBottom: 8 },
  tabOn: { color: "#191F28" },
  under: { backgroundColor: "transparent", borderRadius: 2, height: 3, width: "100%" },
  underOn: { backgroundColor: "#191F28" },
  strip: { bottom: 12, left: 0, position: "absolute", right: 0 },
  card: { borderRadius: 18, elevation: 6, height: 200, shadowOpacity: 0.2, shadowRadius: 24, width: F_CARD },
  dim: { backgroundColor: "transparent", borderBottomLeftRadius: 18, borderBottomRightRadius: 18, bottom: 0, height: 100, left: 0, position: "absolute", right: 0 },
  cardText: { bottom: 16, left: 16, position: "absolute", right: 16 },
  cardName: { color: "#fff", fontSize: 18, fontWeight: "800" },
  cardNote: { color: "rgba(255,255,255,0.85)", fontSize: 13 },
  heart: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.25)", borderRadius: 18, height: 36, justifyContent: "center", position: "absolute", right: 12, top: 12, width: 36 },
  heartText: { color: "#fff", fontSize: 18 },
});
`,
  );

/* ───────────── 탈것 부르기: 지도를 끌어 타는 곳을 정하고, 부르면 차가 다가온다 ───────────── */

const ride = () =>
  frame(
    ["rolling-counter", "live-tracker"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN()],
    `${VIEW}${MAP}${MAPART}${PIN}${BTN}
const F_SPOTS = [
  { name: "도서관 정문", x: 340, y: 300 },
  { name: "시장 입구", x: 510, y: 330 },
  { name: "공원 북문", x: 640, y: 300 },
  { name: "역 2번 출구", x: 505, y: 440 },
  { name: "학교 후문", x: 350, y: 450 },
  { name: "강변 산책로", x: 420, y: 650 },
  { name: "버스 차고지", x: 680, y: 600 },
];
const F_DEST = { name: "회사", x: 760, y: 140 };
const F_RIDES = [
  { name: "일반", eta: 3, mult: 1, icon: "🚕" },
  { name: "넓은 차", eta: 6, mult: 1.4, icon: "🚐" },
  { name: "조용한 차", eta: 8, mult: 1.8, icon: "🚘" },
];
const F_PANEL = 290;

/** 차를 찾는 동안 숨 쉬는 원 */
function FPulse() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 600, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 600, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[fs.pulse, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }] }]} />;
}

/** 분야 화면 — 첫 탭. 지도를 끌어 타는 곳을 정하고, 부르면 차가 다가온다 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.8, 1.6);
${BOXED("505", "440", "(H - F_PANEL) / 2 + 20")}  const pinY = (H - F_PANEL) / 2 + 20;
  const [lifted, setLifted] = useState(false);
  const [spot, setSpot] = useState(3);
  const [ride, setRide] = useState(0);
  const [phase, setPhase] = useState<"pick" | "finding" | "coming">("pick");
  const [step, setStep] = useState(0);
  const car = useRef(new Animated.Value(0)).current;
  const [ct, setCt] = useState(0);
  const lift = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const id = car.addListener(({ value }) => setCt(value));
    return () => {
      car.removeListener(id);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [car]);
  useEffect(() => {
    Animated.spring(lift, { toValue: lifted ? -16 : 0, useNativeDriver: true, ...SPRING }).start();
  }, [lifted, lift]);
  const s = F_SPOTS[spot];
  const land = () => {
    const p = view.world(W / 2, pinY);
    const n = F_SPOTS.map((q, j) => ({ j, d: Math.hypot(q.x - p.x, q.y - p.y) })).sort((a, b) => a.d - b.d)[0].j;
    setLifted(false);
    Haptics.selectionAsync();
    setSpot(n);
    view.moveTo(F_SPOTS[n].x, F_SPOTS[n].y, W / 2, pinY);
  };
  const dist = Math.hypot(F_DEST.x - s.x, F_DEST.y - s.y);
  const fare = (m: number) => Math.round(((4800 + dist * 14) * m) / 100) * 100;
  const call = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPhase("finding");
    timer.current = setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPhase("coming");
      setStep(1);
      car.setValue(0);
      Animated.timing(car, { toValue: 1, duration: 5000, useNativeDriver: false }).start(({ finished }) => {
        if (!finished) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setStep(2);
      });
    }, 1600);
  };
  const ease = ct < 0.5 ? 2 * ct * ct : 1 - Math.pow(-2 * ct + 2, 2) / 2;
  const marks: FMark[] = [{ key: "dest", x: F_DEST.x, y: F_DEST.y, node: <FPin on icon="🏁" text={F_DEST.name} /> }];
  if (phase === "coming") marks.push({ key: "car", x: s.x - 200 + 182 * ease, y: s.y - 170 + 162 * ease, center: true, node: <Text style={{ fontSize: 26 * view.zoom }}>🚕</Text> });
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap view={view} art={(z) => <FMapArt z={z} />} onPan={() => phase === "pick" && setLifted(true)} onPanEnd={() => phase === "pick" && land()} marks={marks} />
        {H > 0 && phase === "pick" && (
          <View pointerEvents="none" style={[fs.center, { top: pinY - 60 }]}>
            <Animated.View style={{ alignItems: "center", transform: [{ translateY: lift }] }}>
              <Text style={fs.pinBig}>{lifted ? "여기서 탈게요" : s.name}</Text>
              <View style={fs.pinStick} />
            </Animated.View>
            <View style={[fs.shadow, lifted && fs.shadowUp]} />
          </View>
        )}
        <View style={fs.route}>
          <View style={fs.routeRow}>
            <View style={fs.dotFrom} />
            <Text style={[fs.routeText, fs.flex]}>{s.name}</Text>
            {phase === "pick" && <Text style={fs.routeHint}>지도를 끌어 옮기기</Text>}
          </View>
          <View style={fs.routeLine} />
          <View style={fs.routeRow}>
            <View style={fs.dotTo} />
            <Text style={fs.routeText}>{F_DEST.name}</Text>
          </View>
        </View>
        <View style={fs.panel}>
          {phase === "pick" && (
            <View style={fs.gap}>
              {F_RIDES.map((r, j) => (
                <Pressable
                  key={r.name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: j === ride }}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRide(j);
                  }}
                  style={[fs.ride, j === ride && fs.rideOn]}
                >
                  <Text style={fs.rideIcon}>{r.icon}</Text>
                  <View style={fs.flex}>
                    <Text style={fs.rideName}>{r.name}</Text>
                    <Text style={fs.muted}>{r.eta}분 뒤 도착</Text>
                  </View>
                  <RollingCounter value={fare(r.mult)} suffix="원" style={fs.fare} />
                </Pressable>
              ))}
              <FBtn label={\`\${F_RIDES[ride].name} 부르기\`} bg="#F59F00" ink="#fff" height={56} onPress={call} />
            </View>
          )}
          {phase === "finding" && (
            <View style={fs.finding}>
              <FPulse />
              <Text style={fs.findText}>가까운 차를 찾고 있어요</Text>
            </View>
          )}
          {phase === "coming" && (
            <View style={fs.gap}>
              <View style={fs.carRow}>
                <Text style={fs.carIcon}>🚕</Text>
                <View style={fs.flex}>
                  <Text style={fs.carTitle}>{step === 2 ? "차가 도착했어요" : "12가 3456 · 흰색"}</Text>
                  <Text style={fs.muted}>{s.name}에서 기다려 주세요</Text>
                </View>
              </View>
              <LiveTracker steps={["배차 완료", "오는 중", "도착"]} current={step} eta={step === 2 ? undefined : \`\${F_RIDES[ride].eta}분\`} color="#F59F00" spring={SPRING} />
              <FBtn
                label="취소"
                bg="#F2F4F6"
                ink="#4E5968"
                height={44}
                onPress={() => {
                  car.stopAnimation();
                  setPhase("pick");
                  setStep(0);
                }}
              />
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#EEF1EC", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}
  center: { alignItems: "center", left: 0, position: "absolute", right: 0 },
  pinBig: { backgroundColor: "#191F28", borderRadius: 99, color: "#fff", fontSize: 13, fontWeight: "700", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 6 },
  pinStick: { backgroundColor: "#191F28", height: 20, width: 3 },
  shadow: { backgroundColor: "rgba(0,0,0,0.3)", borderRadius: 3, height: 6, width: 12 },
  shadowUp: { opacity: 0.4, transform: [{ scale: 0.5 }] },
  route: { backgroundColor: "#fff", borderRadius: 16, elevation: 3, left: 12, padding: 12, position: "absolute", right: 12, shadowOpacity: 0.12, shadowRadius: 12, top: 8 },
  routeRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  dotFrom: { backgroundColor: "#F59F00", borderRadius: 4, height: 8, width: 8 },
  dotTo: { backgroundColor: "#191F28", borderRadius: 2, height: 8, width: 8 },
  routeLine: { backgroundColor: "rgba(0,0,0,0.15)", height: 12, marginLeft: 3, width: 2 },
  routeText: { color: "#191F28", fontSize: 14, fontWeight: "600" },
  routeHint: { color: "rgba(0,0,0,0.4)", fontSize: 12 },
  panel: { backgroundColor: "#fff", borderTopLeftRadius: 22, borderTopRightRadius: 22, bottom: 0, elevation: 12, height: F_PANEL, left: 0, padding: 16, position: "absolute", right: 0, shadowOpacity: 0.12, shadowRadius: 24 },
  gap: { gap: 6 },
  ride: { alignItems: "center", backgroundColor: "#F7F8FA", borderColor: "transparent", borderRadius: 14, borderWidth: 2, flexDirection: "row", gap: 12, paddingHorizontal: 12, paddingVertical: 6 },
  rideOn: { backgroundColor: "#fff", borderColor: "#191F28" },
  rideIcon: { fontSize: 24 },
  rideName: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 12 },
  fare: { color: "#191F28", fontSize: 16, fontWeight: "800" },
  finding: { alignItems: "center", flex: 1, gap: 16, justifyContent: "center" },
  pulse: { backgroundColor: "#F59F00", borderRadius: 32, height: 64, width: 64 },
  findText: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  carRow: { alignItems: "center", flexDirection: "row", gap: 12, marginBottom: 6 },
  carIcon: { backgroundColor: "#FFF4DB", borderRadius: 24, fontSize: 24, height: 48, lineHeight: 48, overflow: "hidden", textAlign: "center", width: 48 },
  carTitle: { color: "#191F28", fontSize: 17, fontWeight: "800" },
});
`,
  );

/* ───────────── 대중교통: 길 고르기 + 길 선 + 남은 시간 ───────────── */

/** 지도 위 선 하나를 회전한 막대로 */
const LINE = `
function FLine({ a, b, z, color, width, dash }: { a: [number, number]; b: [number, number]; z: number; color: string; width: number; dash?: boolean }) {
  const dx = (b[0] - a[0]) * z;
  const dy = (b[1] - a[1]) * z;
  const len = Math.hypot(dx, dy);
  return (
    <View
      style={{
        position: "absolute",
        left: ((a[0] + b[0]) / 2) * z - len / 2,
        top: ((a[1] + b[1]) / 2) * z - width / 2,
        width: len + width,
        height: width,
        marginLeft: -width / 2,
        borderRadius: width / 2,
        backgroundColor: dash ? "transparent" : color,
        borderWidth: dash ? 2 : 0,
        borderStyle: "dotted",
        borderColor: color,
        transform: [{ rotate: \`\${Math.atan2(dy, dx)}rad\` }],
      }}
    />
  );
}
`;

const transit = () =>
  frame(
    ["rolling-counter"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN()],
    `${VIEW}${MAP}${MAPART}${PIN}${SNAP}${LINE}
type FLeg = { mode: "걷기" | "버스" | "지하철"; line?: string; min: number; pts: [number, number][] };
const F_ROUTES: { name: string; total: number; legs: FLeg[] }[] = [
  {
    name: "최단 시간",
    total: 28,
    legs: [
      { mode: "걷기", min: 4, pts: [[300, 640], [340, 600]] },
      { mode: "지하철", line: "2호선", min: 17, pts: [[340, 600], [340, 430], [500, 430], [660, 300]] },
      { mode: "걷기", min: 7, pts: [[660, 300], [720, 200]] },
    ],
  },
  {
    name: "최소 환승",
    total: 34,
    legs: [
      { mode: "걷기", min: 2, pts: [[300, 640], [300, 600]] },
      { mode: "버스", line: "간선 101", min: 30, pts: [[300, 600], [500, 600], [500, 300], [720, 300]] },
      { mode: "걷기", min: 2, pts: [[720, 300], [720, 200]] },
    ],
  },
  {
    name: "덜 걷기",
    total: 36,
    legs: [
      { mode: "버스", line: "마을 7", min: 9, pts: [[300, 640], [180, 600], [180, 430]] },
      { mode: "지하철", line: "5호선", min: 25, pts: [[180, 430], [500, 430], [500, 200], [720, 200]] },
      { mode: "걷기", min: 2, pts: [[720, 200], [720, 190]] },
    ],
  },
];
const F_LEG_COLOR = { 걷기: "#ADB5BD", 버스: "#3B5BDB", 지하철: "#2F9E44" };

/** 분야 화면 — 첫 탭. 길 고르기 + 길 선 + 남은 시간 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.7, 2.2);
${BOXED("460", "420", "(H - Math.round(H * 0.42)) / 2 + 60")}  const [r, setR] = useState(0);
  const [stop, setStop] = useState(1);
  const [left, setLeft] = useState(192);
  const [segW, setSegW] = useState(0);
  const seg = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 420 : s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    Animated.spring(seg, { toValue: r * segW, useNativeDriver: true, stiffness: 500, damping: 32, mass: 1 }).start();
  }, [r, segW, seg]);
  const route = F_ROUTES[r];
  const first = route.legs.find((l) => l.mode !== "걷기")!;
  const end = route.legs[route.legs.length - 1].pts[route.legs[route.legs.length - 1].pts.length - 1];
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap
          view={view}
          art={(z) => (
            <>
              <FMapArt z={z} />
              {route.legs.flatMap((l, j) => l.pts.slice(1).map((p, k) => <FLine key={\`\${r}-\${j}-\${k}\`} a={l.pts[k]} b={p} z={z} color={F_LEG_COLOR[l.mode]} width={l.mode === "걷기" ? 6 : 10} dash={l.mode === "걷기"} />))}
            </>
          )}
          marks={[
            { key: "from", x: 300, y: 640, center: true, node: <View style={fs.from} /> },
            { key: "to", x: end[0], y: end[1], node: <FPin on icon="🏁" text="회사" /> },
          ]}
        />
        <View style={fs.segBox} onLayout={(e) => setSegW((e.nativeEvent.layout.width - 8) / F_ROUTES.length)}>
          {segW > 0 && <Animated.View style={[fs.segOn, { width: segW, transform: [{ translateX: seg }] }]} />}
          {F_ROUTES.map((x, j) => (
            <Pressable
              key={x.name}
              accessibilityRole="button"
              accessibilityState={{ selected: j === r }}
              onPress={() => {
                Haptics.selectionAsync();
                setR(j);
              }}
              style={fs.seg}
            >
              <Text style={[fs.segText, j === r && fs.segTextOn]}>{x.name}</Text>
            </Pressable>
          ))}
        </View>
        {H > 0 && (
          <FSnap
            h={H}
            stops={[132, Math.round(H * 0.42), H - 8]}
            stop={stop}
            onStop={setStop}
            label="길 안내 시트"
            head={
              <View>
                <View style={fs.headRow}>
                  <RollingCounter value={route.total} suffix="분" style={fs.total} />
                  <Text style={fs.next}>
                    {first.line} {Math.floor(left / 60)}분 {left % 60}초 뒤 도착
                  </Text>
                </View>
                <View style={fs.bar}>
                  {route.legs.map((l, j) => (
                    <View key={\`\${r}-\${j}\`} style={[fs.barPart, { flexGrow: l.min, backgroundColor: F_LEG_COLOR[l.mode] }]}>
                      {l.min >= 5 && <Text style={fs.barText}>{l.min}분</Text>}
                    </View>
                  ))}
                </View>
              </View>
            }
          >
            {route.legs.map((l, j) => (
              <View key={\`\${r}-\${j}\`} style={fs.leg}>
                <View style={fs.legSide}>
                  <View style={[fs.legDot, { backgroundColor: F_LEG_COLOR[l.mode] }]} />
                  {j < route.legs.length - 1 && <View style={[fs.legLine, { backgroundColor: F_LEG_COLOR[l.mode] }]} />}
                </View>
                <View style={fs.legBody}>
                  <Text style={fs.legName}>
                    {l.mode} {l.line ?? ""}
                  </Text>
                  <Text style={fs.muted}>{l.min}분</Text>
                </View>
              </View>
            ))}
          </FSnap>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#EEF1EC", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}${SNAPSTYLE}
  from: { backgroundColor: "#3B5BDB", borderColor: "#fff", borderRadius: 8, borderWidth: 3, height: 16, width: 16 },
  segBox: { backgroundColor: "#fff", borderRadius: 14, elevation: 3, flexDirection: "row", left: 12, padding: 4, position: "absolute", right: 12, shadowOpacity: 0.12, shadowRadius: 12, top: 8 },
  segOn: { backgroundColor: "#3B5BDB", borderRadius: 10, bottom: 4, left: 4, position: "absolute", top: 4 },
  seg: { alignItems: "center", flex: 1, height: 40, justifyContent: "center" },
  segText: { color: "rgba(0,0,0,0.5)", fontSize: 14, fontWeight: "700" },
  segTextOn: { color: "#fff" },
  headRow: { alignItems: "flex-end", flexDirection: "row", justifyContent: "space-between" },
  total: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  next: { color: "#E03131", fontSize: 13, fontWeight: "600" },
  bar: { borderRadius: 99, flexDirection: "row", gap: 2, height: 24, marginTop: 8, overflow: "hidden" },
  barPart: { alignItems: "center", justifyContent: "center" },
  barText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  leg: { flexDirection: "row", gap: 12 },
  legSide: { alignItems: "center" },
  legDot: { borderRadius: 6, height: 12, marginTop: 4, width: 12 },
  legLine: { flex: 1, width: 2 },
  legBody: { paddingBottom: 16 },
  legName: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  muted: { color: "rgba(0,0,0,0.5)", fontSize: 13 },
});
`,
  );

/* ───────────── 산길: 높이 그래프를 훑으면 지도 위 표시가 길을 따라 움직인다 ───────────── */

const trail = () =>
  frame(
    ["slide-to-act"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), MAPRN()],
    `${VIEW}${MAP}${PIN}${LINE}${BTN}
const F_TRAIL: [number, number][] = [
  [220, 700], [260, 620], [330, 590], [380, 520], [360, 450], [420, 390], [500, 360], [540, 290], [620, 260], [660, 200], [720, 170],
];
const F_ELEV = [120, 160, 190, 260, 300, 340, 330, 410, 470, 520, 548];
const fAlong = (t: number): [number, number] => {
  const f = t * (F_TRAIL.length - 1);
  const i = Math.min(F_TRAIL.length - 2, Math.floor(f));
  const k = f - i;
  return [F_TRAIL[i][0] + (F_TRAIL[i + 1][0] - F_TRAIL[i][0]) * k, F_TRAIL[i][1] + (F_TRAIL[i + 1][1] - F_TRAIL[i][1]) * k];
};
const fElevAt = (t: number) => {
  const f = t * (F_ELEV.length - 1);
  const i = Math.min(F_ELEV.length - 2, Math.floor(f));
  return Math.round(F_ELEV[i] + (F_ELEV[i + 1] - F_ELEV[i]) * (f - i));
};

/** 등고선 숲 */
function FHills({ z }: { z: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: "#E3EED8" }]}>
      {[
        [0.84, "#D2E5C3"],
        [0.52, "#BFD9AE"],
        [0.24, "#A9C99A"],
      ].map(([r, c]) => (
        <View key={c as string} style={{ position: "absolute", left: (675 - 900 * (r as number)) * z, top: (180 - 900 * (r as number)) * z, width: 1800 * (r as number) * z, height: 1800 * (r as number) * z, borderRadius: 9999, backgroundColor: c as string }} />
      ))}
      {F_TRAIL.slice(1).map((p, k) => (
        <FLine key={\`w\${k}\`} a={F_TRAIL[k]} b={p} z={z} color="#fff" width={12} />
      ))}
      {F_TRAIL.slice(1).map((p, k) => (
        <FLine key={\`g\${k}\`} a={F_TRAIL[k]} b={p} z={z} color="#2B8A3E" width={6} />
      ))}
    </View>
  );
}

/** 분야 화면 — 첫 탭. 높이 그래프를 훑으면 지도 위 표시가 길을 따라 움직인다 */
function Frame({ topInset }: { topInset: number }) {
  const view = fUseView(0.7, 2.2);
${BOXED("470", "440", "(H - 250) / 2 + 10")}  const [me, setMe] = useState(0.18);
  const [scrub, setScrub] = useState<number | null>(null);
  const [rec, setRec] = useState(false);
  const [sec, setSec] = useState(0);
  const [cw, setCw] = useState(0);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!rec) return;
    const id = setInterval(() => {
      setSec((s) => s + 1);
      setMe((m) => Math.min(1, m + 0.01));
    }, 1000);
    return () => clearInterval(id);
  }, [rec]);
  const t = scrub ?? me;
  const [px, py] = fAlong(t);
  const CH = 84;
  const onChart = (x: number) => {
    if (!cw) return;
    const v = Math.min(1, Math.max(0, x / cw));
    if (last.current === null || Math.round(v * 10) !== Math.round(last.current * 10)) Haptics.selectionAsync();
    last.current = v;
    setScrub(v);
  };
  const end = () => {
    last.current = null;
    setScrub(null);
  };
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={onLayout}>
        <FMap
          view={view}
          art={(z) => <FHills z={z} />}
          marks={[
            { key: "top", x: 720, y: 170, node: <FPin on icon="⛰️" text="정상 548m" /> },
            { key: "me", x: px, y: py, center: true, node: <View style={[fs.me, scrub !== null && fs.meScrub]} /> },
          ]}
        />
        <View style={fs.panel}>
          <View style={fs.row}>
            <Text style={fs.title}>{scrub !== null ? "이 지점은" : rec ? \`기록 중 \${Math.floor(sec / 60)}:\${String(sec % 60).padStart(2, "0")}\` : "숲길 정상 코스"}</Text>
            <Text style={fs.muted}>
              {(t * 6.2).toFixed(1)}km · 높이 {fElevAt(t)}m
            </Text>
          </View>
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="높이 그래프, 훑으면 지도에 위치가 보여요"
            accessibilityValue={{ text: \`\${fElevAt(t)}m\` }}
            onLayout={(e) => setCw(e.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onResponderGrant={(e) => onChart(e.nativeEvent.locationX)}
            onResponderMove={(e) => onChart(e.nativeEvent.locationX)}
            onResponderRelease={end}
            onResponderTerminate={end}
            style={fs.chart}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={fs.hillBox}>
                {F_ELEV.slice(1).map((e, j) => {
                  const w = cw / (F_ELEV.length - 1);
                  const y0 = CH - ((F_ELEV[j] - 100) / 480) * CH;
                  const y1 = CH - ((e - 100) / 480) * CH;
                  return <View key={j} style={{ position: "absolute", left: j * w, width: w, top: (y0 + y1) / 2, height: CH, borderTopWidth: 2.5, borderColor: "#2B8A3E", backgroundColor: "#E2EEE4", transform: [{ skewY: \`\${Math.atan2(y1 - y0, w || 1)}rad\` }] }} />;
                })}
              </View>
              <View style={[fs.cursor, { left: t * cw, backgroundColor: scrub === null ? "#1C7ED6" : "#F08C00" }]} />
            </View>
          </View>
          <View style={fs.act}>
            {rec ? (
              <FBtn
                label="기록 멈추기"
                bg="#F2F4F6"
                ink="#191F28"
                height={56}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setRec(false);
                }}
              />
            ) : (
              <SlideToAct label="밀어서 기록 시작" doneLabel="출발!" color={BRAND} spring={SPRING} onComplete={() => setRec(true)} />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#E3EED8", flex: 1 },
  flex: { flex: 1 },
${MAPSTYLE}
  me: { backgroundColor: "#1C7ED6", borderColor: "#fff", borderRadius: 10, borderWidth: 3, elevation: 4, height: 20, shadowOpacity: 0.25, shadowRadius: 8, width: 20 },
  meScrub: { backgroundColor: "#F08C00" },
  panel: { backgroundColor: "#fff", borderTopLeftRadius: 22, borderTopRightRadius: 22, bottom: 0, elevation: 12, height: 250, left: 0, padding: 16, position: "absolute", right: 0, shadowOpacity: 0.12, shadowRadius: 24 },
  row: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between" },
  title: { color: "#191F28", fontSize: 15, fontWeight: "700" },
  muted: { color: "rgba(0,0,0,0.55)", fontSize: 13 },
  chart: { height: 84, marginTop: 8 },
  hillBox: { ...StyleSheet.absoluteFillObject, overflow: "hidden" },
  cursor: { bottom: 0, position: "absolute", top: 0, width: 2 },
  act: { marginTop: 16 },
});
`,
  );

/* ───────────── 음악: 재생 막대를 끌어 올리면 그대로 커져 전체 재생 화면 ───────────── */

const music = () =>
  frame(
    ["double-tap-like", "reorder-list"],
    [react("useEffect", "useRef", "useState", "type ReactNode"), rn("Animated", "PanResponder", "Pressable", "ScrollView", "StyleSheet", "Text", "View", "type StyleProp", "type ViewStyle")],
    `${GRAD}
type FTrack = { title: string; artist: string; c: [string, string]; seconds: number };
const F_TRACKS: FTrack[] = [
  { title: "새벽 산책", artist: "잔잔한 밴드", c: ["#E0565B", "#5B1A3A"], seconds: 214 },
  { title: "비 오는 창가", artist: "오후의 피아노", c: ["#3B82C4", "#16324F"], seconds: 187 },
  { title: "여름 끝자락", artist: "바다 소년단", c: ["#E8A33D", "#7A3B12"], seconds: 201 },
  { title: "퇴근길", artist: "도시 산책자", c: ["#3FA37A", "#123B2C"], seconds: 176 },
  { title: "밤의 정원", artist: "달빛 오케스트라", c: ["#8B5CF6", "#2A1458"], seconds: 233 },
];
const F_SHELVES = ["출근길에 듣는 노래", "비 오는 날", "집중할 때", "새로 나온 앨범"];
const F_MINI = 60;
const fClock = (s: number) => \`\${Math.floor(s / 60)}:\${String(s % 60).padStart(2, "0")}\`;

/** 분야 화면 — 첫 탭. 재생 막대를 끌어 올리면 그대로 커져 전체 재생 화면 */
function Frame({ topInset }: { topInset: number }) {
  const [queue, setQueue] = useState(F_TRACKS);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sec, setSec] = useState(0);
  const [liked, setLiked] = useState<string[]>([]);
  const [H, setH] = useState(0);
  const [open, setOpen] = useState(false);
  const y = useRef(new Animated.Value(10000)).current; // 막대 위쪽 자리: 0 = 전체, rest = 막대
  const rest = Math.max(0, H - 8 - F_MINI);
  const live = useRef({ rest, open, y0: 0 });
  live.current.rest = rest;
  live.current.open = open;
  const cur = queue[at];
  useEffect(() => {
    if (H) y.setValue(live.current.open ? 0 : rest);
    // 높이를 처음 알았을 때만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [H]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setSec((s) => (s + 1) % cur.seconds), 1000);
    return () => clearInterval(id);
  }, [playing, cur.seconds]);
  const snap = (toOpen: boolean, v = 0) => {
    if (toOpen !== live.current.open) Haptics.selectionAsync();
    setOpen(toOpen);
    Animated.spring(y, { toValue: toOpen ? 0 : live.current.rest, velocity: v, useNativeDriver: false, ...SPRING }).start();
  };
  const live2 = useRef({ snap });
  live2.current.snap = snap;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => {
        y.stopAnimation((v) => (live.current.y0 = v));
      },
      onPanResponderMove: (_, g) => y.setValue(Math.min(live.current.rest, Math.max(0, live.current.y0 + g.dy))),
      onPanResponderRelease: (_, g) => {
        const now = Math.min(live.current.rest, Math.max(0, live.current.y0 + g.dy));
        live2.current.snap(Math.abs(g.vy) > 0.5 ? g.vy < 0 : now < live.current.rest / 2, g.vy);
      },
    }),
  ).current;
  const play = (t: FTrack) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAt(Math.max(0, queue.findIndex((x) => x.title === t.title)));
    setSec(0);
    setPlaying(true);
  };
  const toggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPlaying((p) => !p);
  };
  const step = (d: number) => {
    Haptics.selectionAsync();
    setAt((i) => (i + d + queue.length) % queue.length);
    setSec(0);
  };
  const like = (v: boolean) => setLiked((l) => (v ? [...l.filter((x) => x !== cur.title), cur.title] : l.filter((x) => x !== cur.title)));
  const isLiked = liked.includes(cur.title);
  const r = rest || 1;
  const shrink = y.interpolate({ inputRange: [0, r], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View style={[fs.page, { paddingTop: topInset }]}>
      <View style={fs.flex} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        <ScrollView contentContainerStyle={fs.home}>
          <Text style={fs.hello}>좋은 아침이에요</Text>
          <View style={fs.tiles}>
            {F_TRACKS.slice(0, 4).map((x, j) => (
              <Pressable key={x.title} accessibilityRole="button" accessibilityLabel={F_SHELVES[j]} onPress={() => play(x)} style={({ pressed }) => [fs.tile, pressed && fs.pressed]}>
                <FGrad a={x.c[0]} b={x.c[1]} style={fs.tileArt} />
                <Text numberOfLines={2} style={fs.tileText}>
                  {F_SHELVES[j]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={fs.h2}>오늘의 추천</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.recs}>
            {F_TRACKS.map((x) => (
              <Pressable key={x.title} accessibilityRole="button" accessibilityLabel={\`\${x.title}, \${x.artist}\`} onPress={() => play(x)} style={({ pressed }) => [fs.rec, pressed && fs.pressed]}>
                <FGrad a={x.c[0]} b={x.c[1]} style={fs.recArt} />
                <Text numberOfLines={1} style={fs.recTitle}>
                  {x.title}
                </Text>
                <Text numberOfLines={1} style={fs.sub}>
                  {x.artist}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </ScrollView>
        {H > 0 && (
          <Animated.View
            style={[
              fs.player,
              {
                top: y,
                bottom: shrink.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
                left: shrink.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
                right: shrink.interpolate({ inputRange: [0, 1], outputRange: [0, 8] }),
                borderRadius: shrink.interpolate({ inputRange: [0, 1], outputRange: [0, 10] }),
                backgroundColor: cur.c[0],
              },
            ]}
          >
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fs.shade, { opacity: shrink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }) }]} />
            {/* 접힌 막대 */}
            <Animated.View {...pan.panHandlers} pointerEvents={open ? "none" : "auto"} style={[fs.mini, { opacity: shrink.interpolate({ inputRange: [0.75, 1], outputRange: [0, 1], extrapolate: "clamp" }) }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={\`\${cur.title}, \${playing ? "재생 중" : "멈춤"}\`} accessibilityHint="누르면 크게" onPress={() => snap(true)} style={fs.miniMain}>
                <FGrad a={cur.c[0]} b={cur.c[1]} style={fs.miniArt} />
                <View style={fs.flex}>
                  <Text numberOfLines={1} style={fs.miniTitle}>
                    {cur.title}
                  </Text>
                  <Text numberOfLines={1} style={fs.sub}>
                    {cur.artist}
                  </Text>
                </View>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={playing ? "멈춤" : "재생"} onPress={toggle} style={fs.miniPlay}>
                <Text style={fs.white}>{playing ? "❚❚" : "▶︎"}</Text>
              </Pressable>
              <View style={fs.miniBar}>
                <View style={[fs.miniFill, { width: \`\${(sec / cur.seconds) * 100}%\` }]} />
              </View>
            </Animated.View>
            {/* 전체 재생 화면 */}
            <Animated.View pointerEvents={open ? "auto" : "none"} style={[fs.full, { height: H, opacity: shrink.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: "clamp" }) }]}>
              <View {...pan.panHandlers} style={fs.fullHead}>
                <Pressable accessibilityRole="button" accessibilityLabel="접기" onPress={() => snap(false)} hitSlop={10}>
                  <Text style={fs.down}>⌄</Text>
                </Pressable>
                <Text style={fs.nowText}>지금 재생 중</Text>
                <View style={fs.gap36} />
              </View>
              <ScrollView contentContainerStyle={fs.fullBody}>
                <View style={fs.art}>
                  <DoubleTapLike liked={isLiked} onChange={like} accessibilityLabel={\`\${cur.title} 좋아요\`}>
                    <FGrad a={cur.c[0]} b={cur.c[1]} style={fs.flex} />
                  </DoubleTapLike>
                </View>
                <View style={fs.titleRow}>
                  <View style={fs.flex}>
                    <Text numberOfLines={1} style={fs.bigTitle}>
                      {cur.title}
                    </Text>
                    <Text numberOfLines={1} style={fs.artist}>
                      {cur.artist}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="좋아요"
                    accessibilityState={{ selected: isLiked }}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      like(!isLiked);
                    }}
                    style={({ pressed }) => pressed && fs.pressedSmall}
                  >
                    <Text style={[fs.likeIcon, isLiked && fs.likeOn]}>{isLiked ? "♥" : "♡"}</Text>
                  </Pressable>
                </View>
                <View style={fs.track}>
                  <View style={[fs.trackFill, { width: \`\${(sec / cur.seconds) * 100}%\` }]} />
                </View>
                <View style={fs.times}>
                  <Text style={fs.time}>{fClock(sec)}</Text>
                  <Text style={fs.time}>{fClock(cur.seconds)}</Text>
                </View>
                <View style={fs.controls}>
                  <Pressable accessibilityRole="button" accessibilityLabel="이전 곡" onPress={() => step(-1)} style={({ pressed }) => pressed && fs.pressedSmall}>
                    <Text style={fs.ctl}>⏮︎</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={playing ? "멈춤" : "재생"} onPress={toggle} style={({ pressed }) => [fs.bigPlay, pressed && fs.pressed]}>
                    <Text style={fs.bigPlayText}>{playing ? "❚❚" : "▶︎"}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="다음 곡" onPress={() => step(1)} style={({ pressed }) => pressed && fs.pressedSmall}>
                    <Text style={fs.ctl}>⏭︎</Text>
                  </Pressable>
                </View>
                <Text style={fs.nextTitle}>다음 곡</Text>
                <ReorderList
                  data={queue}
                  keyOf={(x) => x.title}
                  labelOf={(x) => x.title}
                  spacing={4}
                  borderRadius={8}
                  handleColor="rgba(255,255,255,0.6)"
                  spring={SPRING}
                  onReorder={(from, to) => {
                    const title = cur.title;
                    const next = moveItem(queue, from, to);
                    setQueue(next);
                    setAt(next.findIndex((x) => x.title === title));
                  }}
                  renderItem={(x, _i, handle) => (
                    <View style={[fs.q, x.title === cur.title && fs.qNow]}>
                      <FGrad a={x.c[0]} b={x.c[1]} style={fs.qArt} />
                      <View style={fs.flex}>
                        <Text numberOfLines={1} style={[fs.qTitle, x.title === cur.title && fs.qTitleNow]}>
                          {x.title}
                        </Text>
                        <Text numberOfLines={1} style={fs.sub}>
                          {x.artist}
                        </Text>
                      </View>
                      {handle}
                    </View>
                  )}
                />
              </ScrollView>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const fs = StyleSheet.create({
  page: { backgroundColor: "#121212", flex: 1 },
  flex: { flex: 1 },
  home: { paddingBottom: 120, paddingHorizontal: 16, paddingTop: 12 },
  hello: { color: "#fff", fontSize: 24, fontWeight: "800", marginBottom: 16 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 6, flexDirection: "row", gap: 10, height: 56, overflow: "hidden", paddingRight: 8, width: "48.5%" },
  tileArt: { height: 56, width: 56 },
  tileText: { color: "#fff", flex: 1, fontSize: 13, fontWeight: "700" },
  pressed: { transform: [{ scale: 0.96 }] },
  pressedSmall: { transform: [{ scale: 0.85 }] },
  h2: { color: "#fff", fontSize: 20, fontWeight: "800", marginBottom: 12, marginTop: 28 },
  recs: { gap: 12 },
  rec: { width: 140 },
  recArt: { borderRadius: 6, height: 140, width: 140 },
  recTitle: { color: "#fff", fontSize: 14, fontWeight: "700", marginTop: 8 },
  sub: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
  white: { color: "#fff", fontSize: 18 },
  player: { elevation: 12, overflow: "hidden", position: "absolute", shadowOpacity: 0.35, shadowRadius: 24 },
  // 위는 옅고 아래로 갈수록 짙은 덧칠(사이트와 같은 값). 새 구조(New Architecture)가 아니면 덧칠이 없다
  shade: { [Platform.OS === "web" ? "backgroundImage" : "experimental_backgroundImage"]: "linear-gradient(180deg, rgba(18,18,18,0.15) 0%, #121212 72%)" } as ViewStyle,
  mini: { alignItems: "center", flexDirection: "row", height: F_MINI, left: 0, paddingHorizontal: 10, position: "absolute", right: 0, top: 0 },
  miniMain: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12 },
  miniArt: { borderRadius: 4, height: 40, width: 40 },
  miniTitle: { color: "#fff", fontSize: 14, fontWeight: "700" },
  miniPlay: { alignItems: "center", height: 40, justifyContent: "center", width: 40 },
  miniBar: { backgroundColor: "rgba(255,255,255,0.2)", bottom: 0, height: 2, left: 8, position: "absolute", right: 8 },
  miniFill: { backgroundColor: "#fff", height: 2 },
  full: { left: 0, position: "absolute", right: 0, top: 0 },
  fullHead: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingBottom: 8, paddingHorizontal: 20, paddingTop: 16 },
  down: { color: "#fff", fontSize: 22 },
  nowText: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: "600" },
  gap36: { width: 36 },
  fullBody: { paddingBottom: 32, paddingHorizontal: 24 },
  art: { aspectRatio: 1, borderRadius: 8, marginTop: 8, overflow: "hidden" },
  titleRow: { alignItems: "center", flexDirection: "row", gap: 12, marginTop: 24 },
  bigTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  artist: { color: "rgba(255,255,255,0.7)", fontSize: 15 },
  likeIcon: { color: "rgba(255,255,255,0.7)", fontSize: 24 },
  likeOn: { color: "#1ED760" },
  track: { backgroundColor: "rgba(255,255,255,0.25)", borderRadius: 2, height: 4, marginTop: 16, overflow: "hidden" },
  trackFill: { backgroundColor: "#fff", height: 4 },
  times: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  time: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontVariant: ["tabular-nums"] },
  controls: { alignItems: "center", flexDirection: "row", gap: 40, justifyContent: "center", marginTop: 12 },
  ctl: { color: "#fff", fontSize: 26 },
  bigPlay: { alignItems: "center", backgroundColor: "#fff", borderRadius: 32, height: 64, justifyContent: "center", width: 64 },
  bigPlayText: { color: "#000", fontSize: 22 },
  nextTitle: { color: "#fff", fontSize: 16, fontWeight: "700", marginBottom: 8, marginTop: 32 },
  q: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 8, flexDirection: "row", gap: 12, padding: 8 },
  qNow: { backgroundColor: "rgba(255,255,255,0.15)" },
  qArt: { borderRadius: 4, height: 40, width: 40 },
  qTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  qTitleNow: { color: "#1ED760" },
});
`,
  );

const FRAMES: Partial<Record<FrameKind, (name: string) => FrameCode>> = {
  game,
  clock,
  match,
  piano,
  tarot,
  lesson,
  donate,
  draw,
  weather,
  booking,
  calendar,
  todo,
  diary,
  scan,
  health,
  diet,
  pills,
  workout,
  golf,
  sleep,
  cooking,
  baby,
  care,
  pet,
  shop,
  grocery,
  order,
  gift,
  waitlist,
  fashion,
  beauty,
  hotspot,
  chat,
  ai,
  market,
  club,
  dating,
  survey,
  jobs,
  school,
  video,
  toon,
  book,
  news,
  photo,
  fandom,
  seats,
  places,
  homes,
  trip,
  ride,
  transit,
  trail,
  music,
};

export const RN_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function rnFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`React Native 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
