"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  PERSONA_PHYSICS,
  SCREEN_KINDS,
  activeMotions,
  generateAppShell,
  generateRNAppShell,
  RN_SHELL_DEPENDENCIES,
  motionTabs,
  normalizeSpec,
  type AppSpec,
  type Persona,
  type ShellMotion,
} from "@/lib/generated/scaffold";
import { diagnoseLocally } from "@/lib/director/heuristic";
import { PROVIDERS, generateSpec, keyStore, listModels, type Provider } from "@/lib/director/llm";
import { SAMPLE_IDEA, SAMPLE_PRD, SAMPLE_STITCH_HTML } from "@/lib/director/samples";
import { looksLikeHtml, parseStitchHtml, summaryToPrompt, type StitchSummary } from "@/lib/director/stitch";
import { IMAGE_ACCEPT, SCREENSHOT_BRIEF, isImageFile, readScreenshot, type ScreenshotInput } from "@/lib/director/image";
import { PhysicsProvider, usePhysics } from "@/lib/physics";
import { CodeView } from "@/components/code-view";
import { ScaledPhone } from "@/components/scaled-phone";
import { ShellPreview } from "@/components/shell-preview";
import { TopBar } from "@/components/top-bar";
import { IDEA_HANDOFF_KEY } from "@/lib/handoff";
import { COPY_FAILED, copyText } from "@/lib/copy";
import { BUILT_IN, GOALS, TRY_IT } from "@/lib/goals";
import { PLAIN, plainName } from "@/lib/plain";
import { readTextFile, TEXT_ACCEPT } from "@/lib/director/textfile";

export default function Director() {
  // 메인에서 적은 아이디어가 있으면 그걸로 시작한다(한 번 읽고 지운다).
  const [seed] = useState(() => {
    const v = sessionStorage.getItem(IDEA_HANDOFF_KEY);
    sessionStorage.removeItem(IDEA_HANDOFF_KEY);
    return v?.trim() || null;
  });
  const [initial] = useState(() => diagnoseLocally(seed ?? SAMPLE_IDEA).spec);
  const ph = PERSONA_PHYSICS[initial.persona];
  return (
    <PhysicsProvider initial={{ stiffness: ph.stiffness, damping: ph.damping, brand: initial.brandColor }}>
      <Inner initial={initial} seed={seed} />
    </PhysicsProvider>
  );
}

type Result = { spec: AppSpec; source: Provider; model?: string; stitch?: StitchSummary; shot?: { name: string; colors: string[] } };

// 처음 온 사람에게 보이는 말. 영어 페르소나 이름과 수치는 개발자용 탭에 둔다.
const PERSONA_KO: Record<Persona, { title: string; short: string; feel: string }> = {
  crisp: { title: "또렷하고 믿음직한 느낌", short: "또렷하게", feel: "금융·업무 앱처럼 반응이 빠르고 흔들림이 적어요." },
  bouncy: { title: "통통 튀는 경쾌한 느낌", short: "통통 튀게", feel: "소셜·쇼핑 앱처럼 살짝 튕기며 재미있게 움직여요." },
  fluid: { title: "부드럽고 차분한 느낌", short: "부드럽게", feel: "콘텐츠·건강 앱처럼 천천히 미끄러지듯 움직여요." },
};

const KIND_KO: Record<string, string> = {
  dashboard: "요약 숫자 + 주요 버튼 + 목록",
  feed: "카드 목록",
  action: "고르고 밀어서 실행",
  profile: "내 정보·설정 메뉴",
};

/** 이 기법이 들어갈 화면이 앱에 없을 때 */
const missingScreen = (m: ShellMotion) => (m === "spring-toggle" || m === "expandable-tile" ? "이 앱에는 설정 화면이 없어요" : "이 앱에는 넣을 화면이 없어요");

const MOTIONS_BY_KIND: Record<string, string[]> = {
  dashboard: ["SliverHeader", "RollingNum", "SnapSheet", "SlideToPay", "HeroCard"],
  feed: ["SliverHeader", "HeroCard", "Skeleton"],
  action: ["SliverHeader", "SlideToPay"],
  profile: ["SliverHeader", "Pressable"],
};

