"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { DECK, DETAIL, EDIT, FIELD, LOCK, PHOTO_COUNT, photoColors, photoTitle, SEARCH, STORY, tabLine, type AppSpec, type TabSpec } from "@/lib/generated/scaffold";
import { haptic } from "@/lib/haptics";
import { StatusBar, useScreen, XRay } from "@/components/phone";
import { CardDeck, type DeckHandle } from "@/components/motions/card-deck";
import { ContainerTransform } from "@/components/motions/container-transform";
import type { Tx } from "@/components/motions/hero-cards";
import { ParallaxCard } from "@/components/motions/parallax-card";
import { PinchZoom } from "@/components/motions/pinch-zoom";
import { ScrollytellingBento } from "@/components/motions/scrollytelling-bento";
import { StackedCardModal } from "@/components/motions/stacked-card-modal";
import { StickyTabSync } from "@/components/motions/sticky-tab-sync";
import { PinInput, type PinInputHandle } from "@/components/motions/tactile-keypad";

// 앱 미리보기에 골라 넣는 화면 조각. 생성되는 코드(scaffold.ts)와 같은 자리·같은 글을 쓴다.

/** 사진이 들어갈 자리에 그리는 풍경 */
function Scenery({ colors }: { colors: readonly string[] }) {
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: `linear-gradient(160deg, ${colors.join(", ")})` }}>
      <span className="absolute right-[16%] top-[22%] size-14 rounded-full bg-white/60" />
      <span className="absolute -left-[15%] top-[58%] h-[90%] w-[85%] rounded-[50%] bg-black/10" />
      <span className="absolute -right-[20%] top-[68%] h-[90%] w-[95%] rounded-[50%] bg-black/15" />
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="뒤로" className="grid size-11 shrink-0 place-items-center rounded-full active:bg-black/5">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}

const SEARCH_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" />
  </svg>
);

/** 누르면 그 자리에서 검색 화면으로 커지는 검색창 */
export function SearchBar({ rows, background }: { rows: Tx[]; background: string }) {
  return (
    <XRay label="ContainerTransform" className="mb-4">
      <ContainerTransform
        label="검색"
        openColor={background}
        closed={
          <div className="flex h-[52px] items-center gap-2.5 px-4 text-[15px] text-black/50">
            {SEARCH_ICON}
            {SEARCH.hint}
          </div>
        }
        open={(close) => <SearchPage rows={rows} onBack={close} />}
      />
    </XRay>
  );
}

function SearchPage({ rows, onBack }: { rows: Tx[]; onBack: () => void }) {
  const [q, setQ] = useState("");
  const found = rows.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="flex h-full flex-col">
      <StatusBar />
      <div className="flex items-center gap-1 px-2 pb-3 pr-4">
        <BackButton onClick={onBack} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="검색어"
          placeholder={SEARCH.hint}
          className="h-12 min-w-0 flex-1 rounded-2xl bg-white px-4 text-[16px] outline-none placeholder:text-black/45"
        />
      </div>
      <ul className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto px-4">
        {found.map((x) => (
          <li key={x.id} className="rounded-2xl bg-white p-4 text-[15px] font-semibold">
            {x.name}
          </li>
        ))}
        {!found.length && <li className="py-12 text-center text-[14px] text-black/50">{SEARCH.empty}</li>}
      </ul>
    </div>
  );
}

const DECK_BUTTONS = [
  { label: "패스", dir: "left", color: "#F04452", path: "M6 6l12 12M18 6L6 18" },
  { label: "좋아요", dir: "right", color: "#16C784", path: "M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" },
] as const;

