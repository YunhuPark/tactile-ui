// Tactile · Fan Card Stack (부채꼴로 펼쳐서 고르는 카드 스택)
// React Native 0.76+ (Expo SDK 52+) · react-native 기본 Animated + expo-haptics 만 사용
// MOBILE_ANTI_SLOP 규칙 1·3·4·6 — 겹쳐 쌓인 카드를 탭하면 카드마다 시차를 둔 스프링으로
// 부채꼴로 벌어지고, 하나를 고르면 선택 카드가 앞으로 오며 다시 접힌다.
// 펼침·접힘은 Light impact, 선택은 selection + 콜백으로 두 가지 신호를 준다(R6).
// 스와이프로 넘기는 Physics Card Deck 과 달리 "펼쳐서 고르기" 전용이다.
//
// <FanCardStack items={cards} keyOf={(c) => c.id} labelOf={(c) => c.name} selected={picked}
//   renderCard={(c) => <MyCard card={c} />} onSelect={setPicked} />
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, View } from "react-native";

type Spring = { stiffness: number; damping: number; mass?: number };

export type FanCardStackProps<T> = {
  items: T[];
  keyOf: (item: T) => string;
  /** 스크린리더가 읽을 카드 이름 */
  labelOf: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  /** 펼친 상태에서 카드를 골랐을 때만 불린다. 접기만 하면 불리지 않는다 */
  onSelect: (selected: number) => void;
  /** 접힌 상태에서 맨 앞에 오는 카드 번호 */
  selected?: number;
  cardWidth?: number;
  cardHeight?: number;
  /** 부채꼴 전체 각도 상한(도). 카드가 많아도 이 이상 벌어지지 않는다 */
  maxSpreadDegrees?: number;
  spring?: Spring;
};

const SPRING: Spring = { stiffness: 320, damping: 30, mass: 1 };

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

export function FanCardStack<T>({
  items,
  keyOf,
  labelOf,
  renderCard,
  onSelect,
  selected = 0,
  cardWidth = 220,
  cardHeight = 300,
  maxSpreadDegrees = 56,
  spring = SPRING,
}: FanCardStackProps<T>) {
  const reduce = useReduceMotion();
  const [expanded, setExpanded] = useState(false);
  const n = items.length;
  const center = (n - 1) / 2;
  // 카드마다 0(접힘)~1(펼침) 스프링. 개수가 바뀌면 새로 만든다.
  const valuesRef = useRef<{ n: number; values: Animated.Value[] }>({ n: 0, values: [] });
  if (valuesRef.current.n !== n) {
    valuesRef.current = { n, values: items.map(() => new Animated.Value(expanded ? 1 : 0)) };
  }
  const values = valuesRef.current.values;
  const { stiffness, damping, mass = 1 } = spring;

  const drive = (toExpanded: boolean) => {
    const target = toExpanded ? 1 : 0;
    values.forEach((v, i) => {
      if (reduce) {
        v.setValue(target);
        return;
      }
      // 중심에서 먼 카드일수록 느슨하게 — 바깥 카드가 늦게 따라오는 시차.
      const dist = Math.abs(i - center);
      const k = stiffness * Math.min(1, Math.max(0.5, 1 - 0.09 * dist));
      Animated.spring(v, { toValue: target, stiffness: k, damping, mass, useNativeDriver: true }).start();
    });
  };

  const expand = () => {
    if (expanded) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpanded(true);
    drive(true);
    AccessibilityInfo.announceForAccessibility(`카드 ${n}장이 펼쳐졌어요`);
  };

  const collapse = () => {
    if (!expanded) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpanded(false);
    drive(false);
  };

  const pick = (i: number) => {
    if (i === selected) {
      collapse(); // 이미 고른 카드를 다시 누르면 선택 없이 접힌다
      return;
    }
    Haptics.selectionAsync();
    setExpanded(false);
    drive(false);
    onSelect(i);
    AccessibilityInfo.announceForAccessibility(`${labelOf(items[i])} 선택됨`);
  };

  // 카드가 많아도 전체 각도는 상한을 넘지 않는다.
  const stepDeg = Math.min(14, maxSpreadDegrees / Math.max(1, n - 1));
  const spreadX = Math.min(46, 190 / Math.max(1, n - 1));
  const width = cardWidth + 140;
  const height = cardHeight + 48;

  // 그리는 순서. 접히면 선택 카드가 맨 앞, 펼치면 가운데 카드가 맨 앞이라
  // 양쪽 카드의 윗부분이 가려지지 않고 눌린다.
  const order = items.map((_, i) => i);
  if (expanded) order.sort((a, b) => Math.abs(b - center) - Math.abs(a - center));
  else order.sort((a, b) => Math.abs(b - selected) - Math.abs(a - selected));

  return (
    <View style={{ width, height }}>
      {/* 바깥(빈 자리) 탭: 접혀 있으면 펼치고, 펼쳐 있으면 선택 없이 접는다 */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={expanded ? collapse : expand}
        accessibilityRole="button"
        accessibilityLabel={expanded ? "접기" : undefined}
        accessibilityState={{ expanded }}
      />
      {order.map((i) => {
        const offset = i - center;
        const depth = Math.abs(i - selected);
        const t = values[i];
        const rotate = t.interpolate({
          inputRange: [0, 1],
          outputRange: [`${(i - selected) * 1.4}deg`, `${offset * stepDeg}deg`],
        });
        const translateX = t.interpolate({
          inputRange: [0, 1],
          outputRange: [(i - selected) * 3, offset * spreadX],
        });
        const translateY = t.interpolate({
          inputRange: [0, 1],
          outputRange: [depth * 4, Math.abs(offset) * 12],
        });
        return (
          <Animated.View
            key={keyOf(items[i])}
            style={{
              position: "absolute",
              left: (width - cardWidth) / 2,
              bottom: 24,
              width: cardWidth,
              height: cardHeight,
              transformOrigin: "50% 100%",
              transform: [{ translateX }, { translateY }, { rotate }],
            }}
          >
            <Pressable
              style={{ flex: 1 }}
              onPress={expanded ? () => pick(i) : expand}
              accessibilityRole="button"
              accessibilityLabel={labelOf(items[i])}
              accessibilityState={{ selected: i === selected }}
            >
              {renderCard(items[i])}
            </Pressable>
          </Animated.View>
        );
      })}
      {!expanded && (
        // 접힌 상태에서는 스택 전체가 하나의 버튼으로 읽힌다.
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={expand}
          accessibilityRole="button"
          accessibilityLabel={`카드 ${n}장, 현재 ${labelOf(items[selected])} 선택됨. 눌러서 펼치기`}
          accessibilityState={{ expanded: false }}
        />
      )}
    </View>
  );
}
