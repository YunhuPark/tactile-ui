"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  LOOK_IDS,
  PERSONA_PHYSICS,
  SCREEN_KINDS,
  activeMotions,
  generateAppShell,
  generateRNAppShell,
  RN_SHELL_DEPENDENCIES,
  motionTabs,
  normalizeSpec,
  type AppSpec,
  type Look,
  type Persona,
  type ShellMotion,
} from "@/lib/generated/scaffold";
import { diagnoseLocally } from "@/lib/director/heuristic";
import { PROVIDERS, generateSpec, keyStore, listModels, type Provider } from "@/lib/director/llm";
import { SAMPLE_IDEA } from "@/lib/director/samples";
import { looksLikeHtml, parseStitchHtml, summaryToPrompt, type StitchSummary } from "@/lib/director/stitch";
import { IMAGE_ACCEPT, SCREENSHOT_BRIEF, isImageFile, readScreenshot, type ScreenshotInput } from "@/lib/director/image";
import { PhysicsProvider, usePhysics } from "@/lib/physics";
import { CodeView } from "@/components/code-view";
import { ScaledPhone } from "@/components/scaled-phone";
import { ShellPreview } from "@/components/shell-preview";
import { TopBar } from "@/components/top-bar";
import { DRAFT_KEY, IDEA_HANDOFF_KEY, MOTION_HANDOFF_KEY } from "@/lib/handoff";
import { COPY_FAILED, copyText } from "@/lib/copy";
import { GOALS, TRY_IT } from "@/lib/goals";
import { PLAIN, plainName } from "@/lib/plain";
import { readTextFile, TEXT_ACCEPT } from "@/lib/director/textfile";

/**
 * 다른 화면에 갔다 와도 Next 가 이 화면을 숨긴 채 살려 둔다. 그래서 다시 보일 때마다
 * 새로 들고 온 아이디어나 움직임이 있는지 확인하고, 있으면 처음부터 다시 연다.
 */
export default function Director() {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => {
    if (sessionStorage.getItem(IDEA_HANDOFF_KEY) || sessionStorage.getItem(MOTION_HANDOFF_KEY)) queueMicrotask(() => setVisit((v) => v + 1));
  }, []);
  return <Start key={visit} />;
}

function Start() {
  // 메인에서 적은 아이디어가 있으면 그걸로 시작한다(한 번 읽고 지운다).
  const [seed] = useState(() => {
    const v = sessionStorage.getItem(IDEA_HANDOFF_KEY);
    sessionStorage.removeItem(IDEA_HANDOFF_KEY);
    return v?.trim() || null;
  });
  // 예시 보기에서 [이 움직임을 내 앱에 넣어 보기]로 왔으면 그 움직임이 든 채로 시작한다.
  const [motion] = useState(() => {
    const v = sessionStorage.getItem(MOTION_HANDOFF_KEY);
    sessionStorage.removeItem(MOTION_HANDOFF_KEY);
    return v;
  });
  // 새 아이디어를 들고 오지 않았으면 이 탭에서 만들던 앱을 이어서 연다.
  const [draft] = useState(() => (seed ? null : readDraft()));
  const [initial] = useState(() => {
    const spec = draft?.spec ?? diagnoseLocally(seed ?? SAMPLE_IDEA).spec;
    return motion ? normalizeSpec({ ...spec, motions: [...spec.motions.filter((m) => m !== motion), motion] }) : spec;
  });
  const ph = PERSONA_PHYSICS[initial.persona];
  return (
    <PhysicsProvider initial={{ stiffness: ph.stiffness, damping: ph.damping, brand: initial.brandColor }}>
      <Inner initial={initial} seed={seed} draftText={draft?.text} arrived={!!seed || !!motion} />
    </PhysicsProvider>
  );
}

function readDraft(): { text: string; spec: AppSpec } | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
    return d && typeof d.text === "string" && d.spec ? { text: d.text, spec: normalizeSpec(d.spec) } : null;
  } catch {
    return null; // 저장된 값이 깨졌으면 예시부터
  }
}

