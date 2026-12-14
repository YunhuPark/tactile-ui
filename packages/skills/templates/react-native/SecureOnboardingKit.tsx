// Tactile Starter Kit · Security & Onboarding Auth
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
// 조립: 스텝 진행률 바(스프링) + Spring Toggle(약관) + Tactile Keypad(PIN 만들기·확인)
//       + Morphing Action Button(가입 요청) + 성공 파동 모션
// 페르소나: Crisp & Reliable (320/30). 단계 이동 selectionClick, 완료 heavyImpact.
//
// 사용법: npx tactile-ui add secure-onboarding  (구성 템플릿 3개가 함께 복사된다)
//   <SecureOnboardingFlow onSubmit={async (pin) => await api.signUp(pin)} onDone={goHome} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { MorphingActionButton } from "./MorphingActionButton";
import { SpringToggle } from "./SpringToggle";
import { PinInput, type PinInputHandle } from "./TactileKeypad";

export const AUTH_BRAND = "#3182F6";

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

const TERMS = [
  { key: "service", label: "서비스 이용약관", required: true },
  { key: "privacy", label: "개인정보 수집·이용", required: true },
  { key: "marketing", label: "혜택 소식 받기", required: false },
] as const;
type TermKey = (typeof TERMS)[number]["key"];

export type SecureOnboardingFlowProps = {
  /** 확인까지 마친 PIN 으로 가입을 요청한다. 예외를 던지면 버튼이 실패 상태로 흔들린다. */
  onSubmit: (pin: string) => Promise<void>;
  onDone?: () => void;
  pinLength?: number;
  color?: string;
};

/** 약관 → PIN 만들기 → PIN 확인 → 가입 → 완료(파동) */
export function SecureOnboardingFlow({ onSubmit, onDone, pinLength = 6, color = AUTH_BRAND }: SecureOnboardingFlowProps) {
  const reduce = useReduceMotion();
  const STEPS = 4;
  const [step, setStep] = useState(0);
  const [agree, setAgree] = useState<Record<TermKey, boolean>>({ service: false, privacy: false, marketing: false });
  const pin = useRef("");
  const confirm = useRef<PinInputHandle>(null);
  const enter = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const go = (next: number) => {
    Haptics.selectionAsync();
    dir.current = next > step ? 1 : -1;
    setStep(next);
  };
  // 단계가 바뀌면 새 화면이 진행 방향에서 살짝 밀려 들어온다
  useEffect(() => {
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: reduce ? 0 : 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [step, enter, reduce]);

  const required = agree.service && agree.privacy;
  const all = TERMS.every((t) => agree[t.key]);
  const done = step === STEPS;

  let page: ReactNode;
  if (step === 0) {
    page = (
      <View style={styles.page}>
        <Text style={styles.h1} accessibilityRole="header">
          약관에 동의해 주세요
        </Text>
        <View style={{ height: 28 }} />
        <TermRow label="모두 동의" bold value={all} color={color} onChange={(v) => setAgree({ service: v, privacy: v, marketing: v })} />
        <View style={styles.divider} />
        {TERMS.map((t) => (
          <TermRow
            key={t.key}
            label={`${t.label} ${t.required ? "(필수)" : "(선택)"}`}
            value={agree[t.key]}
            color={color}
            onChange={(v) => setAgree((a) => ({ ...a, [t.key]: v }))}
          />
        ))}
        <View style={styles.fill} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !required }}
          disabled={!required}
          onPress={() => go(1)}
          style={({ pressed }) => [styles.cta, { backgroundColor: required ? color : "#D1D6DB", transform: [{ scale: pressed ? 0.98 : 1 }] }]}
        >
          <Text style={styles.ctaText}>다음</Text>
        </Pressable>
      </View>
    );
  } else if (step === 1) {
    page = (
      <View style={[styles.page, styles.bottom]}>
        <PinInput
          length={pinLength}
          title={`비밀번호 ${pinLength}자리를 만들어 주세요`}
          shuffle
          color={color}
          onComplete={(code) => {
            pin.current = code;
            later(() => go(2), 220);
          }}
        />
      </View>
    );
  } else if (step === 2) {
    page = (
      <View style={[styles.page, styles.bottom]}>
        <PinInput
          ref={confirm}
          length={pinLength}
          title="한 번 더 입력해 주세요"
          shuffle
          color={color}
          onComplete={(code) => {
            if (code === pin.current) later(() => go(3), 220);
            else confirm.current?.shake();
          }}
        />
      </View>
    );
  } else if (step === 3) {
    page = (
      <View style={styles.page}>
        <Text style={styles.h1} accessibilityRole="header">
          거의 다 됐어요
        </Text>
        <Text style={styles.sub}>버튼을 누르면 가입을 마치고 비밀번호를 등록해요.</Text>
        <View style={styles.fill} />
        <MorphingActionButton
          label="가입 완료하기"
          doneLabel="가입 완료"
          color={color}
          onPress={async () => {
            await onSubmit(pin.current);
            later(() => setStep(STEPS), 600);
          }}
        />
      </View>
    );
  } else {
    page = <SuccessRipple title="가입이 끝났어요" subtitle="이제 비밀번호로 안전하게 로그인할 수 있어요" color={color} onDone={onDone} />;
  }

  return (
    <View style={styles.fill}>
      <View style={styles.topBar}>
        {step > 0 && !done ? (
          <Pressable accessibilityRole="button" accessibilityLabel="이전 단계" hitSlop={12} onPress={() => go(step === 2 ? 1 : step - 1)} style={styles.back}>
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <View style={styles.fill}>
          <StepProgressBar step={done ? STEPS : step + 1} total={STEPS} color={color} />
        </View>
        <View style={styles.back} />
      </View>
      <Animated.View
        key={step}
        style={[
          styles.fill,
          { opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [dir.current * 60, 0] }) }] },
        ]}
      >
        {page}
      </Animated.View>
    </View>
  );
}