function download(name: string, text: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

function Inner({ initial, seed }: { initial: AppSpec; seed: string | null }) {
  const { p, set } = usePhysics();
  const [text, setText] = useState(seed ?? SAMPLE_IDEA);
  const [fileName, setFileName] = useState<string | null>(null);
  const [shot, setShot] = useState<ScreenshotInput | null>(null);
  const [dragging, setDragging] = useState(false);
  const [provider, setProvider] = useState<Provider>("local");
  const [key, setKey] = useState("");
  const [model, setModel] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [busy, setBusy] = useState<"run" | "models" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result>({ spec: initial, source: "local" });
  const [run, setRun] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [phoneTab, setPhoneTab] = useState(0);
  const [tryIt, setTryIt] = useState<string | null>(null);
  const stageRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [fw, setFw] = useState<"flutter" | "react-native">("flutter");
  const rn = fw === "react-native";

  const isHtml = looksLikeHtml(text);
  const spec = result.spec;
  const specJson = useMemo(() => JSON.stringify(spec, null, 2), [spec]);
  const code = useMemo(() => (rn ? generateRNAppShell(spec) : generateAppShell(spec)), [spec, rn]);
  const outFile = rn ? "components/tactile/AppShell.tsx" : "lib/tactile/app_shell.dart";
  const shellFile = outFile.split("/").pop()!;

  function apply(next: Result) {
    const ph = PERSONA_PHYSICS[next.spec.persona];
    set({ stiffness: ph.stiffness, damping: ph.damping, brand: next.spec.brandColor });
    setResult(next);
    setRun((r) => r + 1);
  }

  /** 좁은 화면에서는 결과 폰이 입력 아래에 있으니, 만들고 나면 거기로 데려간다. */
  function showPhone() {
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    stageRef.current?.scrollIntoView({ block: "start" });
  }

  function switchProvider(next: Provider) {
    setProvider(next);
    setKey(keyStore.get(next));
    setModel(keyStore.getModel(next));
    setModels([]);
    setError(null);
  }

  async function loadModels() {
    setBusy("models");
    setError(null);
    try {
      const list = await listModels(provider, key.trim());
      setModels(list);
      if (!list.includes(model)) {
        setModel(list[0] ?? "");
        if (list[0]) keyStore.setModel(provider, list[0]);
      }
      if (!list.length) setError("이 키로 쓸 수 있는 텍스트 모델을 찾지 못했습니다.");
    } catch (e) {
      setError(`모델 목록을 불러오지 못했습니다: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  async function addImage(file: File | undefined | null) {
    if (!file) return;
    setError(null);
    try {
      setShot(await readScreenshot(file));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** 이미지면 캡처로, 글 파일이면 입력칸으로. 버튼·끌어 놓기가 모두 여기를 거친다. */
  async function addFile(file: File | undefined | null) {
    if (!file) return;
    if (file.type.startsWith("image/")) return addImage(file);
    setError(null);
    try {
      setText(await readTextFile(file));
      setFileName(file.name);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  /** 기법을 넣고 뺀다. 넣으면 폰을 그 기법이 있는 화면으로 옮기고 무엇을 해 볼지 알려 준다. */
  function toggleMotion(m: ShellMotion) {
    const adding = !spec.motions.includes(m);
    let motions = adding ? [...spec.motions, m] : spec.motions.filter((x) => x !== m);
    // 지우는 방법을 모두 빼면 되돌릴 것도 없으니 되돌리기도 함께 뺀다.
    if (!adding && !motions.includes("swipe-action-row") && !motions.includes("context-menu")) motions = motions.filter((x) => x !== "undo-snackbar");
    const next = normalizeSpec({ ...spec, motions });
    setResult({ ...result, spec: next });
    if (!adding) return setTryIt(null);
    const tabs = motionTabs(next, m);
    const at = tabs.includes(phoneTab) ? phoneTab : tabs[0];
    setPhoneTab(at);
    const swipe = next.motions.includes("swipe-action-row");
    const together = next.motions.length > motions.length ? " 지울 수 있어야 해서 밀어서 지우기도 함께 넣었어요." : "";
    setTryIt(TRY_IT[m].replace("{cta}", next.tabs[at].ctaLabel).replace("{delete}", swipe ? "왼쪽으로 쭉 밀어" : "꾹 눌러") + together);
  }

  /** 새로 만든 앱. 이미 고른 기법은 그대로 이어 간다. */
  function create(next: Result) {
    setPhoneTab(0);
    setTryIt(null);
    apply({ ...next, spec: normalizeSpec({ ...next.spec, motions: spec.motions }) });
    showPhone();
  }

  function fillExample(v: string) {
    setText(v);
    setFileName(null);
    setShot(null);
    setError(null);
    if (provider === "local") create({ spec: diagnoseLocally(looksLikeHtml(v) ? "" : v, looksLikeHtml(v) ? parseStitchHtml(v) : undefined).spec, source: "local", stitch: looksLikeHtml(v) ? parseStitchHtml(v) : undefined });
  }

  async function diagnose() {
    setError(null);
    const stitch = isHtml ? parseStitchHtml(text) : undefined;
    const shotInfo = shot ? { name: shot.name, colors: shot.colors } : undefined;
    if (provider === "local") {
      const spec = diagnoseLocally(isHtml ? "" : text, stitch).spec;
      // 키 없는 로컬 진단은 이미지에서 브랜드 색만 읽는다(구조는 텍스트·기본 탭). 화면 구성까지 읽으려면 BYOK 비전 모델.
      const fromShot = !stitch && shot?.colors[0];
      create({
        spec: fromShot
          ? normalizeSpec({
              ...spec,
              brandColor: fromShot,
              personaReason: `${spec.personaReason} 색은 화면 캡처에서 가져왔어요(${fromShot}). 화면 속 탭·글자까지 읽히려면 AI 엔진을 Gemini·OpenAI로 바꾸세요.`,
            })
          : spec,
        source: "local",
        stitch,
        shot: shotInfo,
      });
      return;
    }
    if (!key.trim() || !model) {
      setError("API 키를 넣고 [모델 불러오기]로 모델을 고르세요.");
      return;
    }
    setBusy("run");
    try {
      const brief = shot ? SCREENSHOT_BRIEF(stitch ? summaryToPrompt(stitch) : text) : stitch ? summaryToPrompt(stitch) : text.slice(0, 12000);
      const raw = await generateSpec(provider, key.trim(), model, brief, shot?.dataUrl);
      create({ spec: normalizeSpec(raw), source: provider, model, stitch, shot: shotInfo });
    } catch (e) {
      setError(`AI 진단 실패: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  function overridePersona(persona: Persona) {
    apply({ ...result, spec: normalizeSpec({ ...spec, persona, personaReason: "직접 고른 느낌이에요.", brandColor: spec.brandColor }) });
  }

  async function copy(k: string, t: string) {
    const ok = await copyText(t);
    if (!ok) k = `fail:${k}`;
    setCopied(k);
    setTimeout(() => setCopied((c) => (c === k ? null : c)), ok ? 1400 : 5000);
  }

  // 프로젝트가 없는 빈 폴더에서도, 슬래시 커맨드를 설치하지 않았어도 그대로 통하는 부탁문.
  const aiPrompt = `${rn ? "React Native(Expo)" : "Flutter"} 로 "${spec.appName}" 앱의 첫 화면을 만들어줘. 화면 코드는 직접 쓰지 말고 아래 명령으로 생성해.

1. 이 폴더에 ${rn ? "Expo" : "Flutter"} 프로젝트가 없으면 먼저 만든다 (${rn ? "`npx create-expo-app@latest . --template blank-typescript`" : "`flutter create .`"}).
2. 맨 아래 설계도를 \`.tactile/app-spec.json\` 으로 저장한다.
3. \`npx -y tactile-ui@latest scaffold --spec .tactile/app-spec.json --framework ${fw}\` 을 실행한다.
${
    rn
      ? `4. 없는 패키지를 설치한다: \`npx expo install ${RN_SHELL_DEPENDENCIES.join(" ")}\`
5. 진입 화면(App.tsx 또는 app/index.tsx)이 <TactileAppShell /> 을 그리게 한다.
6. \`npx tsc --noEmit\` 으로 확인하고, 실행하는 방법을 쉬운 말로 알려줘.`
      : `4. lib/main.dart 를 \`void main() => runApp(const TactileAppShell());\` 로 연결한다.
5. \`flutter analyze\` 로 확인하고, 실행하는 방법을 쉬운 말로 알려줘.`
  }

\`\`\`json
${specJson}
\`\`\``;

  const used = activeMotions(spec);

  return (
    <div className="flex h-screen flex-col bg-[#F7F8FA] text-[#191F28]" style={{ ["--brand" as string]: p.brand }}>
      <TopBar active="director" />
      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:overflow-hidden lg:grid-cols-[300px_minmax(0,1fr)_360px] xl:grid-cols-[340px_minmax(0,1fr)_400px]">
        {/* ───── 입력 ───── */}
        <aside
          onDragOver={(e) => {
            if ([...e.dataTransfer.items].some((i) => i.kind === "file")) {
              e.preventDefault();
              setDragging(true);
            }
          }}
          onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
          onDrop={(e) => {
            const f = e.dataTransfer.files[0];
            if (!f) return;
            e.preventDefault(); // 막지 않으면 브라우저가 그 파일을 열면서 화면을 떠난다
            setDragging(false);
            addFile(f);
          }}
          className={`relative flex min-h-0 flex-col gap-4 border-b border-black/[.06] bg-white p-4 text-[13.5px] lg:overflow-y-auto lg:border-b-0 lg:border-r ${dragging ? "outline-dashed outline-2 -outline-offset-8 outline-[var(--brand)]" : ""}`}
        >
          <div>
            <StepHead n={1} title="만들고 싶은 앱 적기" as="h1" />
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-black/50">
              {text === SAMPLE_IDEA ? "지금은 예시가 들어 있어요. 내 아이디어로 바꿔 적어 보세요." : "몇 줄이면 충분해요. 다 적었으면 [앱 만들기]를 누르세요."}
            </p>
          </div>

          <div>
            <div className="mb-1.5 empty:hidden [&>span:empty]:hidden">
              <span className="text-[11.5px] text-black/45">{isHtml ? "HTML 시안을 읽었어요" : fileName ? `📄 ${fileName}` : ""}</span>
            </div>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setFileName(null);
              }}
              onPaste={(e) => {
                const f = [...e.clipboardData.files].find(isImageFile);
                if (f) {
                  e.preventDefault();
                  addImage(f);
                }
              }}
              onFocus={(e) => {
                if (text === SAMPLE_IDEA) e.currentTarget.select(); // 예시를 지우지 않고 바로 덮어쓰게
              }}
              aria-label="만들고 싶은 앱"
              spellCheck={false}
              className="h-40 w-full resize-none rounded-xl border border-black/10 p-3 text-[13.5px] leading-relaxed outline-none focus:border-[var(--brand)]"
              placeholder="어떤 앱을 만들고 싶으세요? 몇 줄로 적거나, 기획서·화면 캡처를 붙여 넣어도 돼요."
            />
            <div className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
              <label className="cursor-pointer rounded-lg border border-black/10 px-2.5 py-1.5 font-medium hover:bg-black/[.02]">
                📄 기획서 파일
                <input
                  type="file"
                  accept={TEXT_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    addFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <label className="cursor-pointer rounded-lg border border-black/10 px-2.5 py-1.5 font-medium hover:bg-black/[.02]">
                🖼 화면 캡처
                <input
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  onChange={(e) => {
                    addImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {shot && (
            <div className="flex gap-3 rounded-xl border border-black/[.08] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안의 data URL 미리보기 */}
              <img src={shot.dataUrl} alt="넣은 스크린샷" className="h-24 w-auto max-w-[96px] shrink-0 rounded-lg border border-black/[.06] object-contain" />
              <div className="min-w-0 flex-1 text-[12px]">
                <div className="flex items-start justify-between gap-2">
                  <span className="truncate font-semibold">{shot.name}</span>
                  <button onClick={() => setShot(null)} aria-label="스크린샷 빼기" className="shrink-0 text-black/40 hover:text-black/70">
                    ✕
                  </button>
                </div>
                <div className="text-black/45">
                  {shot.width}×{shot.height} · 브라우저 안에서만 처리
                </div>
                <div className="mt-1.5 flex gap-1" aria-label="이미지에서 찾은 색">
                  {shot.colors.map((c) => (
                    <span key={c} title={c} className="size-5 rounded-md border border-black/10" style={{ background: c }} />
                  ))}
                  {!shot.colors.length && <span className="text-black/40">뚜렷한 브랜드 색 없음</span>}
                </div>
                <p className="mt-1.5 leading-snug text-black/50">
                  {provider === "local" ? text.trim()
                      ? "캡처에서는 색만 가져와요."
                      : "캡처에서는 색만 가져와요. 어떤 앱인지 위에 한 줄 적어 주세요." : "이미지와 위 텍스트를 함께 비전 모델로 보냅니다."}
                </p>
              </div>
            </div>
          )}

          <button
            onClick={diagnose}
            disabled={busy !== null || (!text.trim() && !shot)}
            className="rounded-xl py-3 text-[14px] font-bold text-white disabled:opacity-50"
            style={{ background: "var(--brand)" }}
          >
            {busy === "run" ? "AI가 앱을 만드는 중…" : "앱 만들기 →"}
          </button>
          {error && <p className="rounded-lg bg-[#FFF0F0] p-2.5 text-[12.5px] text-[#D92D20]">{error}</p>}
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <span className="w-full text-black/45">예시로 바로 만들어 보기</span>
            {[
            ["중고거래 아이디어", SAMPLE_IDEA],
            ["독서 앱 기획서", SAMPLE_PRD],
            ["여행 앱 시안(HTML)", SAMPLE_STITCH_HTML],
              ].map(([label, v]) => (
            <button
              key={label}
              onClick={() => fillExample(v)}
              className="rounded-lg bg-black/[.04] px-2.5 py-1.5 text-black/65 hover:bg-black/[.07]"
            >
              {label}
            </button>
              ))}
          </div>

          <details open={provider !== "local"} className="group rounded-xl border border-black/[.07] px-3 py-2.5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-[12.5px] [&::-webkit-details-marker]:hidden">
              <span>
                <b>AI 엔진</b> <span className="text-black/45">· 지금: {PROVIDERS[provider].label.split(" (")[0]}</span>
              </span>
              <span className="text-black/40 group-open:hidden">바꾸기</span>
            </summary>
            <p className="mt-2 text-[11.5px] leading-relaxed text-black/45">처음이면 기본 진단 그대로 두세요. 내 API 키가 있으면 Gemini·OpenAI가 글과 캡처를 더 정확히 읽어요.</p>
            <div className="mt-1">
            <div className="space-y-1">
              {(Object.keys(PROVIDERS) as Provider[]).map((k) => (
                <label key={k} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-black/[.02]">
                  <input type="radio" name="provider" checked={provider === k} onChange={() => switchProvider(k)} className="accent-[var(--brand)]" />
                  {PROVIDERS[k].label}
                </label>
              ))}
            </div>
            {provider !== "local" && (
              <div className="mt-2 space-y-2 rounded-xl bg-black/[.03] p-3">
                <div className="flex gap-1.5">
                  <input
                    type="password"
                    autoComplete="off"
                    value={key}
                    onChange={(e) => {
                      setKey(e.target.value);
                      keyStore.set(provider, e.target.value.trim());
                    }}
                    placeholder={`API 키 (${PROVIDERS[provider].keyHint})`}
                    className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2.5 py-1.5 font-mono text-[12px] outline-none focus:border-[var(--brand)]"
                  />
                  {key && (
                    <button
                      onClick={() => {
                        setKey("");
                        keyStore.set(provider, "");
                        setModels([]);
                      }}
                      className="rounded-lg px-2 text-[12px] text-black/50 hover:bg-black/5"
                    >
                      지우기
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <select
                    value={model}
                    onChange={(e) => {
                      setModel(e.target.value);
                      keyStore.setModel(provider, e.target.value);
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2 py-1.5 text-[12px]"
                  >
                    {!models.length && <option value={model}>{model || "모델을 불러오세요"}</option>}
                    {models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={loadModels}
                    disabled={!key.trim() || busy !== null}
                    className="rounded-lg border border-black/10 bg-white px-2.5 text-[12px] font-medium disabled:opacity-40"
                  >
                    {busy === "models" ? "불러오는 중…" : "모델 불러오기"}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-black/45">
                  키는 이 브라우저의 localStorage에만 저장되고 {provider === "gemini" ? "Google" : "OpenAI"} API로 직접 전송됩니다. Tactile에는 서버가 없어 키가 거치지 않습니다. 요금은 본인 계정에 청구됩니다.{" "}
                  <a href={PROVIDERS[provider].keyUrl} target="_blank" rel="noreferrer" className="underline">
                    키 발급
                  </a>
                </p>
              </div>
            )}
            </div>
          </details>

        </aside>

        {/* ───── 스테이지 ───── */}
        <main ref={stageRef} className="relative flex h-[780px] min-w-0 flex-col items-center lg:h-auto">
          <div className="flex max-w-full items-center gap-2 whitespace-nowrap px-4 pt-4 text-[13px]">
            <span className="truncate font-semibold">{spec.appName}</span>
            <span className="text-black/20">|</span>
            <span className="text-black/55">{PERSONA_KO[spec.persona].title}</span>
            <span className="inline-block size-3 rounded-full" style={{ background: spec.brandColor }} />
          </div>
          <ScaledPhone>
            <ShellPreview key={run} spec={spec} tab={phoneTab} onTab={setPhoneTab} />
          </ScaledPhone>
          <p aria-live="polite" className={`mx-4 mb-4 rounded-full px-4 py-2 text-center text-[13px] ${tryIt ? "bg-[#191F28] font-semibold text-white" : "text-black/45"}`}>
            {tryIt ? `👆 넣었어요! ${tryIt}` : "진짜 앱처럼 눌러 보세요. 아래 탭과 버튼이 모두 움직여요."}
          </p>
        </main>

        {/* ───── 고르기 · 가져가기 ───── */}
        <aside className="flex min-h-0 flex-col border-t border-black/[.06] bg-white lg:border-l lg:border-t-0">
          <div className="min-h-0 flex-1 lg:overflow-y-auto">
            {!showCode && (
              <div className="space-y-6 p-5 text-[13.5px]">
                <div>
                  <StepHead n={2} title="넣고 싶은 움직임 고르기" />
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-black/50">누르면 폰 속 내 앱에 바로 들어가요. 다시 누르면 빠져요.</p>
                </div>

                {GOALS.map((g) => (
                  <section key={g.want}>
                    <h3 className="mb-2 text-[13px] font-bold">{g.want}</h3>
                    <div className="space-y-1.5">
                      {g.motions.map((m) => {
                        const ok = motionTabs(spec, m).length > 0;
                        const picked = ok && spec.motions.includes(m);
                        return (
                          <button
                            key={m}
                            onClick={() => toggleMotion(m)}
                            disabled={!ok}
                            aria-pressed={picked}
                            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-45 ${picked ? "border-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_6%,white)]" : "border-black/[.09] enabled:hover:bg-black/[.02]"}`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{plainName(m)}</span>
                              <span className="mt-0.5 block text-[12px] leading-snug text-black/50">{ok ? PLAIN[m].line : missingScreen(m)}</span>
                            </span>
                            <span
                              aria-hidden
                              className={`grid size-6 shrink-0 place-items-center rounded-full text-[14px] font-bold ${picked ? "bg-[var(--brand)] text-white" : "bg-black/[.05] text-black/45"}`}
                            >
                              {picked ? "✓" : "+"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}

                <section>
                  <h3 className="mb-2 text-[13px] font-bold">전체 느낌 바꾸기</h3>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(Object.keys(PERSONA_PHYSICS) as Persona[]).map((x) => (
                      <button
                        key={x}
                        onClick={() => overridePersona(x)}
                        aria-pressed={spec.persona === x}
                        className={`rounded-xl border px-2 py-2.5 text-center text-[12.5px] font-semibold leading-tight ${spec.persona === x ? "border-[var(--brand)] text-[var(--brand)]" : "border-black/[.09] text-black/60 hover:bg-black/[.02]"}`}
                      >
                        {PERSONA_KO[x].short}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[12px] text-black/45">{PERSONA_KO[spec.persona].feel}</p>
                </section>

                <p className="rounded-xl bg-black/[.03] p-3 text-[12px] leading-relaxed text-black/55">
                  <b className="text-black/75">이미 들어 있어요</b> {BUILT_IN.map(plainName).join(" · ")}
                  <Link href="/explore" className="mt-1.5 block font-semibold text-[var(--brand)]">
                    다른 움직임 더 구경하기 →
                  </Link>
                </p>

                <details className="group rounded-xl border border-black/[.07] px-3 py-2.5">
                  <summary className="flex cursor-pointer list-none justify-between text-[12.5px] font-semibold [&::-webkit-details-marker]:hidden">
                    왜 이렇게 만들었나요? <span className="text-black/40 transition-transform group-open:rotate-180">⌄</span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    <p className="leading-relaxed text-black/65">
                      <b>{PERSONA_KO[spec.persona].title}</b> {spec.personaReason}
                    </p>
                    <ul className="space-y-1 text-[12.5px]">
                      {spec.tabs.map((t, i) => (
                        <li key={i}>
                          <b>{t.label}</b> <span className="text-black/50">{KIND_KO[t.kind]}</span>
                        </li>
                      ))}
                    </ul>
                    {result.shot && (
                      <div>
                        <div className="mb-2 text-[12.5px] font-bold">화면 캡처에서 읽은 것</div>
                        <dl className="space-y-1 text-[12.5px]">
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/45">파일</dt><dd className="truncate">{result.shot.name}</dd></div>
                          <div className="flex items-center gap-2"><dt className="w-16 shrink-0 text-black/45">색</dt><dd className="flex gap-1">{result.shot.colors.map((c) => <span key={c} title={c} className="size-4 rounded border border-black/10" style={{ background: c }} />)}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/45">구성</dt><dd>{result.source === "local" ? "색만 반영 (기본 진단)" : "탭·문구·색 (AI가 화면을 읽음)"}</dd></div>
                        </dl>
                      </div>
                    )}
                    {result.stitch && (
                      <div>
                        <div className="mb-2 text-[12.5px] font-bold">HTML 시안에서 읽은 것</div>
                        <dl className="space-y-1 text-[12.5px]">
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/45">내비</dt><dd>{result.stitch.navItems.join(" · ") || "—"}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/45">색</dt><dd className="font-mono">{[result.stitch.primary, ...result.stitch.colors].filter(Boolean).slice(0, 4).join(" ") || "—"}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/45">제목</dt><dd>{result.stitch.headings.slice(0, 5).join(" · ") || "—"}</dd></div>
                        </dl>
                      </div>
                    )}
                    <p className="text-[11.5px] text-black/40">
                      만든 방법: {result.source === "local" ? "기본 진단" : `${PROVIDERS[result.source].label.split(" (")[0]} ${result.model ?? ""}`}
                    </p>
                  </div>
                </details>
              </div>
            )}
            {showCode && (
              <div className="space-y-2 p-3">
                <button onClick={() => setShowCode(false)} className="px-1 py-1 text-[12.5px] font-semibold text-black/55 hover:text-black">
                  ← 움직임 고르기로 돌아가기
                </button>
                <div className="flex gap-2">
                  <button onClick={() => download("app-spec.json", specJson)} className="flex-1 rounded-xl border border-black/10 py-2 text-[12.5px] font-semibold hover:bg-black/[.02]">
                    app-spec.json 받기
                  </button>
                  <button onClick={() => download(shellFile, code, "text/plain")} className="flex-1 rounded-xl border border-black/10 py-2 text-[12.5px] font-semibold hover:bg-black/[.02]">
                    {shellFile} 받기
                  </button>
                </div>
                <button
                  onClick={() => copy("cli", "npx tactile-ui@latest init\nnpx tactile-ui@latest scaffold --spec app-spec.json")}
                  className="w-full rounded-xl bg-black/[.04] py-2 text-left font-mono text-[11.5px] leading-relaxed text-black/65"
                >
                  <span className="block px-3">{copied === "cli" ? "복사됨 ✓" : copied === "fail:cli" ? COPY_FAILED : "$ npx tactile-ui@latest init"}</span>
                  <span className="block px-3">$ npx tactile-ui@latest scaffold --spec app-spec.json</span>
                </button>
                <details className="rounded-xl border border-black/[.06] px-3 py-2 text-[12px]">
                  <summary className="cursor-pointer font-semibold">설계도(app-spec.json) · 탭별 모션</summary>
                  <ul className="mt-2 space-y-1">
                    {spec.tabs.map((t, i) => (
                      <li key={i}>
                        <b>{t.label}</b> <span className="font-mono text-black/45">{t.kind}</span> — {SCREEN_KINDS[t.kind]} · <span className="font-mono">{MOTIONS_BY_KIND[t.kind].join(", ")}</span>
                      </li>
                    ))}
                    {used.length > 0 && (
                      <li>
                        <b>추가</b> <span className="font-mono">{used.join(", ")}</span>
                      </li>
                    )}
                  </ul>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-[#fafbfc] p-3 font-mono text-[11px] leading-relaxed">{specJson}</pre>
                </details>
                <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-black/40">{outFile}</span>
                  <div className="flex rounded-lg bg-black/[.04] p-0.5 text-[11.5px] font-semibold" role="radiogroup" aria-label="프레임워크">
                    {([
                      ["flutter", "Flutter"],
                      ["react-native", "React Native"],
                    ] as const).map(([k, label]) => (
                      <button key={k} role="radio" aria-checked={fw === k} onClick={() => setFw(k)} className={`rounded-md px-2 py-1 ${fw === k ? "bg-white shadow-sm" : "text-black/45"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {rn && (
                  <p className="mb-2 rounded-lg bg-black/[.03] px-3 py-2 text-[11.5px] leading-relaxed text-black/55">
                    Expo SDK 52+ · 같은 폴더의 Tactile 템플릿만 씁니다. <code className="font-mono">npx expo install {RN_SHELL_DEPENDENCIES.join(" ")}</code>
                  </p>
                )}
                <CodeView code={code} lang={rn ? "tsx" : "dart"} />
                </div>
              </div>
            )}
          </div>

          <div className="sticky bottom-0 shrink-0 space-y-2.5 border-t border-black/[.06] bg-white p-4">
            {tryIt && (
              <button onClick={showPhone} className="flex w-full items-center justify-between gap-3 rounded-xl bg-[var(--brand)]/10 px-3.5 py-2.5 text-left text-[13px] font-semibold lg:hidden">
                <span>넣었어요! 폰에서 해 보기</span>
                <span aria-hidden>↑</span>
              </button>
            )}
            <StepHead n={3} title="내 앱으로 가져가기" />
            <button onClick={() => copy("ai", aiPrompt)} className="w-full rounded-xl bg-[#191F28] py-3 text-[14px] font-bold text-white hover:bg-black">
              {copied === "ai" ? "복사했어요 ✓ 이제 AI 도구에 붙여 넣으세요" : `AI에게 줄 부탁문 복사${used.length ? ` · 움직임 ${used.length}개 포함` : ""}`}
            </button>
            {copied === "fail:ai" ? (
              <p className="text-center text-[12px] font-semibold text-[#D92D20]">{COPY_FAILED}</p>
            ) : (
              <p className="text-[12px] leading-relaxed text-black/55">
                Cursor·Claude Code 같은 AI 코딩 도구에서 <b>빈 폴더를 열고 붙여 넣으면</b>, AI가 지금 보는 앱을 진짜 앱 프로젝트로 만들어요.
              </p>
            )}
            <button onClick={() => setShowCode((v) => !v)} className="text-[12px] font-medium text-black/45 underline underline-offset-2 hover:text-black/70">
              {showCode ? "움직임 고르기" : "개발자라면: 코드 직접 보기"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StepHead({ n, title, as: Tag = "h2" }: { n: number; title: string; as?: "h1" | "h2" }) {
  return (
    <Tag className="flex items-center gap-2 text-[16px] font-bold">
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-[13px] text-white">
        {n}
      </span>
      {title}
    </Tag>
  );
}
