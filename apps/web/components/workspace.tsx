"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import QRCode from "qrcode";
import { Fragment, useEffect, useRef, useState } from "react";
import { ITEMS, NPX, PERSONAS, RULES, byId, type ItemId } from "@/lib/catalog";
import { FLUTTER_TEMPLATES, RN_DEPS, RN_FILES, RN_TEMPLATES } from "@/lib/generated/sources";
import { snackUrl } from "@/lib/snack";
import { HAPTIC_COLOR } from "@/lib/haptics";
import { PhysicsProvider, usePhysics } from "@/lib/physics";
import { ScaledPhone } from "@/components/scaled-phone";
import { TopBar } from "@/components/top-bar";
import { SCREENS } from "@/components/screens";
import { SLOP } from "@/components/slop";
import { CodeView } from "@/components/code-view";
import { COPY_FAILED, copyText } from "@/lib/copy";
import { PERSONA_PHYSICS, SHELL_MOTION_IDS, type ShellMotion } from "@/lib/generated/scaffold";
import { handOff } from "@/lib/handoff";
import { frameShow, motionShow } from "@/lib/demos";
import { StageBar, StageCaption, useStage } from "@/components/demo-stage";
import { APP_TYPES, GROUPS, typeById, type AppType } from "@/lib/app-types";
import { FIRST_RUN, ShellPreview } from "@/components/shell-preview";
import { KIT_IDEA, PLAIN, plainName } from "@/lib/plain";

export function Workspace() {
  return (
    <PhysicsProvider>
      <Inner />
    </PhysicsProvider>
  );
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  return {
    copied,
    copy: async (key: string, text: string) => {
      const ok = await copyText(text);
      if (!ok) key = `fail:${key}`;
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), ok ? 1400 : 5000);
    },
  };
}

/** 고른 것을 주소에 남긴다. 새로고침하거나 주소를 보내도 같은 화면이 열리게. */
const remember = (key: "id" | "type", value: string) => window.history.replaceState(null, "", `?${key}=${encodeURIComponent(value)}`);

function Inner() {
  const [id, setId] = useState<ItemId>("fintech-wallet");
  /** 인기 앱 유형을 보고 있으면 그 id */
  const [type, setType] = useState<string | null>(APP_TYPES[0].id);
  const [replay, setReplay] = useState(0);
  const { p } = usePhysics();
  const { copied, copy } = useCopy();

  // /explore?id=… 로 들어오면 그 항목부터, /#library 는 모션 모음부터 연다.
  useEffect(() => {
    const apply = () => {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("id");
      const ty = params.get("type");
      if (ty && typeById(ty)) setType(ty);
      else if (q && byId(q as ItemId)) {
        setType(null);
        setId(q as ItemId);
      } else if (window.location.hash === "#library") {
        setType(null);
        setId("rolling-counter");
      }
    };
    const t = setTimeout(apply);
    window.addEventListener("hashchange", apply);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", apply);
    };
  }, []);

  return (
    <div className="flex h-screen flex-col bg-[#F7F8FA] text-[#191F28]" style={{ ["--brand" as string]: "#1B64DA" }}>
      <TopBar active="explore" onMake={() => (type ? carryType(typeById(type)!) : carryItem(id))} />

      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:overflow-hidden lg:grid-cols-[220px_minmax(0,1fr)_360px] xl:grid-cols-[248px_minmax(0,1fr)_400px]">
        <LeftNav id={id} setId={(x) => { setType(null); setId(x); remember("id", x); }} type={type} setType={(x) => { setType(x); remember("type", x); }} />
        {type ? (
          <TypeView key={type} type={typeById(type)!} />
        ) : (
          <>
            {/* 고른 색은 폰 안에만. 바깥 글자와 버튼은 늘 읽히는 색으로 둔다. */}
            <div className="flex min-w-0 flex-col" style={{ ["--brand" as string]: p.brand }}>
              <Stage id={id} replay={replay} onReplay={() => setReplay((r) => r + 1)} />
            </div>
            <Inspector id={id} copied={copied} copy={copy} />
          </>
        )}
      </div>
    </div>
  );
}