function TermRow({ label, value, onChange, bold = false, color }: { label: string; value: boolean; onChange: (v: boolean) => void; bold?: boolean; color: string }) {
  return (
    <View style={styles.term}>
      <Text style={[styles.termText, bold && styles.termBold]}>{label}</Text>
      <SpringToggle value={value} onValueChange={onChange} accessibilityLabel={label} activeColor={color} />
    </View>
  );
}

/** 단계 진행률 바: 채움이 스프링으로 늘어난다. 스크린리더는 'N단계 중 M단계'. */
export function StepProgressBar({ step, total, color = AUTH_BRAND }: { step: number; total: number; color?: string }) {
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const p = useRef(new Animated.Value(step / total)).current;
  useEffect(() => {
    if (reduce) p.setValue(step / total);
    else Animated.spring(p, { toValue: step / total, stiffness: 320, damping: 30, mass: 1, useNativeDriver: false }).start();
  }, [step, total, p, reduce]);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${total}단계 중 ${step}단계`}
      accessibilityValue={{ min: 0, max: total, now: step }}
      style={styles.track}
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
    >
      <Animated.View style={[styles.bar, { backgroundColor: color, width: p.interpolate({ inputRange: [0, 1], outputRange: [6, Math.max(w, 6)] }) }]} />
    </View>
  );
}

/** 성공 화면: 체크 원이 튀어나오고 파동 세 겹이 퍼진다. 처음 한 번 heavyImpact. */
export function SuccessRipple({ title, subtitle, onDone, color = AUTH_BRAND }: { title: string; subtitle?: string; onDone?: () => void; color?: string }) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    AccessibilityInfo.announceForAccessibility(subtitle ? `${title}, ${subtitle}` : title);
  }, [title, subtitle]);
  useEffect(() => {
    if (reduce) t.setValue(1);
    else Animated.timing(t, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true }).start();
  }, [reduce, t]);
  return (
    <View style={[styles.page, styles.center]}>
      <View style={styles.fill} />
      <View style={styles.rippleBox} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {[0, 1, 2].map((i) => {
          const start = i * 0.18;
          const p = t.interpolate({ inputRange: [start, start + 0.64], outputRange: [0, 1], extrapolate: "clamp" });
          return (
            <Animated.View
              key={i}
              style={[
                styles.ring,
                {
                  borderColor: color,
                  opacity: p.interpolate({ inputRange: [0, 0.01, 1], outputRange: [0, 0.5, 0] }),
                  transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 220 / 84] }) }],
                },
              ]}
            />
          );
        })}
        <Animated.View
          style={[
            styles.check,
            { backgroundColor: color, transform: [{ scale: t.interpolate({ inputRange: [0, 0.2, 0.32, 0.45], outputRange: [0, 1.15, 0.95, 1], extrapolate: "clamp" }) }] },
          ]}
        >
          <Text style={styles.checkText}>✓</Text>
        </Animated.View>
      </View>
      <Text style={styles.h2} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={[styles.sub, styles.centerText]}>{subtitle}</Text> : null}
      <View style={styles.fill} />
      {onDone ? (
        <Pressable accessibilityRole="button" onPress={onDone} style={({ pressed }) => [styles.cta, styles.stretch, { backgroundColor: color, transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
          <Text style={styles.ctaText}>시작하기</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 데모 앱 */
export function SecureOnboardingApp({ topInset = 0 }: { topInset?: number }) {
  return (
    <View style={[styles.app, { paddingTop: topInset }]}>
      <SecureOnboardingFlow onSubmit={() => new Promise((r) => setTimeout(r, 1200))} />
    </View>
  );
}

const styles = StyleSheet.create({
  app: { backgroundColor: "#fff", flex: 1 },
  back: { alignItems: "center", height: 44, justifyContent: "center", width: 48 },
  backText: { color: "#191F28", fontSize: 30 },
  bar: { borderRadius: 3, height: 6 },
  bottom: { justifyContent: "flex-end" },
  center: { alignItems: "center" },
  centerText: { textAlign: "center" },
  check: { alignItems: "center", borderRadius: 42, height: 84, justifyContent: "center", width: 84 },
  checkText: { color: "#fff", fontSize: 44, fontWeight: "800" },
  cta: { alignItems: "center", borderRadius: 16, height: 56, justifyContent: "center" },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  divider: { backgroundColor: "#E5E8EB", height: StyleSheet.hairlineWidth, marginVertical: 12 },
  fill: { flex: 1 },
  h1: { color: "#191F28", fontSize: 26, fontWeight: "800" },
  h2: { color: "#191F28", fontSize: 24, fontWeight: "800", marginTop: 24 },
  page: { flex: 1, padding: 24 },
  ring: { borderRadius: 42, borderWidth: 3, height: 84, position: "absolute", width: 84 },
  rippleBox: { alignItems: "center", height: 220, justifyContent: "center", width: 220 },
  stretch: { alignSelf: "stretch" },
  sub: { color: "#6B7684", fontSize: 16, lineHeight: 24, marginTop: 12 },
  term: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
  termBold: { fontSize: 18, fontWeight: "700" },
  termText: { color: "#191F28", flex: 1, fontSize: 16, fontWeight: "500" },
  topBar: { alignItems: "center", flexDirection: "row", height: 56 },
  track: { backgroundColor: "rgba(0,0,0,0.08)", borderRadius: 3, height: 6, overflow: "hidden" },
});
