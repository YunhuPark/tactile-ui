// Tactile Starter Kit · AI Assistant Workspace
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션·클립보드 라이브러리 없음)
// 조립: Container Transform(입력창 → 작성 화면) + Skeleton Shimmer(답변 자리) + 햅틱 액션 칩
//       + Long-Press Context Menu(답변 복사·다시 만들기)
// 페르소나: Crisp & Reliable (320/30) — 빠르고 단단하게, 스피너 대신 답변 모양의 자리.
// '복사'는 onCopy 를 줄 때만 메뉴에 나온다 (expo-clipboard 가 있으면 onCopy={Clipboard.setStringAsync}).
//
// 사용법: npx tactile-ui add ai-assistant  (구성 템플릿 3개가 함께 복사된다)
//   <AssistantWorkspace onAsk={(prompt) => api.complete(prompt)} onCopy={Clipboard.setStringAsync} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ContainerTransform } from "./ContainerTransform";
import { TactileContextMenu, type TactileMenuAction } from "./ContextMenu";
import { Shimmer, SkeletonSwitcher, SkeletonText } from "./SkeletonShimmer";

export const AI_BRAND = "#3182F6";

export type ChatTurn = { id: number; prompt: string; answer?: string; error?: string };

/** 데모 답변 (실제 앱에서는 모델 API) */
export async function demoAnswer(prompt: string): Promise<string> {
  await new Promise((r) => setTimeout(r, 1400));
  if (prompt.includes("요약")) return "핵심은 세 가지예요.\n1. 출시일은 다음 달 둘째 주로 확정\n2. 디자인 리뷰는 목요일까지\n3. QA 인원 1명 추가";
  if (prompt.includes("메일")) return "안녕하세요, 지난 회의 때 말씀드린 일정 건으로 연락드려요. 다음 주 화요일 오후 2시에 30분 정도 시간 괜찮으실까요?";
  if (prompt.includes("아이디어")) return "이런 건 어때요?\n• 동네 산책 스탬프 투어\n• 퇴근길 10분 사진 챌린지\n• 일요일 아침 시장 탐방";
  if (prompt.includes("짧게")) return "다음 주 화요일 2시 괜찮으세요?";
  return `좋은 질문이에요. "${prompt}"에 대해 단계별로 정리해 볼게요. 먼저 목표를 한 문장으로 적고, 필요한 것과 순서를 나눠 보세요.`;
}

const STARTERS = ["회의록 요약해 줘", "메일 다듬어 줘", "주말 아이디어 3개"];
const FOLLOW_UPS = ["더 짧게", "표로 정리", "다른 톤으로"];

export type AssistantWorkspaceProps = {
  /** 답변을 돌려준다. 예외를 던지면 답변 자리에 다시 시도 안내가 뜬다. */
  onAsk: (prompt: string) => Promise<string>;
  /** 주면 답변을 길게 눌렀을 때 '복사'가 나온다. */
  onCopy?: (text: string) => void | Promise<void>;
  starters?: string[];
  topInset?: number;
};

export function AssistantWorkspace({ onAsk, onCopy, starters = STARTERS, topInset = 0 }: AssistantWorkspaceProps) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const seq = useRef(0);
  const scroll = useRef<ScrollView>(null);
  const mounted = useRef(true);
  useEffect(() => () => {
    mounted.current = false;
  }, []);

  const patch = (id: number, p: Partial<ChatTurn>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const run = async (id: number, prompt: string) => {
    try {
      const answer = await onAsk(prompt);
      if (mounted.current) patch(id, { answer });
    } catch {
      if (!mounted.current) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      patch(id, { error: "답변을 만들지 못했어요" });
      AccessibilityInfo.announceForAccessibility("답변을 만들지 못했어요");
    }
  };
  const ask = (raw: string) => {
    const prompt = raw.trim();
    if (!prompt) return;
    const id = ++seq.current;
    setTurns((ts) => [...ts, { id, prompt }]);
    run(id, prompt);
  };
  const retry = (t: ChatTurn) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    patch(t.id, { answer: undefined, error: undefined });
    run(t.id, t.prompt);
  };

  return (
    <View style={[styles.fill, styles.bg, { paddingTop: topInset }]}>
      {turns.length === 0 ? (
        <View style={[styles.fill, styles.welcome]}>
          <Text style={styles.spark}>✦</Text>
          <Text style={styles.h1} accessibilityRole="header">
            무엇을 도와드릴까요?
          </Text>
          <View style={styles.chips}>
            {starters.map((s) => (
              <Chip key={s} label={s} icon onPress={() => ask(s)} />
            ))}
          </View>
        </View>
      ) : (
        <ScrollView ref={scroll} contentContainerStyle={styles.list} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {turns.map((t, i) => (
            <TurnView key={t.id} turn={t} last={i === turns.length - 1} onRetry={() => retry(t)} onFollowUp={(f) => ask(`${f}: ${t.prompt}`)} onCopy={onCopy} />
          ))}
        </ScrollView>
      )}
      <View style={styles.inputWrap}>
        <ContainerTransform
          closedRadius={28}
          closedColor="#fff"
          openColor="#fff"
          style={styles.inputShadow}
          renderClosed={(open) => (
            <Pressable accessibilityRole="button" accessibilityLabel="질문 쓰기" onPress={open} style={styles.input}>
              <Text style={styles.inputSpark}>✦</Text>
              <Text style={styles.placeholder}>무엇이든 물어보세요</Text>
            </Pressable>
          )}
          renderOpen={(close) => (
            <Composer
              starters={starters}
              topInset={topInset}
              onClose={close}
              onSend={(text) => {
                close();
                ask(text);
              }}
            />
          )}
        />
      </View>
    </View>
  );
}

