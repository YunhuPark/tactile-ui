// 분야별 첫 화면 — React Native. 각 화면은 Frame 컴포넌트 하나와 F 로 시작하는 보조 컴포넌트로 이뤄진다.
// 앱 뼈대(AppShell.tsx) 끝에 붙고, 뼈대의 BRAND · SPRING · Haptics 를 그대로 쓴다. 스타일은 fs 에 따로 둔다.
// 기법은 같은 폴더의 Tactile 템플릿을 불러 쓰고(motions 에 적은 것), 템플릿이 없는 손맛은 여기서 직접 그린다.

import type { FrameKind } from "./frames.js";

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

/* ───────────── 승부 예측 ───────────── */

const match = () =>
  frame(
    ["value-flash", "confetti-burst"],
    [react("useEffect", "useRef", "useState"), rn("Animated", "Pressable", "StyleSheet", "Text", "View")],
    `
const GOALS: Record<number, 0 | 1> = { 23: 0, 61: 1, 84: 0 };
const TEAMS = ["푸른 늑대", "붉은 매"];

function FTeam({ j }: { j: number }) {
  return (
    <View style={fs.team}>
      <View style={[fs.badge, { backgroundColor: j === 0 ? "#3B82F6" : "#EF4444" }]} />
      <Text style={fs.teamName}>{TEAMS[j]}</Text>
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
      if (m in GOALS) {
        const t = GOALS[m];
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setScore((s) => (t === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
        setGoal(TEAMS[t]);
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
      <View style={[fs.fill, { backgroundColor: "#06140D", paddingTop: topInset + 8 }]}>
        <Text style={fs.sub}>{done ? "동네 리그 · 경기 끝" : \`동네 리그 · 후반 \${min}'\`}</Text>
        <View style={fs.board}>
          <FTeam j={0} />
          <ValueFlash value={score[0]} label={TEAMS[0] + " 점수"} up="#22C55E" style={fs.big} />
          <Text style={[fs.big, fs.colon]}>:</Text>
          <ValueFlash value={score[1]} label={TEAMS[1] + " 점수"} up="#22C55E" style={fs.big} />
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
  badge: { borderRadius: 22, height: 44, width: 44 },
  teamName: { color: "#fff", fontSize: 13, fontWeight: "700", textAlign: "center" },
  big: { color: "#fff", fontSize: 48, fontVariant: ["tabular-nums"], fontWeight: "900" },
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
const SONG = ["도", "도", "솔", "솔", "라", "라", "솔", "파", "파", "미", "미", "레", "레", "도"];
const KEYS = ["도", "레", "미", "파", "솔", "라", "시"];

/** 분야 화면 — 첫 탭. 건반을 맞게 누르면 음표가 초록, 틀리면 빨강 */
function Frame({ topInset }: { topInset: number }) {
  const lane = useRef<ScrollView>(null);
  const shake = useRef(new Animated.Value(0)).current;
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const press = (k: string) => {
    if (at >= SONG.length) return;
    if (SONG[at] === k) {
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
        <ProgressRing progress={at / SONG.length} label={\`진도 \${at}/\${SONG.length}\`} size={60} strokeWidth={6} color="#34D399" trackColor="rgba(255,255,255,0.1)" spring={SPRING}>
          <Text style={fs.small}>
            {at}/{SONG.length}
          </Text>
        </ProgressRing>
        <View>
          <Text style={fs.title}>작은 별</Text>
          <Text style={fs.muted}>정확도 {Math.round(acc * 100)}%</Text>
        </View>
      </View>
      <ScrollView ref={lane} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={fs.lane} style={fs.laneBox}>
        {SONG.map((n, j) => {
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
      <Text style={[fs.muted, fs.center]}>{at >= SONG.length ? "다 쳤어요!" : \`다음 음: \${SONG[at]}\`}</Text>
      <View style={fs.fill} />
      <View style={fs.keys}>
        {KEYS.map((k) => (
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
const CARDS = [
  { id: "0", name: "별", mark: "★", text: "오랫동안 바라던 일에 작은 빛이 보여요. 서두르지 말고 오늘은 한 걸음만 내디뎌 보세요." },
  { id: "1", name: "태양", mark: "☀", text: "기운이 넘치는 날이에요. 미뤄 둔 연락을 오늘 해 보면 반가운 답이 올 거예요." },
  { id: "2", name: "달", mark: "☾", text: "마음이 조금 흔들릴 수 있어요. 큰 결정은 내일로 미루고 푹 쉬어요." },
  { id: "3", name: "바퀴", mark: "✺", text: "흐름이 바뀌는 때예요. 새로운 제안이 오면 가볍게 들어 보세요." },
  { id: "4", name: "연인", mark: "♥", text: "가까운 사람과 마음이 통하는 날이에요. 고맙다는 말을 먼저 건네 보세요." },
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
  const [sel, setSel] = useState(2);
  const [drawn, setDrawn] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const card = drawn === null ? null : CARDS[drawn];
  return (
    <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
      <Text style={fs.title}>{card ? "오늘의 카드" : "카드 더미를 눌러 펼쳐 보세요"}</Text>
      {!card ? (
        <>
          <View style={fs.center}>
            <FanCardStack items={CARDS} keyOf={(c) => c.id} labelOf={(c) => \`\${Number(c.id) + 1}번째 카드\`} renderCard={() => <FCardBack />} selected={sel} onSelect={setSel} cardWidth={150} cardHeight={230} spring={SPRING} />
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
                <View style={fs.face}>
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
  page: { backgroundColor: "#140B29", paddingBottom: 20, paddingHorizontal: 16 },
  title: { color: "#fff", fontSize: 20, fontWeight: "800", textAlign: "center" },
  center: { alignItems: "center", flex: 1, justifyContent: "center" },
  back: { backgroundColor: "#3B1A7A", borderColor: "rgba(196,181,253,0.6)", borderRadius: 16, borderWidth: 2, flex: 1, padding: 8 },
  backInner: { alignItems: "center", borderColor: "rgba(196,181,253,0.4)", borderRadius: 10, borderWidth: 1, flex: 1, justifyContent: "center" },
  backMark: { color: "#C4B5FD", fontSize: 28 },
  draw: { alignItems: "center", backgroundColor: "#7C3AED", borderRadius: 28, height: 56, justifyContent: "center" },
  drawText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  cardBox: { alignSelf: "center", marginTop: 20, width: 190 },
  face: { alignItems: "center", backgroundColor: "#FBBF24", borderRadius: 16, flex: 1, justifyContent: "center" },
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
const QUIZ = [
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
  const done = k >= QUIZ.length;
  const answer = (j: number) => {
    if (hit !== null) return;
    if (j === QUIZ[k].ok) {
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
          <View style={[fs.barFill, { width: \`\${(k / QUIZ.length) * 100}%\` }]} />
        </View>
      </View>
      <View style={fs.comboBox}>{combo >= 2 && !done && <Text style={fs.combo}>{combo} 콤보!</Text>}</View>
      {!done ? (
        <Animated.View style={{ transform: [{ translateX: x }] }}>
          <Text style={fs.hint}>알맞은 말을 고르세요</Text>
          <Text style={fs.q}>{QUIZ[k].q}</Text>
          {QUIZ[k].a.map((a, j) => (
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
          <Text style={fs.q}>13일 연속 학습!</Text>
          <Text style={fs.hint}>오늘 공부를 마쳤어요</Text>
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
  comboBox: { alignItems: "center", height: 52, justifyContent: "center" },
  combo: { backgroundColor: "#58CC02", borderRadius: 99, color: "#fff", fontWeight: "800", overflow: "hidden", paddingHorizontal: 12, paddingVertical: 4 },
  hint: { color: "rgba(0,0,0,0.4)", fontWeight: "700", textAlign: "center" },
  q: { color: "#191F28", fontSize: 26, fontWeight: "800", marginBottom: 20, marginTop: 4, textAlign: "center" },
  answer: { alignItems: "center", backgroundColor: "#fff", borderColor: "#E5E5E5", borderRadius: 16, borderWidth: 2, height: 56, justifyContent: "center", marginBottom: 10 },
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
const GOAL = 10;

/** 분야 화면 — 첫 탭. 누를 때마다 게이지가 차고, 다 차면 축하 */
function Frame({ topInset }: { topInset: number }) {
  const confetti = useRef<ConfettiBurstHandle>(null);
  const bump = useRef(new Animated.Value(1)).current;
  const [mine, setMine] = useState(0);
  const [all, setAll] = useState(8_412_300);
  const full = mine >= GOAL;
  const tap = () => {
    if (full) return;
    const next = mine + 1;
    setMine(next);
    setAll((a) => a + 100);
    bump.setValue(0.85);
    Animated.spring(bump, { toValue: 1, useNativeDriver: true, stiffness: 600, damping: 12, mass: 1 }).start();
    if (next >= GOAL) confetti.current?.burst(); // 터질 때 heavyImpact 가 함께 울린다
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  return (
    <ConfettiBurst ref={confetti}>
      <View style={[fs.fill, fs.page, { paddingTop: topInset + 8 }]}>
        <View style={fs.card}>
          <View style={fs.photo} />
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
        <Pressable accessibilityRole="button" accessibilityLabel={\`눌러서 100원 기부, \${mine}/\${GOAL}\`} onPress={tap} style={fs.ringBox}>
          <ProgressRing progress={mine / GOAL} label={\`\${mine}/\${GOAL}\`} size={200} strokeWidth={16} color="#40C057" spring={SPRING}>
            <Animated.View style={[fs.ringInner, { transform: [{ scale: bump }] }]}>
              <Text style={fs.sprout}>{full ? "🌳" : "🌱"}</Text>
              <Text style={fs.ringText}>{full ? "한 그루 심었어요!" : "눌러서 100원"}</Text>
            </Animated.View>
          </ProgressRing>
        </Pressable>
        <Text style={[fs.muted, fs.center]}>{full ? "내일 또 와서 심어 주세요" : \`\${GOAL - mine}번 더 누르면 나무 한 그루\`}</Text>
      </View>
    </ConfettiBurst>
  );
}

const fs = StyleSheet.create({
  fill: { flex: 1 },
  page: { backgroundColor: "#F3FBF5", paddingHorizontal: 16 },
  card: { backgroundColor: "#fff", borderRadius: 22, overflow: "hidden" },
  photo: { backgroundColor: "#51CF66", height: 130 },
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
const INKS = ["#191F28", "#E03131", "#1C7ED6", "#2F9E44", "#F59F00"];

/** 선 하나를 짧은 막대들로 그린다(따로 그림 라이브러리를 쓰지 않는다). 실제 앱에서는 react-native-svg 의 Path 가 낫다. */
function FLine({ stroke }: { stroke: FStroke }) {
  return (
    <>
      {stroke.points.map((p, i) => {
        const q = stroke.points[Math.max(0, i - 1)];
        const len = Math.max(stroke.width, Math.hypot(p.x - q.x, p.y - q.y));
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

const line = (color: string, width: number, pts: number[][]): FStroke => ({ color, width, points: pts.map(([x, y]) => ({ x, y })) });

/** 분야 화면 — 첫 탭. 두 손가락으로 톡 치면 되돌리기, 벌리면 확대 */
function Frame({ topInset }: { topInset: number }) {
  const undo = useRef<UndoSnackbarHandle>(null);
  const [lines, setLines] = useState<FStroke[]>([
    line("#1C7ED6", 6, [[60, 120], [90, 100], [120, 90], [160, 120], [200, 140], [240, 125], [280, 110]]),
    line("#F59F00", 10, [[90, 260], [130, 230], [170, 215], [210, 235], [250, 265]]),
  ]);
  const [gone, setGone] = useState<FStroke[]>([]);
  const [ink, setInk] = useState(0);
  const [width, setWidth] = useState(6);
  const [scale, setScale] = useState(1);
  const touch = useRef({ max: 0, moved: false, at: 0, pinch: 0, from: 1 });
  const now = useRef({ ink, width, scale });
  now.current = { ink, width, scale };
  const back = () => {
    setLines((l) => {
      if (!l.length) return l;
      const last = l[l.length - 1];
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setGone((g) => [...g, last]);
      undo.current?.show("한 획 되돌렸어요", () => {
        setGone((g) => g.filter((x) => x !== last));
        setLines((ll) => [...ll, last]);
      });
      return l.slice(0, -1);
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
        const p = at(e);
        setLines((l) => [...l, { color: INKS[now.current.ink], width: now.current.width, points: [p] }]);
      },
      onPanResponderMove: (e, g) => {
        const t = touch.current;
        const n = e.nativeEvent.touches.length;
        if (n >= 2 && t.max < 2) setLines((l) => l.slice(0, -1)); // 두 번째 손가락: 그리던 점을 지운다
        t.max = Math.max(t.max, n);
        if (Math.hypot(g.dx, g.dy) > 6) t.moved = true;
        if (n >= 2) {
          const d = spread(e);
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
          {INKS.map((c, j) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={\`색 \${j + 1}\`}
              accessibilityState={{ selected: ink === j }}
              onPress={() => {
                Haptics.selectionAsync();
                setInk(j);
              }}
              style={[fs.ink, { backgroundColor: c }, ink === j && { borderColor: "#fff", transform: [{ scale: 1.15 }], shadowColor: c }]}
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
  ink: { borderColor: "transparent", borderRadius: 16, borderWidth: 3, height: 32, shadowOpacity: 1, shadowRadius: 2, width: 32 },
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

const FRAMES: Partial<Record<FrameKind, (name: string) => FrameCode>> = {
  game,
  clock,
  match,
  piano,
  tarot,
  lesson,
  donate,
  draw,
};

export const RN_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function rnFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`React Native 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