/** 좌우로 넘기는 추천 카드와 아래 두 버튼 */
export function Deck({ t, brand }: { t: TabSpec; brand: string }) {
  const deck = useRef<DeckHandle>(null);
  const photos = t.items.slice(0, PHOTO_COUNT).map((x, j) => ({ title: photoTitle(x), colors: photoColors(brand, j) }));
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(photos.length);
  const again = () => {
    setRound((n) => n + 1);
    setLeft(photos.length);
  };
  return (
    <XRay label="SwipeCardDeck" className="mb-6">
      <div className="h-[240px]">
        {left > 0 ? (
          <CardDeck
            key={round}
            ref={deck}
            inScroll
            items={photos}
            onSwipe={() => setLeft((n) => n - 1)}
            render={(p) => (
              <div className="flex h-full items-end rounded-[24px] p-5 text-[18px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${p.colors.join(", ")})` }}>
                {p.title}
              </div>
            )}
          />
        ) : (
          <div className="grid h-full place-content-center justify-items-center rounded-[24px] bg-white">
            <div className="text-[16px] font-bold">{DECK.empty}</div>
            <button type="button" onClick={again} className="min-h-11 px-4 text-[15px] font-bold" style={{ color: "var(--brand)" }}>
              {DECK.again}
            </button>
          </div>
        )}
      </div>
      <div className="mt-11 flex justify-center gap-6">
        {DECK_BUTTONS.map((b) => (
          <motion.button
            key={b.dir}
            type="button"
            aria-label={b.label}
            whileTap={{ scale: 0.92 }}
            onClick={() => deck.current?.swipe(b.dir)}
            className="grid size-14 place-items-center rounded-full bg-white"
            style={{ color: b.color }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill={b.dir === "right" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={b.path} />
            </svg>
          </motion.button>
        ))}
      </div>
    </XRay>
  );
}

/** 스크롤하면 속 그림이 다른 속도로 움직이는 사진 */
export function DepthPhoto({ t, brand, scroller }: { t: TabSpec; brand: string; scroller: RefObject<HTMLDivElement | null> }) {
  return (
    <XRay label="ParallaxCard" className="mb-6">
      <ParallaxCard container={scroller} height={200} depth={0.35} background={<Scenery colors={photoColors(brand, 3)} />}>
        <div className="flex h-full items-end bg-gradient-to-t from-black/35 to-transparent p-5 text-[18px] font-bold text-white">{photoTitle(t.items[1] ?? t.items[0])}</div>
      </ParallaxCard>
    </XRay>
  );
}

/** 앱 둘러보기. 누르면 아래에서 올라오고, 스크롤하면 탭을 하나씩 소개한다. */
export function Story({ spec, icon, background }: { spec: AppSpec; icon: (t: TabSpec, size: number) => ReactNode; background: string }) {
  const [open, setOpen] = useState(false);
  const { node } = useScreen();
  const close = () => setOpen(false);
  const page = (
    <motion.div
      role="dialog"
      aria-modal
      aria-label={STORY.open}
      className="absolute inset-0 z-50 flex flex-col"
      style={{ background }}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.34, ease: [0.32, 0.72, 0, 1] }}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <StatusBar />
      <div className="flex px-2">
        <BackButton onClick={close} />
      </div>
      <ScrollytellingBento
        className="min-h-0 flex-1"
        stepExtent={300}
        steps={spec.tabs.map((t) => ({
          title: t.label,
          body: tabLine(t),
          tile: (
            <div className="grid h-full place-items-center" style={{ color: "var(--brand)" }}>
              {icon(t, 44)}
            </div>
          ),
        }))}
        footer={
          <div className="px-5 pb-12 pt-2">
            <button type="button" onClick={close} className="h-14 w-full rounded-2xl text-[16px] font-bold text-white" style={{ background: "var(--brand)" }}>
              {STORY.done}
            </button>
          </div>
        }
      />
    </motion.div>
  );
  return (
    <XRay label="ScrollytellingBento" className="mb-6">
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          haptic("lightImpact");
          setOpen(true);
        }}
        className="flex h-14 w-full items-center justify-between rounded-2xl bg-white px-4 text-[15px] font-bold"
        style={{ color: "var(--brand)" }}
      >
        {STORY.open}
        <span aria-hidden>›</span>
      </motion.button>
      {node && createPortal(<AnimatePresence>{open && page}</AnimatePresence>, node)}
    </XRay>
  );
}