function TurnView({ turn, last, onRetry, onFollowUp, onCopy }: { turn: ChatTurn; last: boolean; onRetry: () => void; onFollowUp: (f: string) => void; onCopy?: AssistantWorkspaceProps["onCopy"] }) {
  const loading = turn.answer == null && turn.error == null;
  const actions: TactileMenuAction[] = [
    ...(onCopy
      ? [
          {
            label: "복사",
            onPress: () => {
              onCopy(turn.answer ?? "");
              AccessibilityInfo.announceForAccessibility("답변을 복사했어요");
            },
          },
        ]
      : []),
    { label: "다시 만들기", onPress: onRetry },
  ];
  return (
    <View style={styles.turn}>
      <View style={styles.prompt}>
        <Text style={styles.promptText}>{turn.prompt}</Text>
      </View>
      <SkeletonSwitcher
        loading={loading}
        skeleton={
          <Shimmer accessibilityLabel="답변을 만드는 중">
            <View style={styles.answer}>
              <SkeletonText lines={3} />
            </View>
          </Shimmer>
        }
      >
        {turn.error != null ? (
          <View style={[styles.answer, styles.errorRow]}>
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {turn.error}
            </Text>
            <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={8}>
              <Text style={styles.retry}>다시 시도</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            <TactileContextMenu borderRadius={18} actions={actions}>
              <View style={styles.answer}>
                <Text style={styles.answerText} accessibilityLiveRegion={last ? "polite" : "none"}>
                  {turn.answer}
                </Text>
              </View>
            </TactileContextMenu>
            {last ? (
              <View style={[styles.chips, { marginTop: 10 }]}>
                {FOLLOW_UPS.map((f) => (
                  <Chip key={f} label={f} onPress={() => onFollowUp(f)} />
                ))}
              </View>
            ) : null}
          </View>
        )}
      </SkeletonSwitcher>
    </View>
  );
}

/** 누를 때 selectionClick + 살짝 눌리는 칩 */
export function Chip({ label, onPress, icon = false }: { label: string; onPress: () => void; icon?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      {icon ? <Text style={styles.chipIcon}>⚡</Text> : null}
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

function Composer({ starters, onClose, onSend, topInset }: { starters: string[]; onClose: () => void; onSend: (t: string) => void; topInset: number }) {
  const [text, setText] = useState("");
  const empty = text.trim().length === 0;
  const send = () => {
    if (empty) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSend(text);
  };
  return (
    <View style={[styles.fill, styles.composer, { paddingTop: topInset + 4 }]}>
      <View style={styles.composerBar}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={12} style={styles.close}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: empty }}
          disabled={empty}
          onPress={send}
          style={({ pressed }) => [styles.send, { backgroundColor: empty ? "#D1D6DB" : AI_BRAND, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
        >
          <Text style={styles.sendText}>보내기</Text>
        </Pressable>
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        autoFocus
        multiline
        placeholder="무엇이든 물어보세요"
        placeholderTextColor="#B0B8C1"
        accessibilityLabel="질문"
        style={styles.textInput}
        onSubmitEditing={send}
        returnKeyType="send"
      />
      <View style={styles.fill} />
      <View style={styles.chips}>
        {starters.map((s) => (
          <Chip key={s} label={s} icon onPress={() => setText(s)} />
        ))}
      </View>
    </View>
  );
}

/** 데모 앱 */
export function AiAssistantApp({ topInset = 0 }: { topInset?: number }) {
  return <AssistantWorkspace topInset={topInset} onAsk={demoAnswer} />;
}

const styles = StyleSheet.create({
  answer: { backgroundColor: "#fff", borderRadius: 18, padding: 16 },
  answerText: { color: "#191F28", fontSize: 15, lineHeight: 22 },
  bg: { backgroundColor: "#F7F8FA" },
  chip: { alignItems: "center", backgroundColor: "#fff", borderColor: "#E5E8EB", borderRadius: 20, borderWidth: 1, flexDirection: "row", gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  chipIcon: { color: AI_BRAND, fontSize: 13 },
  chipText: { color: "#191F28", fontSize: 14, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  close: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  closeText: { color: "#191F28", fontSize: 20 },
  composer: { backgroundColor: "#fff", paddingBottom: 16, paddingHorizontal: 16 },
  composerBar: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  error: { color: "#F04452", flex: 1, fontSize: 15 },
  errorRow: { alignItems: "center", flexDirection: "row" },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 26, fontWeight: "800", marginBottom: 20, marginTop: 12 },
  input: { alignItems: "center", flexDirection: "row", gap: 10, height: 56, paddingHorizontal: 18 },
  inputShadow: { elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8 },
  inputSpark: { color: AI_BRAND, fontSize: 18 },
  inputWrap: { paddingBottom: 12, paddingHorizontal: 16, paddingTop: 8 },
  list: { padding: 16 },
  placeholder: { color: "#8B95A1", fontSize: 16 },
  prompt: { alignSelf: "flex-end", backgroundColor: AI_BRAND, borderRadius: 18, marginBottom: 10, maxWidth: 280, paddingHorizontal: 14, paddingVertical: 10 },
  promptText: { color: "#fff", fontSize: 15 },
  retry: { color: AI_BRAND, fontSize: 15, fontWeight: "700" },
  send: { borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10 },
  sendText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  spark: { color: AI_BRAND, fontSize: 36 },
  textInput: { color: "#191F28", fontSize: 18, lineHeight: 27, minHeight: 90, paddingHorizontal: 12, textAlignVertical: "top" },
  turn: { marginBottom: 18 },
  welcome: { justifyContent: "flex-end", padding: 24 },
});
