"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { haptic } from "@/lib/haptics";
import { useSpring } from "@/lib/physics";
import { StatusBar, useScreen } from "@/components/phone";
import { formatKRW } from "./rolling-counter";

export type Tx = { id: number; name: string; amount?: number; date?: string; emoji: string };

export const signed = (n: number) => `${n > 0 ? "+" : ""}${formatKRW(n)}원`;

/** 카드 → 상세 헤더 공유 요소 전환. 상세에서 오른쪽으로 밀면 닫힌다. */
export function HeroTxList({
  txs,
  wrapRow,
  wrapList,
  renderBody,
  avatarStyle,
}: {
  txs: Tx[];
  /** 줄 앞 그림의 모양을 바꿀 때(사진·진한 색) */
  avatarStyle?: (tx: Tx) => CSSProperties;
  /** 줄마다 다른 기법(밀기·길게 누르기)으로 감쌀 때 */
  wrapRow?: (tx: Tx, row: ReactNode) => ReactNode;
  /** 목록 전체를 다른 기법(순서 바꾸기)이 그릴 때. 손잡이를 주면 화살표 자리에 놓는다. */
  wrapList?: (rowOf: (tx: Tx, handle?: ReactNode) => ReactNode) => ReactNode;
  /** 상세 내용을 직접 그릴 때(확대·탭). 커져 들어온 카드를 hero 로 받는다. 안에서 끌 수 있으니 밀어서 닫기는 끈다. */
  renderBody?: (tx: Tx, hero: ReactNode) => ReactNode;
}) {
  const [sel, setSel] = useState<Tx | null>(null);
  const spring = useSpring();

  const rowOf = (tx: Tx, handle?: ReactNode) => {
    let row: ReactNode = (
      <motion.button
        key={tx.id}
        data-row=""
        // 감싼 줄은 바깥이 통째로 움직인다(안쪽만 움직이면 밀기 틀에 글자가 잘린다).
        layout={wrapRow || handle ? undefined : "position"}
        transition={spring}
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          haptic("lightImpact");
          setSel(tx);
        }}
        className="relative flex w-full items-center gap-3 p-4 text-left"
      >
        {sel?.id !== tx.id && (
          <motion.div
            layoutId={`tx-${tx.id}-surface`}
            transition={spring}
            className="absolute inset-0 bg-white"
            style={{ borderRadius: 20 }}
          />
        )}
        <Avatar tx={tx} hidden={sel?.id === tx.id} size={40} style={avatarStyle?.(tx)} />
        <div className="relative flex-1">
          <div className="text-[15px] font-semibold">{tx.name}</div>
          {tx.date && <div className="text-[13px] text-black/45">{tx.date}</div>}
        </div>
        {tx.amount !== undefined ? (
          <div className="relative text-[15px] font-bold" style={{ color: tx.amount > 0 ? "var(--brand)" : undefined }}>
            {signed(tx.amount)}
          </div>
        ) : handle ? (
          <span className="w-8" />
        ) : (
          <svg className="relative text-black/25" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M9 6l6 6-6 6" />
          </svg>
        )}
      </motion.button>
    );
    // 손잡이는 카드 버튼 밖에 겹쳐 둔다(버튼 안의 버튼이 되지 않게).
    if (handle) {
      row = (
        <div className="relative">
          {row}
          <div className="absolute inset-y-0 right-1.5 flex items-center">{handle}</div>
        </div>
      );
    }
    if (!wrapRow && !handle) return row;
    return (
      <motion.div layout="position" transition={spring}>
        {wrapRow ? wrapRow(tx, row) : row}
      </motion.div>
    );
  };

  return (
    <LayoutGroup>
      {wrapList ? (
        wrapList(rowOf)
      ) : (
        <div className="space-y-2">
          {txs.map((tx) => (
            <Fragment key={tx.id}>{rowOf(tx)}</Fragment>
          ))}
        </div>
      )}
      <AnimatePresence>{sel && <HeroDetail key={sel.id} tx={sel} onClose={() => setSel(null)} renderBody={renderBody} />}</AnimatePresence>
    </LayoutGroup>
  );
}

function Avatar({ tx, hidden, size, style }: { tx: Tx; hidden?: boolean; size: number; style?: CSSProperties }) {
  const spring = useSpring();
  if (hidden) return <div style={{ width: size, height: size }} className="relative shrink-0" />;
  return (
    <motion.div
      layoutId={`tx-${tx.id}-avatar`}
      transition={spring}
      className="relative grid shrink-0 place-items-center"
      style={{
        width: size,
        height: size,
        borderRadius: size,
        background: "color-mix(in srgb, var(--brand) 12%, transparent)",
        fontSize: size * 0.45,
        ...style,
      }}
    >
      {tx.emoji}
    </motion.div>
  );
}

export function HeroDetail({ tx, onClose, renderBody, facts }: { tx: Tx; onClose: () => void; renderBody?: (tx: Tx, hero: ReactNode) => ReactNode; /** 상세 아래에 적는 줄들 */ facts?: [string, string][] }) {
  const { node } = useScreen();
  const spring = useSpring();
  if (!node) return null;

  const hero = (
    <div className="relative mx-4 mt-2 flex flex-col items-center p-7">
      <motion.div
        layoutId={`tx-${tx.id}-surface`}
        transition={spring}
        className="absolute inset-0"
        style={{ borderRadius: 28, background: "color-mix(in srgb, var(--brand) 8%, white)" }}
      />
      <Avatar tx={tx} size={64} />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ delay: 0.12 }}
        className="relative mt-3 text-center"
      >
        <div className="text-[17px] font-semibold">{tx.name}</div>
        {tx.amount !== undefined && <div className="mt-1 text-[28px] font-extrabold tracking-tight">{signed(tx.amount)}</div>}
      </motion.div>
    </div>
  );
  const content: ReactNode = (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col"
      drag={renderBody ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 0.7 }}
      dragSnapToOrigin
      onDragEnd={(_, i) => {
        if (i.offset.x > 90 || i.velocity.x > 500) onClose();
      }}
      exit={{ x: 0 }}
    >
      <motion.div
        className="absolute inset-0 bg-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <StatusBar />
      <div className="relative flex h-11 items-center px-2">
        <button
          onClick={onClose}
          aria-label="뒤로"
          className="grid size-11 place-items-center rounded-full active:bg-black/5"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      </div>
      {renderBody ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="relative flex min-h-0 flex-1 flex-col">
          {renderBody(tx, hero)}
        </motion.div>
      ) : (
        hero
      )}
      {!renderBody && <motion.dl
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ delay: 0.18 }}
        className="relative mx-6 mt-6 space-y-4 text-[15px]"
      >
        {(facts ?? (tx.amount !== undefined
          ? [
              ["거래 일시", tx.date ?? "—"],
              ["거래 유형", "체크카드"],
              ["메모", "없음"],
            ]
          : [
              ["상태", "진행 중"],
              ["메모", "없음"],
            ])
        ).map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-black/50">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
        <p className="pt-6 text-center text-[12px] text-black/35">← 오른쪽으로 밀어서 돌아가기</p>
      </motion.dl>}
    </motion.div>
  );
  return createPortal(content, node);
}
