"use client";

import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";

export type FanCard = { id: string; label: string };

const CARD_W = 220;
const CARD_H = 300;
const MAX_SPREAD_DEG = 56;

/**
 * 부채꼴로 펼쳐서 고르는 카드 스택. 겹쳐 쌓인 카드를 탭하면 카드마다 시차를 둔
 * 스프링으로 부채꼴로 벌어지고, 하나를 고르면 선택 카드가 앞으로 오며 다시 접힌다.
 * 펼침·접힘은 lightImpact, 선택은 selectionClick + 콜백(R6 두 가지 신호).
 * Flutter·RN 템플릿과 같은 물리값·각도 상한을 쓴다.
 */
export function FanCardStack<T extends FanCard>({
  items,
  selected,
  onSelect,
  renderCard,
  cardWidth = CARD_W,
  cardHeight = CARD_H,
}: {
  items: T[];
  selected: number;
  onSelect: (next: number) => void;
  renderCard: (item: T) => ReactNode;
  cardWidth?: number;
  cardHeight?: number;
}) {
  const spring = useSpring();
  const [expanded, setExpanded] = useState(false);
  const n = items.length;
  const center = (n - 1) / 2;
  // 카드가 많아도 전체 각도는 상한을 넘지 않는다.
  const stepDeg = Math.min(14, MAX_SPREAD_DEG / Math.max(1, n - 1));
  const spreadX = Math.min(46, 190 / Math.max(1, n - 1));
  const width = cardWidth + 140;
  const height = cardHeight + 48;

  const expand = () => {
    if (expanded) return;
    haptic("lightImpact");
    setExpanded(true);
  };
  const collapse = () => {
    if (!expanded) return;
    haptic("lightImpact");
    setExpanded(false);
  };
  const pick = (i: number) => {
    if (i === selected) {
      collapse(); // 이미 고른 카드를 다시 누르면 선택 없이 접힌다
      return;
    }
    haptic("selectionClick");
    setExpanded(false);
    onSelect(i);
  };

  // 그리는 순서. 접히면 선택 카드가 맨 앞, 펼치면 가운데 카드가 맨 앞이라
  // 양쪽 카드의 윗부분이 가려지지 않고 눌린다.
  const order = items.map((_, i) => i);
  if (expanded) order.sort((a, b) => Math.abs(b - center) - Math.abs(a - center));
  else order.sort((a, b) => Math.abs(b - selected) - Math.abs(a - selected));

  return (
    <div className="relative" style={{ width, height }}>
      {/* 바깥(빈 자리) 탭: 접혀 있으면 펼치고, 펼쳐 있으면 선택 없이 접는다 */}
      <button
        type="button"
        aria-label={expanded ? "접기" : undefined}
        aria-expanded={expanded}
        onClick={expanded ? collapse : expand}
        className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
      />
      {order.map((i) => {
        const offset = i - center;
        const depth = Math.abs(i - selected);
        // 중심에서 먼 카드일수록 느슨한 스프링 — 바깥 카드가 늦게 따라오는 시차.
        const stiffness = spring.stiffness * Math.min(1, Math.max(0.5, 1 - 0.09 * Math.abs(offset)));
        return (
          <motion.div
            key={items[i].id}
            className="absolute"
            style={{ left: (width - cardWidth) / 2, bottom: 24, width: cardWidth, height: cardHeight, transformOrigin: "50% 100%" }}
            initial={false}
            animate={
              expanded
                ? { rotate: offset * stepDeg, x: offset * spreadX, y: Math.abs(offset) * 12 }
                : { rotate: (i - selected) * 1.4, x: (i - selected) * 3, y: depth * 4 }
            }
            transition={{ ...spring, stiffness }}
          >
            <button
              type="button"
              aria-label={items[i].label}
              aria-pressed={i === selected}
              onClick={expanded ? () => pick(i) : expand}
              className="block h-full w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
            >
              {renderCard(items[i])}
            </button>
          </motion.div>
        );
      })}
      {!expanded && (
        // 접힌 상태에서는 스택 전체가 하나의 버튼으로 읽힌다.
        <button
          type="button"
          aria-label={`카드 ${n}장, 현재 ${items[selected].label} 선택됨. 눌러서 펼치기`}
          aria-expanded={false}
          onClick={expand}
          className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]"
        />
      )}
    </div>
  );
}