function LeftNav({ id, setId, type, setType }: { id: ItemId; setId: (id: ItemId) => void; type: string | null; setType: (t: string) => void }) {
  const item = byId(id)!;
  const kits = ITEMS.filter((i) => i.kind === "kit");
  const motions = ITEMS.filter((i) => i.kind === "motion");
  const list = item.kind === "kit" ? kits : motions;
  const at = type ? "type" : item.kind;
  return (
    <aside className="border-b border-black/[.06] bg-white px-3 py-3 text-[14px] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:py-4">
      <div className="mb-3 flex rounded-xl bg-black/[.05] p-1 text-[14px] font-semibold" role="tablist" aria-label="목록 고르기">
        {([
          ["type", `분야별 ${APP_TYPES.length}`, null],
          ["kit", `예시 ${kits.length}`, "fintech-wallet"],
          ["motion", `움직임 ${motions.length}`, "rolling-counter"],
        ] as const).map(([k, label, first]) => (
          <button
            key={k}
            role="tab"
            aria-selected={at === k}
            onClick={() => at !== k && (first ? setId(first) : setType(APP_TYPES[0].id))}
            className={`h-10 flex-1 whitespace-nowrap rounded-lg ${at === k ? "bg-white shadow-sm" : "text-black/60"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Section>
        {at === "type"
          ? GROUPS.map((g) => (
              <Fragment key={g.name}>
                <div className="flex shrink-0 items-center px-2.5 text-[12px] font-semibold text-black/45 lg:pb-1 lg:pt-3 lg:first:pt-0">{g.name}</div>
                {g.ids.map((id) => (
                  <NavItem key={id} active={type === id} onClick={() => setType(id)} dot>
                    {id}
                  </NavItem>
                ))}
              </Fragment>
            ))
          : list.map((k) => (
              <NavItem key={k.id} active={id === k.id} onClick={() => setId(k.id)} dot={k.kind === "kit"}>
                {plainName(k.id)}
              </NavItem>
            ))}
      </Section>
    </aside>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return <div className="no-scrollbar flex gap-1.5 overflow-x-auto lg:block lg:space-y-0.5">{children}</div>;
}

function NavItem({ active, onClick, dot, children }: { active: boolean; onClick: () => void; dot?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  // 휴대폰의 가로 목록에서 고른 항목이 화면 밖에 있지 않게. 목록만 옆으로 움직이고 페이지는 그대로 둔다.
  useEffect(() => {
    const el = ref.current;
    const row = el?.parentElement;
    if (active && el && row) row.scrollLeft = el.offsetLeft - row.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
  }, [active]);
  return (
    <button
      ref={ref}
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 py-2.5 text-left lg:w-full lg:py-2 ${active ? "bg-[color-mix(in_srgb,var(--brand)_10%,white)] font-semibold text-[var(--brand)]" : "hover:bg-black/[.03]"}`}
    >
      {dot && <span className="size-2 rounded-full" style={{ background: active ? "var(--brand)" : "rgba(0,0,0,.25)" }} />}
      {children}
    </button>
  );
}

/* ───────────── 인기 앱 유형: 디자인은 빼고 기법만 ───────────── */

/** 보고 있던 분야를 만드는 화면으로 들고 간다 */
const carryType = (t: AppType) => handOff({ spec: JSON.stringify({ text: `${t.name} 앱`, spec: t.spec }) });
/** 보고 있던 예시·움직임을 들고 간다. 들고 갈 것이 없으면 만들던 앱을 이어서 연다 */
const startOf = (id: ItemId) => ({ idea: KIT_IDEA[id], motion: SHELL_MOTION_IDS.find((m) => m === id) });
const carryItem = (id: ItemId) => handOff(startOf(id));

function TypeView({ type }: { type: AppType }) {
  const ph = PERSONA_PHYSICS[type.spec.persona];
  const stageRef = useRef<HTMLElement>(null);
  const stage = useStage(stageRef);
  const { now } = stage;
  const show = (u: AppType["uses"][number]) => {
    const m = u.key as ShellMotion;
    const text = `${u.title} — ${u.where}`;
    // 분야 고유 화면은 첫 탭에 그 기법들이 모두 있다
    const at = type.frame ? frameShow(type.frame, u.key) : motionShow(type.spec, m, stage.tab);
    if (at) stage.play({ key: u.key, text, ...at });
  };
  return (
    <PhysicsProvider initial={{ stiffness: ph.stiffness, damping: ph.damping, brand: type.spec.brandColor }}>
      <div className="flex min-w-0 flex-col" style={{ ["--brand" as string]: type.spec.brandColor }}>
        <main ref={stageRef} data-stage="" className="relative flex h-[820px] min-w-0 flex-col items-center lg:h-auto lg:min-h-0 lg:flex-1">
          <StageBar playing={now?.on} onStop={stage.stop} onReplay={now?.demo ? stage.replay : undefined} onReset={stage.reset} />
          <ScaledPhone>
            <ShellPreview
              key={stage.run}
              spec={type.spec}
              tab={stage.tab}
              onTab={stage.setTab}
              firstRun={FIRST_RUN.find((m) => m === now?.motion) ?? null}
              frame={type.frame}
              demo={now?.on ? now.demo : null}
              onDemoEnd={stage.stop}
            />
          </ScaledPhone>
          <StageCaption now={now} />
        </main>
      </div>
      <aside className="flex min-h-0 flex-col border-t border-black/[.06] bg-white lg:h-auto lg:border-l lg:border-t-0">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 text-[14px]">
          <div>
            <h2 className="text-[26px] font-extrabold">{type.name}</h2>
            <p className="mt-2 text-[17px] leading-relaxed text-black/70">{type.line}</p>
          </div>
          <div>
            <H>이 분야 대표 앱들이 쓰는 기법</H>
            <ul className="space-y-1.5">
              {type.uses.map((u) => (
                <li key={u.key}>
                  <button
                    onClick={() => show(u)}
                    aria-pressed={now?.key === u.key}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left ${now?.key === u.key ? "border-[#191F28] bg-black/[.03]" : "border-black/[.07] hover:bg-black/[.02]"}`}
                  >
                    <div className="flex items-center gap-2 text-[15px] font-bold">
                      <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] ${now?.key === u.key ? "bg-[#191F28] text-white" : "bg-black/[.06] text-black/60"}`}>
                        {now?.key === u.key && now.on ? "■" : "▶"}
                      </span>
                      {u.title}
                    </div>
                    <div className="mt-1 text-[14px] text-black/60">{u.where}</div>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[13px] text-black/50">누르면 폰에서 손가락이 직접 써 보여 줘요. 색·모양은 일부러 뺐어요.</p>
          </div>
        </div>
        <div className="shrink-0 border-t border-black/[.06] p-4">
          <Link
            href="/director"
            onClick={() => carryType(type)}
            className="grid h-13 w-full place-items-center rounded-xl bg-[#1F6FE5] text-[16px] font-bold text-white hover:bg-[#1B5FCB]"
          >
            이 기법으로 내 앱 만들기 →
          </Link>
        </div>
      </aside>
    </PhysicsProvider>
  );
}

/* ───────────── 중앙 스테이지 ───────────── */

function Stage({ id, replay, onReplay }: { id: ItemId; replay: number; onReplay: () => void }) {
  const [qr, setQr] = useState(false);
  // Before(AI 슬롭) 보기는 고른 모션에만 유지된다 — 다른 항목으로 가면 After 로 돌아온다.
  const [beforeFor, setBeforeFor] = useState<ItemId | null>(null);
  const slop = SLOP[id];
  const before = !!slop && beforeFor === id;
  const Screen = before ? slop.Screen : SCREENS[id];
  const item = byId(id)!;

  return (
    <main className="relative flex h-[780px] min-w-0 flex-col items-center lg:h-auto lg:min-h-0 lg:flex-1">
      <StageBar onReset={onReplay}>
        <div className="relative">
          <button onClick={() => setQr(!qr)} aria-expanded={qr} className={`flex h-11 items-center whitespace-nowrap rounded-full border px-4 text-[15px] font-bold shadow-sm ${qr ? "border-[#191F28] bg-[#191F28] text-white" : "border-black/15 bg-white hover:bg-black/[.03]"}`}>
            📱 내 폰에서
          </button>
          <AnimatePresence>{qr && <QrPopover id={id} name={item.name} />}</AnimatePresence>
        </div>
      </StageBar>
      {slop && (
        <div className="mt-3 flex rounded-xl bg-black/[.05] p-1 text-[13px] font-semibold" role="radiogroup" aria-label="Before / After 비교">
          {([
            [true, "그냥 만든 버전"],
            [false, "Tactile 버전"],
          ] as const).map(([b, label]) => (
            <button
              key={label}
              role="radio"
              aria-checked={before === b}
              onClick={() => setBeforeFor(b ? id : null)}
              className={`h-10 rounded-lg px-3.5 ${before === b ? (b ? "bg-white text-[#D92D20] shadow-sm" : "bg-white text-[#191F28] shadow-sm") : "text-black/60"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <ScaledPhone>
        <Screen key={`${id}-${before ? "before" : "after"}-${replay}`} />
      </ScaledPhone>
      {before ? (
        <p className="max-w-md px-6 pb-3 text-center text-[15px] text-[#D92D20]">{slop.issues[0].text}</p>
      ) : (
        <p className="max-w-md px-6 pb-3 text-center text-[15px] text-black/70">👆 {item.try}</p>
      )}
    </main>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`h-10 whitespace-nowrap rounded-lg px-2.5 sm:px-3 ${on ? "bg-[#191F28] text-white" : "text-black/70 hover:bg-black/[.04]"}`}>
      {children}
    </button>
  );
}

function QrPopover({ id, name }: { id: ItemId; name: string }) {
  const [src, setSrc] = useState("");
  // 클릭으로만 열리는 팝오버라 서버 렌더가 없다 → window 를 바로 읽어도 안전.
  const url = `${window.location.origin}/preview/${id}`;
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 360 }).then(setSrc);
  }, [url]);
  const local = /localhost|127\.0\.0\.1/.test(url);
  const snack = snackUrl(id, name);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="absolute left-1/2 top-13 z-20 w-64 -translate-x-1/2 rounded-2xl border border-black/[.06] bg-white p-4 text-center shadow-xl"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="실기기 프리뷰 QR" className="mx-auto size-44" />}
      <p className="mt-2 text-[13px] leading-relaxed text-black/60">
        휴대폰 카메라로 찍어 보세요.
        {local && " 지금은 localhost라 폰에서 열리지 않아요. 같은 Wi-Fi에서 PC의 IP 주소로 접속하세요."}
      </p>
      {snack && (
        <div className="mt-3 border-t border-black/[.06] pt-3">
          <a
            href={snack}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-[#191F28] px-3 py-2.5 text-[14px] font-semibold text-white hover:bg-black"
          >
            Expo Go로 진짜 앱처럼 열기 ↗
          </a>
        </div>
      )}
    </motion.div>
  );
}

/* ───────────── 우측 인스펙터 ───────────── */

function Inspector({ id, copied, copy }: { id: ItemId; copied: string | null; copy: (k: string, t: string) => void }) {
  const [tab, setTab] = useState<"flow" | "code">("flow");
  const [fwPick, setFw] = useState<"flutter" | "react-native">("flutter");
  const { p, set } = usePhysics();
  const item = byId(id)!;
  const rnFile = RN_FILES[item.id];
  const start = startOf(item.id);
  // RN 템플릿이 없는 항목으로 옮기면 Flutter 로 보여 준다(선택은 기억).
  const fw = fwPick === "react-native" && rnFile ? "react-native" : "flutter";
  const file = fw === "react-native" ? rnFile : item.file;

  // 물리 수치·브랜드 컬러를 코드에 실시간 바인딩
  const code = ((fw === "react-native" ? RN_TEMPLATES[file] : FLUTTER_TEMPLATES[file]) ?? "")
    .replace(/stiffness: \d+/g, `stiffness: ${p.stiffness}`)
    .replace(/damping: \d+/g, `damping: ${p.damping}`)
    .replace(/0xFF3182F6/g, `0xFF${p.brand.replace("#", "").toUpperCase()}`)
    .replace(/"#3182F6"/g, `"${p.brand.toUpperCase()}"`);

  const rnDeps = ["expo-haptics", ...(RN_DEPS[item.id] ?? [])];
  // 키트는 구성 템플릿 파일이 함께 있어야 컴파일되므로 CLI 로 한 번에 받게 한다
  const step1 = (dir: string, f: string) =>
    item.kind === "kit"
      ? `npx tactile-ui add ${item.id} 를 실행해 키트 화면과 구성 템플릿을 ${dir}/ 에 함께 받아 (아래가 그 키트 화면 ${f} 코드).`
      : `아래 코드를 ${dir}/${f} 로 추가해 (폴더가 없으면 만들어).`;
  const aiPrompt =
    fw === "react-native"
      ? `React Native(Expo) 프로젝트에서 Tactile MOBILE_ANTI_SLOP 규칙을 지켜 작업해줘.
1. ${step1("components/tactile", file)}
2. 파일 맨 위 주석의 사용 예대로 지금 화면의 해당 부분에 연결해. 패키지는 ${rnDeps.join(", ")} 외에 추가하지 마 (없는 것만 npx expo install ${rnDeps.join(" ")}).${rnDeps.includes("react-native-gesture-handler") ? " 앱 루트가 GestureHandlerRootView 로 감싸져 있는지 확인해." : ""}
3. 스프링은 stiffness ${p.stiffness} / damping ${p.damping}, 브랜드 컬러는 ${p.brand} 를 써.
4. 끝나면 npx tsc --noEmit 으로 타입 오류 0을 확인해.

\`\`\`tsx
${code}
\`\`\``
      : `Flutter 프로젝트에서 Tactile MOBILE_ANTI_SLOP 규칙을 지켜 작업해줘.
1. ${step1("lib/tactile", item.file)}
2. ${item.widget} 를 ${item.kind === "kit" ? "앱 진입점(main.dart의 runApp)" : "지금 화면의 해당 부분"}에 연결해. 서드파티 패키지는 추가하지 마.
3. 스프링은 stiffness ${p.stiffness} / damping ${p.damping}, 브랜드 컬러는 ${p.brand} 를 써.
4. 프로젝트 Flutter가 3.47 미만이면 첫 import 를 package:flutter/material.dart 로 바꿔.
5. test/widget_test.dart 가 기본 카운터 테스트이고 MyApp 을 더 쓰지 않게 됐으면 지워.
6. 끝나면 flutter analyze 로 경고 0을 확인해.

\`\`\`dart
${code}
\`\`\``;

  return (
    <aside className={`flex min-h-0 flex-col border-t border-black/[.06] bg-white lg:h-auto lg:border-l lg:border-t-0 ${tab === "code" ? "h-[640px]" : ""}`}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "flow" ? (
          <div className="space-y-6 p-5 text-[14px]">
            <div>
              <h2 className="text-[26px] font-extrabold">{plainName(item.id)}</h2>
              <p className="mt-2 text-[17px] leading-relaxed text-black/70">{PLAIN[item.id].line}</p>
            </div>
            <details className="rounded-2xl border border-black/[.07] px-4 open:pb-4">
            <summary className="cursor-pointer py-3 text-[14px] font-semibold text-black/60">개발자용</summary>
            <div className="mt-2 space-y-6">
            <button onClick={() => setTab("code")} className="h-11 w-full rounded-xl bg-black/[.05] text-[15px] font-semibold hover:bg-black/[.08]">
              코드 보기
            </button>
            <div className="flex flex-wrap items-center gap-1">
              <Toggle on={p.slow} onClick={() => set({ slow: !p.slow })}>천천히</Toggle>
              <Toggle on={p.xray} onClick={() => set({ xray: !p.xray })}>구조 보기</Toggle>
              <label className="flex h-10 items-center gap-2 px-2.5 text-black/70">
                색
                <input type="color" value={p.brand} onChange={(e) => set({ brand: e.target.value.toUpperCase() })} className="size-6 cursor-pointer rounded border-0 bg-transparent p-0" />
              </label>
            </div>
            <div>
              <div className="font-mono text-[12.5px] font-semibold">{item.name}</div>
              <p className="mt-1.5 text-[14px] leading-relaxed text-black/70">{item.desc}</p>
            </div>
            <div>
              <H>지키는 규칙</H>
              <div className="flex flex-wrap gap-1.5">
                {item.rules.map((r) => (
                  <span key={r} className="rounded-md bg-black/[.04] px-2 py-1 text-[13px]">
                    <b className="font-mono">{r}</b> {RULES[r]}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <H>햅틱 동기화</H>
              {item.haptics.length === 0 ? (
                <p className="text-black/60">시각 전용 모션 (햅틱 없음)</p>
              ) : (
                <table className="w-full">
                  <tbody>
                    {item.haptics.map((h) => (
                      <tr key={h.at} className="border-b border-black/[.04] last:border-0">
                        <td className="py-1.5 text-black/70">{h.at}</td>
                        <td className="py-1.5 text-right font-mono text-[12px]">
                          <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: HAPTIC_COLOR[h.type] }} />
                          {h.type}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <Physics />
            </div>
            </details>
          </div>
        ) : (
          <div className="p-3">
            <button onClick={() => setTab("flow")} className="mb-2 h-10 px-2 text-[14px] font-semibold text-black/70">
              ← 돌아가기
            </button>
            <div className="mb-2 flex gap-1 text-[13px] font-semibold">
              {(["flutter", "react-native"] as const).map((f) => {
                const has = f === "flutter" || !!rnFile;
                return (
                  <button
                    key={f}
                    disabled={!has}
                    aria-pressed={fw === f}
                    onClick={() => setFw(f)}
                    title={has ? undefined : "이 항목은 아직 React Native 템플릿이 없어요"}
                    className={`rounded-md px-2.5 py-1 ${fw === f ? "bg-[#191F28] text-white" : has ? "text-black/70 hover:bg-black/[.04]" : "text-black/25"}`}
                  >
                    {f === "flutter" ? "Flutter" : "React Native"}
                  </button>
                );
              })}
              <span className="rounded-md px-2.5 py-1 text-black/25" title="커뮤니티 PR 대기">SwiftUI</span>
              <span className="ml-auto self-center font-mono text-[12px] font-normal text-black/60">{file}</span>
            </div>
            {fw === "react-native" && snackUrl(item.id, item.name) && (
              <a
                href={snackUrl(item.id, item.name)!}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-2 block rounded-lg bg-[#F2F4F6] px-3 py-2 text-[13px] font-semibold text-black/70 hover:bg-black/[.06]"
              >
                ▶ Expo Snack에서 실행 · Expo Go로 실기기 테스트 ↗
              </a>
            )}
            <CodeView code={code} lang={fw === "react-native" ? "tsx" : "dart"} />
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-2 border-t border-black/[.06] p-4">
        {/* 구경하던 사람이 내 앱으로 이어 가는 길 */}
        {(start.idea || start.motion) && (
          <Link
            href="/director"
            onClick={() => carryItem(item.id)}
            className="grid h-13 w-full place-items-center rounded-xl bg-[#1F6FE5] text-[16px] font-bold text-white hover:bg-[#1B5FCB]"
          >
            {start.idea ? "이런 앱 만들기 →" : "내 앱에 넣기 →"}
          </Link>
        )}
        {(tab === "code" || !(start.idea || start.motion)) && (
          <button
            onClick={() => copy("ai", aiPrompt)}
            className={`h-12 w-full rounded-xl text-[15px] font-bold ${start.idea || start.motion ? "border border-black/15 text-[#191F28] hover:bg-black/[.03]" : "bg-[#191F28] text-white hover:bg-black"}`}
          >
            {copied === "ai" ? "복사했어요 ✓ AI 도구에 붙여 넣으세요" : "AI에게 줄 부탁문 복사"}
          </button>
        )}
        <p role="status" className={`text-center text-[13px] font-semibold leading-relaxed text-[#D92D20] empty:hidden`}>
          {copied?.startsWith("fail:") && COPY_FAILED}
        </p>
        {tab === "code" && (
          <div className="flex gap-2">
            <button onClick={() => copy("code", code)} className="shrink-0 rounded-xl border border-black/10 px-3 py-2 text-[13px] font-semibold hover:bg-black/[.02]">
              {copied === "code" ? "복사됨 ✓" : "코드만 복사"}
            </button>
            <button onClick={() => copy("npx2", NPX)} title={NPX} className="min-w-0 flex-1 truncate rounded-xl bg-black/[.04] px-3 py-2 font-mono text-[12px] text-black/70">
              {copied === "npx2" ? "복사됨 ✓" : `$ ${NPX}`}
            </button>
          </div>
        )}
        {tab === "code" && (
          <p className="text-center text-[13px] text-black/60">
            stiffness {p.stiffness} · damping {p.damping} · {p.brand} 가 코드에 반영됨
            <button className="ml-1 underline" onClick={() => set({ stiffness: 320, damping: 30, brand: "#3182F6" })}>
              초기화
            </button>
          </p>
        )}
      </div>
    </aside>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-black/60">{children}</div>;
}

function Physics() {
  const { p, set } = usePhysics();
  return (
    <div>
      <H>물리 페르소나</H>
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        {PERSONAS.map((x) => {
          const on = p.stiffness === x.stiffness && p.damping === x.damping;
          return (
            <button
              key={x.id}
              onClick={() => set({ stiffness: x.stiffness, damping: x.damping })}
              className={`rounded-lg border px-2 py-2 text-[13px] font-semibold leading-tight ${on ? "border-[var(--brand)] text-[var(--brand)]" : "border-black/10 text-black/70"}`}
            >
              {x.label}
            </button>
          );
        })}
      </div>
      <Slider label="Stiffness" value={p.stiffness} min={80} max={600} onChange={(v) => set({ stiffness: v })} />
      <Slider label="Damping" value={p.damping} min={6} max={60} onChange={(v) => set({ damping: v })} />
      <p className="mt-1 text-[13px] text-black/60">
        감쇠비 ζ = {(p.damping / (2 * Math.sqrt(p.stiffness))).toFixed(2)} {p.damping / (2 * Math.sqrt(p.stiffness)) < 1 ? "· 살짝 튕김" : "· 튕김 없음"}
      </p>
    </div>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="mb-2 block">
      <div className="mb-1 flex justify-between text-[13px]">
        <span className="text-black/70">{label}</span>
        <span className="font-mono font-semibold">{value}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
    </label>
  );
}