/** 목록에서 연 상세: 확대하는 사진과, 스크롤에 맞춰 바뀌는 탭 */
export function ItemBody({ tx, hero, brand, zoom, tabs }: { tx: Tx; hero: ReactNode; brand: string; zoom: boolean; tabs: boolean }) {
  const head = (
    <>
      {hero}
      {zoom && (
        <XRay label="PinchZoom" className="mx-4 mt-4">
          <div className="h-[220px] overflow-hidden rounded-[24px]">
            <PinchZoom label={`${tx.name} 사진`}>
              <Scenery colors={photoColors(brand, 1)} />
            </PinchZoom>
          </div>
        </XRay>
      )}
      <div className="h-4" />
    </>
  );
  if (!tabs) return <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">{head}</div>;
  return (
    <XRay label="StickyTabSync" className="flex min-h-0 flex-1 flex-col">
      <StickyTabSync
        className="min-h-0 flex-1"
        header={head}
        sections={DETAIL.sections.map((s) => ({
          label: s.label,
          content: (
            <div className="px-4 pb-2 pt-6">
              <h3 className="mb-3 text-[19px] font-extrabold">{s.label}</h3>
              {s.lines.map((line) => (
                <div key={line} className="mb-2 rounded-2xl bg-[#F2F4F6] p-4">
                  <div className="text-[15px] font-bold">{line}</div>
                  <div className="mt-1 text-[14px] text-black/55">{DETAIL.line}</div>
                </div>
              ))}
            </div>
          ),
        }))}
      />
    </XRay>
  );
}

const MeContext = createContext<{ name: string; edit: () => void } | null>(null);

/** 내 정보 수정 창이 뜨면 화면 전체가 뒤로 물러나도록 감싼다. */
export function EditScope({ children }: { children: ReactNode }) {
  const [name, setName] = useState(EDIT.name);
  const [draft, setDraft] = useState(name);
  const [open, setOpen] = useState(false);
  const edit = () => {
    setDraft(name);
    setOpen(true);
  };
  const sheet = (
    <form
      className="px-5 pb-10"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) setName(draft.trim());
        haptic("lightImpact");
        setOpen(false);
      }}
    >
      <h2 className="pt-1 text-[22px] font-extrabold">{EDIT.title}</h2>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        aria-label={FIELD.label}
        placeholder={FIELD.label}
        maxLength={20}
        className="mt-5 h-14 w-full rounded-2xl bg-[#F2F4F6] px-4 text-[16px] outline-none"
      />
      <button type="submit" className="mt-4 h-14 w-full rounded-2xl text-[16px] font-bold text-white" style={{ background: "var(--brand)" }}>
        {EDIT.save}
      </button>
    </form>
  );
  return (
    <MeContext.Provider value={{ name, edit }}>
      <StackedCardModal open={open} onClose={() => setOpen(false)} sheet={sheet}>
        {children}
      </StackedCardModal>
    </MeContext.Provider>
  );
}

/** 프로필 맨 위의 내 이름 줄 */
export function MeRow() {
  const me = useContext(MeContext);
  if (!me) return null;
  return (
    <XRay label="StackedCardModal">
      <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={me.edit} className="flex w-full items-center gap-3 rounded-[20px] bg-white p-4 text-left">
        <span className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--brand) 12%, white)", color: "var(--brand)" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1 truncate text-[17px] font-bold">{me.name}</span>
        <span className="shrink-0 text-[15px] font-bold" style={{ color: "var(--brand)" }}>
          {EDIT.open}
        </span>
      </motion.button>
    </XRay>
  );
}

/** 비밀번호 잠금. 맞으면 열리고 틀리면 흔들린다. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const pin = useRef<PinInputHandle>(null);
  return (
    <motion.div
      role="dialog"
      aria-modal
      aria-label={LOCK.title}
      className="absolute inset-0 z-[55] flex flex-col justify-center bg-white px-6"
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.22 }}
    >
      <XRay label="PinInput">
        <PinInput ref={pin} length={LOCK.pin.length} title={LOCK.title} onCompleted={(code) => setTimeout(() => (code === LOCK.pin ? onUnlock() : pin.current?.shake()), 250)} />
      </XRay>
    </motion.div>
  );
}