/** domain: 기본 진단이 알아챈 분야. made: 이번에 [앱 만들기]로 만든 결과인지 */
type Result = { spec: AppSpec; source: Provider; model?: string; stitch?: StitchSummary; shot?: { name: string; colors: string[] }; domain?: string; made?: boolean };

/** 눌러 보면 바로 서로 다른 앱이 나오는 예시 */
const EXAMPLES = ["승부예측 앱", "반려견 산책 기록 앱", "미용실 예약 앱", "독서 기록 앱"];

// 처음 온 사람에게 보이는 말. 영어 페르소나 이름과 수치는 개발자용 탭에 둔다.
const LOOK_KO: Record<Look, string> = { card: "흰 카드", photo: "큰 사진", bold: "진한 색" };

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

const tryText = (spec: AppSpec, m: ShellMotion, at: number) =>
  TRY_IT[m].replace("{cta}", spec.tabs[at].ctaLabel).replace("{delete}", spec.motions.includes("swipe-action-row") ? "왼쪽으로 쭉 밀어" : "꾹 눌러");

function Inner({ initial, seed, draftText, arrived }: { initial: AppSpec; seed: string | null; draftText?: string; arrived: boolean }) {
  const { p, set } = usePhysics();
  const [text, setText] = useState(seed ?? draftText ?? SAMPLE_IDEA);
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
  const [own, setOwn] = useState<ShellMotion[]>([]); // 직접 넣은 기법. 새 앱을 만들어도 이어 간다.
  const [aiOpen, setAiOpen] = useState(false);
  const first = arrived ? initial.motions.at(-1) : undefined;
  const [phoneTab, setPhoneTab] = useState(() => (first ? (motionTabs(initial, first)[0] ?? 0) : 0));
  const [tryIt, setTryIt] = useState<string | null>(() => (first && motionTabs(initial, first).length ? tryText(initial, first, motionTabs(initial, first)[0]) : null));
  const stageRef = useRef<HTMLElement>(null);
  // 아이디어나 움직임을 들고 온 사람에게는 결과 폰부터 보여 준다(좁은 화면).
  useEffect(() => {
    if (!arrived || window.matchMedia("(min-width: 1024px)").matches) return;
    const id = requestAnimationFrame(() => stageRef.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(id);
  }, [arrived]);
  const [copied, setCopied] = useState<string | null>(null);
  const [taken, setTaken] = useState(false); // 한 번이라도 부탁문을 복사했는지. 다음에 할 일을 남겨 둔다.
  const [fw, setFw] = useState<"flutter" | "react-native">("flutter");
  const rn = fw === "react-native";

  const isHtml = looksLikeHtml(text);
  const spec = result.spec;
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ text, spec }));
    } catch {
      // 저장 공간이 막혀 있어도 만드는 데는 지장이 없다
    }
  }, [text, spec]);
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
    setOwn((x) => (adding ? [...x, m] : x.filter((y) => y !== m)));
    let motions = adding ? [...spec.motions, m] : spec.motions.filter((x) => x !== m);
    // 지우는 방법을 모두 빼면 되돌릴 것도 없으니 되돌리기도 함께 뺀다.
    if (!adding && !motions.includes("swipe-action-row") && !motions.includes("context-menu")) motions = motions.filter((x) => x !== "undo-snackbar");
    const next = normalizeSpec({ ...spec, motions });
    setResult({ ...result, spec: next });
    if (!adding) return setTryIt(null);
    const tabs = motionTabs(next, m);
    const at = tabs.includes(phoneTab) ? phoneTab : tabs[0];
    setPhoneTab(at);
    const together = next.motions.length > motions.length ? " 지울 수 있어야 해서 밀어서 지우기도 함께 넣었어요." : "";
    setTryIt(tryText(next, m, at) + together);
  }

  /** 새로 만든 앱. 그 앱에 어울리는 기법에, 직접 고른 기법을 더한다. */
  function create(next: Result) {
    setPhoneTab(0);
    setTryIt(null);
    apply({ ...next, made: true, spec: normalizeSpec({ ...next.spec, motions: [...new Set([...next.spec.motions, ...own])] }) });
    showPhone();
  }

  function tryExample(v: string) {
    setText(v);
    setFileName(null);
    setShot(null);
    setError(null);
    const d = diagnoseLocally(v);
    create({ spec: d.spec, source: "local", domain: d.domain });
  }

  async function diagnose() {
    setError(null);
    const stitch = isHtml ? parseStitchHtml(text) : undefined;
    const shotInfo = shot ? { name: shot.name, colors: shot.colors } : undefined;
    if (provider === "local") {
      const d = diagnoseLocally(isHtml ? "" : text, stitch);
      const spec = d.spec;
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
        domain: d.domain,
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
      // 분야는 글 속 낱말로 알아챈다(첫 탭이 그 분야 화면이 된다). AI 가 frame 을 직접 적었다면 그것을 쓴다.
      const frame = diagnoseLocally(isHtml ? "" : text, stitch).domain;
      create({ spec: normalizeSpec({ frame, ...(raw && typeof raw === "object" ? raw : {}) }), source: provider, model, stitch, shot: shotInfo });
    } catch (e) {
      setError(`AI 진단 실패: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  function overrideLook(look: Look) {
    apply({ ...result, spec: normalizeSpec({ ...spec, look }) });
  }

  function overridePersona(persona: Persona) {
    apply({ ...result, spec: normalizeSpec({ ...spec, persona, personaReason: "직접 고른 느낌이에요.", brandColor: spec.brandColor }) });
  }

  async function copy(k: string, t: string) {
    const ok = await copyText(t);
    if (!ok) k = `fail:${k}`;
    setCopied(k);
    if (k === "ai") setTaken(true);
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
  const codeToggle = (
    <button onClick={() => setShowCode((v) => !v)} className="h-10 text-[14px] font-medium text-black/70 underline underline-offset-2 hover:text-black/80">
      {showCode ? "← 돌아가기" : "코드 보기"}
    </button>
  );

  return (
    <div className="flex h-screen flex-col bg-[#F7F8FA] text-[#191F28]" style={{ ["--brand" as string]: "#1B64DA" }}>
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
          className={`relative flex min-h-0 flex-col gap-4 border-b border-black/[.06] bg-white p-4 text-[14px] lg:overflow-y-auto lg:border-b-0 lg:border-r ${dragging ? "outline-dashed outline-2 -outline-offset-8 outline-[var(--brand)]" : ""}`}
        >
          <div>
            <h1 className="mb-3 text-[18px] font-bold">어떤 앱인가요?</h1>
            {(isHtml || fileName) && <p className="mb-1.5 text-[13px] text-black/60">{isHtml ? "HTML 시안을 읽었어요" : `📄 ${fileName}`}</p>}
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
              className="h-32 w-full resize-none rounded-xl border border-black/15 p-3 text-[16px] lg:text-[15px] leading-relaxed outline-none focus:border-[var(--brand)]"
              placeholder="예: 동네 중고거래 앱"
            />
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label="예시">
              {EXAMPLES.map((v) => (
                <button key={v} onClick={() => tryExample(v)} className={chip(text === v)}>
                  {v.replace(/ 앱$/, "")}
                </button>
              ))}
            </div>
            <label className="mt-1 inline-flex h-10 cursor-pointer items-center rounded-lg px-2 text-[14px] font-medium text-black/70 hover:bg-black/[.04]">
              📎 기획서 · 화면 캡처 넣기
              <input
                type="file"
                accept={`${TEXT_ACCEPT},${IMAGE_ACCEPT}`}
                className="hidden"
                onChange={(e) => {
                  addFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {shot && (
            <div className="flex gap-3 rounded-xl border border-black/[.08] p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안의 data URL 미리보기 */}
              <img src={shot.dataUrl} alt="넣은 스크린샷" className="h-24 w-auto max-w-[96px] shrink-0 rounded-lg border border-black/[.06] object-contain" />
              <div className="min-w-0 flex-1 text-[13px]">
                <div className="flex items-start justify-between gap-2">
                  <span className="truncate font-semibold">{shot.name}</span>
                  <button onClick={() => setShot(null)} aria-label="스크린샷 빼기" className="shrink-0 text-black/60 hover:text-black/70">
                    ✕
                  </button>
                </div>
                <div className="text-black/60">
                  {shot.width}×{shot.height} · 브라우저 안에서만 처리
                </div>
                <div className="mt-1.5 flex gap-1" aria-label="이미지에서 찾은 색">
                  {shot.colors.map((c) => (
                    <span key={c} title={c} className="size-5 rounded-md border border-black/10" style={{ background: c }} />
                  ))}
                  {!shot.colors.length && <span className="text-black/60">뚜렷한 브랜드 색 없음</span>}
                </div>
                <p className="mt-1.5 leading-snug text-black/60">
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
            className="h-13 rounded-xl text-[16px] font-bold text-white disabled:opacity-50"
            style={{ background: "var(--brand)" }}
          >
            {busy === "run" ? "AI가 앱을 만드는 중…" : "앱 만들기 →"}
          </button>
          {error && <p className="rounded-lg bg-[#FFF0F0] p-2.5 text-[13px] text-[#D92D20]">{error}</p>}
          {result.made && (
            <div aria-live="polite" className="rounded-xl bg-black/[.03] p-3 text-[14px] leading-relaxed">
              <div className="flex items-center gap-2 font-semibold">
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: spec.brandColor }} />
                {result.source === "local" && <span className="rounded-md bg-black/[.08] px-1.5 py-0.5 text-[12px] font-bold text-black/60">예시</span>}
                {result.source !== "local" ? "AI가 글을 읽고 만들었어요" : result.domain ? `${result.domain} 예시로 채웠어요` : "기본 예시로 채웠어요"}
                <span className="font-normal text-black/50">· {PERSONA_KO[spec.persona].short}</span>
              </div>
              {result.source === "local" && !result.stitch && (
                <p className="mt-1 text-[13px] text-black/60">
                  {result.domain ? "글 속 낱말로 분야만 골랐어요. 내 글 그대로 만들려면 " : "어떤 분야인지 알아듣지 못했어요. 내 글 그대로 만들려면 "}
                  <button onClick={() => setAiOpen(true)} className="font-semibold text-[var(--brand)] underline underline-offset-2">
                    AI 엔진
                  </button>
                  을 켜세요.
                </p>
              )}
            </div>
          )}
          <details open={provider !== "local" || aiOpen} onToggle={(e) => setAiOpen(e.currentTarget.open)}>
            <summary className="flex h-10 cursor-pointer list-none items-center px-2 text-[14px] font-medium text-black/60 [&::-webkit-details-marker]:hidden">AI 엔진 바꾸기</summary>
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
                      className="rounded-lg px-2 text-[13px] text-black/60 hover:bg-black/5"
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
                    className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-2 py-1.5 text-[13px]"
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
                    className="rounded-lg border border-black/10 bg-white px-2.5 text-[13px] font-medium disabled:opacity-40"
                  >
                    {busy === "models" ? "불러오는 중…" : "모델 불러오기"}
                  </button>
                </div>
                <p className="text-[13px] leading-relaxed text-black/60">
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
        {/* 앱의 색은 폰 안에만. 바깥 버튼과 글자는 앱 색이 무엇이든 읽혀야 한다. */}
        <main ref={stageRef} className="relative flex h-[780px] min-w-0 flex-col items-center lg:h-auto" style={{ ["--brand" as string]: p.brand }}>
          <ScaledPhone>
            <ShellPreview key={run} spec={spec} tab={phoneTab} onTab={setPhoneTab} frame={spec.frame} />
          </ScaledPhone>
          <p aria-live="polite" className={`mx-4 mb-5 rounded-2xl px-4 py-2.5 text-center text-[15px] font-semibold ${tryIt ? "bg-[#191F28] text-white" : "invisible"}`}>
            {tryIt && `👆 ${tryIt}`}
          </p>
        </main>

        {/* ───── 고르기 · 가져가기 ───── */}
        <aside className="flex min-h-0 flex-col border-t border-black/[.06] bg-white lg:border-l lg:border-t-0">
          <div className="min-h-0 flex-1 lg:overflow-y-auto">
            {!showCode && (
              <div className="space-y-6 p-5">
                <h2 className="text-[18px] font-bold">움직임 넣기</h2>
                {GOALS.map((g) => {
                  const usable = g.motions.filter((m) => motionTabs(spec, m).length > 0);
                  if (!usable.length) return null;
                  return (
                    <section key={g.want}>
                      <h3 className="mb-2 text-[14px] font-semibold text-black/60">{g.want}</h3>
                      <div className="flex flex-wrap gap-2">
                        {usable.map((m) => {
                          const picked = spec.motions.includes(m);
                          return (
                            <button key={m} onClick={() => toggleMotion(m)} aria-pressed={picked} title={PLAIN[m].line} className={chip(picked)}>
                              {plainName(m)}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                <section>
                  <h3 className="mb-2 text-[14px] font-semibold text-black/60">모양</h3>
                  <div className="flex flex-wrap gap-2">
                    {LOOK_IDS.map((x) => (
                      <button key={x} onClick={() => overrideLook(x)} aria-pressed={spec.look === x} className={chip(spec.look === x)}>
                        {LOOK_KO[x]}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="mb-2 text-[14px] font-semibold text-black/60">느낌</h3>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(PERSONA_PHYSICS) as Persona[]).map((x) => (
                      <button key={x} onClick={() => overridePersona(x)} aria-pressed={spec.persona === x} title={PERSONA_KO[x].feel} className={chip(spec.persona === x)}>
                        {PERSONA_KO[x].short}
                      </button>
                    ))}
                  </div>
                </section>
                <div className="lg:hidden">{codeToggle}</div>
              </div>
            )}
            {showCode && (
              <div className="space-y-2 p-3">
                <div className="flex gap-2">
                  <button onClick={() => download("app-spec.json", specJson)} className="flex-1 rounded-xl border border-black/10 py-2 text-[13px] font-semibold hover:bg-black/[.02]">
                    app-spec.json 받기
                  </button>
                  <button onClick={() => download(shellFile, code, "text/plain")} className="flex-1 rounded-xl border border-black/10 py-2 text-[13px] font-semibold hover:bg-black/[.02]">
                    {shellFile} 받기
                  </button>
                </div>
                <button
                  onClick={() => copy("cli", "npx tactile-ui@latest init\nnpx tactile-ui@latest scaffold --spec app-spec.json")}
                  className="w-full rounded-xl bg-black/[.04] py-2 text-left font-mono text-[12px] leading-relaxed text-black/70"
                >
                  <span className="block px-3">{copied === "cli" ? "복사됨 ✓" : copied === "fail:cli" ? COPY_FAILED : "$ npx tactile-ui@latest init"}</span>
                  <span className="block px-3">$ npx tactile-ui@latest scaffold --spec app-spec.json</span>
                </button>
                <details className="group rounded-xl border border-black/[.07] px-3 open:pb-3">
                  <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                    왜 이렇게 만들었나요? <span className="text-black/60 transition-transform group-open:rotate-180">⌄</span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    <p className="leading-relaxed text-black/70">
                      <b>{PERSONA_KO[spec.persona].title}</b> {spec.personaReason}
                    </p>
                    <ul className="space-y-1 text-[13px]">
                      {spec.tabs.map((t, i) => (
                        <li key={i}>
                          <b>{t.label}</b> <span className="text-black/60">{KIND_KO[t.kind]}</span>
                        </li>
                      ))}
                    </ul>
                    {result.shot && (
                      <div>
                        <div className="mb-2 text-[13px] font-bold">화면 캡처에서 읽은 것</div>
                        <dl className="space-y-1 text-[13px]">
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/60">파일</dt><dd className="truncate">{result.shot.name}</dd></div>
                          <div className="flex items-center gap-2"><dt className="w-16 shrink-0 text-black/60">색</dt><dd className="flex gap-1">{result.shot.colors.map((c) => <span key={c} title={c} className="size-4 rounded border border-black/10" style={{ background: c }} />)}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/60">구성</dt><dd>{result.source === "local" ? "색만 반영 (기본 진단)" : "탭·문구·색 (AI가 화면을 읽음)"}</dd></div>
                        </dl>
                      </div>
                    )}
                    {result.stitch && (
                      <div>
                        <div className="mb-2 text-[13px] font-bold">HTML 시안에서 읽은 것</div>
                        <dl className="space-y-1 text-[13px]">
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/60">내비</dt><dd>{result.stitch.navItems.join(" · ") || "—"}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/60">색</dt><dd className="font-mono">{[result.stitch.primary, ...result.stitch.colors].filter(Boolean).slice(0, 4).join(" ") || "—"}</dd></div>
                          <div className="flex gap-2"><dt className="w-16 shrink-0 text-black/60">제목</dt><dd>{result.stitch.headings.slice(0, 5).join(" · ") || "—"}</dd></div>
                        </dl>
                      </div>
                    )}
                    <p className="text-[13px] text-black/60">
                      만든 방법: {result.source === "local" ? "기본 진단" : `${PROVIDERS[result.source].label.split(" (")[0]} ${result.model ?? ""}`}
                    </p>
                  </div>
                </details>
                <details className="rounded-xl border border-black/[.06] px-3 py-2 text-[13px]">
                  <summary className="cursor-pointer font-semibold">설계도(app-spec.json) · 탭별 모션</summary>
                  <ul className="mt-2 space-y-1">
                    {spec.tabs.map((t, i) => (
                      <li key={i}>
                        <b>{t.label}</b> <span className="font-mono text-black/60">{t.kind}</span> — {SCREEN_KINDS[t.kind]} · <span className="font-mono">{MOTIONS_BY_KIND[t.kind].join(", ")}</span>
                      </li>
                    ))}
                    {used.length > 0 && (
                      <li>
                        <b>추가</b> <span className="font-mono">{used.join(", ")}</span>
                      </li>
                    )}
                  </ul>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-[#fafbfc] p-3 font-mono text-[12px] leading-relaxed">{specJson}</pre>
                </details>
                <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-black/60">{outFile}</span>
                  <div className="flex rounded-lg bg-black/[.04] p-0.5 text-[13px] font-semibold" role="radiogroup" aria-label="프레임워크">
                    {([
                      ["flutter", "Flutter"],
                      ["react-native", "React Native"],
                    ] as const).map(([k, label]) => (
                      <button key={k} role="radio" aria-checked={fw === k} onClick={() => setFw(k)} className={`rounded-md px-2 py-1 ${fw === k ? "bg-white shadow-sm" : "text-black/60"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {rn && (
                  <p className="mb-2 rounded-lg bg-black/[.03] px-3 py-2 text-[13px] leading-relaxed text-black/60">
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
              <button onClick={showPhone} className="flex w-full items-center justify-between gap-3 rounded-xl bg-[var(--brand)]/10 px-3.5 py-2.5 text-left text-[14px] font-semibold lg:hidden">
                <span>폰에서 해 보기</span>
                <span aria-hidden>↑</span>
              </button>
            )}
            <button onClick={() => copy("ai", aiPrompt)} className="h-13 w-full rounded-xl bg-[#191F28] text-[16px] font-bold text-white hover:bg-black">
              {copied === "ai" ? "복사했어요 ✓" : "내 앱으로 가져가기"}
            </button>
            {copied === "fail:ai" ? (
              <p className="text-center text-[13px] font-semibold text-[#D92D20]">{COPY_FAILED}</p>
            ) : (
              taken && <NextSteps />
            )}
            <div className="hidden lg:block">{codeToggle}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}

const chip = (on: boolean) =>
  `h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${on ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-black/15 text-[#191F28] hover:bg-black/[.04]"}`;

/** 복사한 다음 무엇을 하는지. AI 코딩 도구가 처음인 사람이 여기서 막힌다. */
function NextSteps() {
  const link = "font-semibold text-[var(--brand)] underline underline-offset-2";
  return (
    <p aria-live="polite" className="rounded-xl bg-[#EAF2FF] p-3 text-[15px] leading-relaxed">
      <a href="https://cursor.com" target="_blank" rel="noopener noreferrer" className={link}>
        Cursor
      </a>
      나{" "}
      <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer" className={link}>
        Claude Code
      </a>
      에서 빈 폴더를 열고 붙여 넣으세요.
    </p>
  );
}
