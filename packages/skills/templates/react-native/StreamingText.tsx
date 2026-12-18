// Tactile · Streaming Text (한 글자씩 나오는 답)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 답을 다 받을 때까지 빈 화면으로 기다리게 하지 않고 한 글자씩 이어서 보여 준다.
// 쓰는 동안 끝에 커서가 깜빡이고, 다 쓰면 커서가 사라지며 Selection 진동.
// 스크린리더에는 쓰는 중 한 글자씩 읽히지 않게, 다 쓴 뒤 한 번에 읽힌다. 동작 줄이기면 바로 다 보인다.
//
// <StreamingText text={answer} onDone={() => setReady(true)} />
// 실제 앱에서 서버가 조각을 보내 주면 text 를 이어 붙여 넘긴다. 앞부분이 같으면 이어서 쓴다.
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Text, type StyleProp, type TextStyle } from "react-native";

export type StreamingTextProps = {
  text: string;
  charsPerSecond?: number;
  /** false 면 멈춘 채 지금까지 쓴 만큼만 보인다 */
  play?: boolean;
  onDone?: () => void;
  style?: StyleProp<TextStyle>;
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduce(v));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function StreamingText({ text, charsPerSecond = 40, play = true, onDone, style }: StreamingTextProps) {
  const reduce = useReduceMotion();
  const chars = Array.from(text);
  // 쓴 글자 수를 그 글과 함께 기억한다. 앞부분이 같은 글로 바뀌면 이어서 쓴다.
  const [wrote, setWrote] = useState({ text, n: 0 });
  const kept = text.startsWith(wrote.text) ? Math.min(wrote.n, chars.length) : 0;
  const n = reduce ? chars.length : kept;
  const done = n >= chars.length;
  const [tick, setTick] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    if (!play || done) return;
    const id = setInterval(() => {
      setWrote((w) => ({ text, n: Math.min(chars.length, (text.startsWith(w.text) ? w.n : 0) + 1) }));
      setTick((t) => t + 1);
    }, 1000 / charsPerSecond);
    return () => clearInterval(id);
  }, [play, done, text, chars.length, charsPerSecond]);

  const told = useRef<string | null>(null);
  useEffect(() => {
    if (!done || chars.length === 0 || told.current === text) return;
    told.current = text;
    if (!reduce) Haptics.selectionAsync();
    doneRef.current?.();
  }, [done, text, chars.length, reduce]);

  // 커서는 따로 애니메이션을 돌리지 않고 글자 박자에 맞춰 깜빡인다(다 쓰면 멈춘다).
  const caretOn = Math.floor(tick / 10) % 2 === 0;
  return (
    <Text
      style={style}
      accessibilityLabel={done ? text : "답을 쓰는 중"}
      accessibilityState={{ busy: !done }}
      accessibilityLiveRegion={done ? "polite" : "none"}
    >
      {chars.slice(0, n).join("")}
      {!done ? <Text style={{ opacity: caretOn ? 1 : 0 }}>▍</Text> : null}
    </Text>
  );
}
