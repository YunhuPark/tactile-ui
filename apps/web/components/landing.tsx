"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ITEMS, type ItemId } from "@/lib/catalog";
import { IDEA_HANDOFF_KEY } from "@/lib/handoff";
import { PLAIN } from "@/lib/plain";
import { PhysicsProvider } from "@/lib/physics";
import { ScaledPhone } from "@/components/scaled-phone";
import { SCREENS } from "@/components/screens";
import { SLOP } from "@/components/slop";
import { TopBar } from "@/components/top-bar";

const GITHUB = "https://github.com/YunhuPark/tactile-ui";

export function Landing() {
  const router = useRouter();
  // 예전 주소(/#library)로 들어온 사람은 모션 모음으로 보낸다.
  useEffect(() => {
    if (window.location.hash === "#library") router.replace("/explore?id=rolling-counter");
  }, [router]);

  return (
    <PhysicsProvider>
      <div className="min-h-screen break-keep bg-white text-[#191F28]">
        <div className="sticky top-0 z-30">
          <TopBar active="home" />
        </div>
        <Hero />
        <BeforeAfter />
        <Steps />
        <Kits />
        <Faq />
        <CtaBand />
        <Footer />
      </div>
    </PhysicsProvider>
  );
}

/* ───────── ① 히어로: 약속 한 줄 + 바로 써 보는 입력칸 + 만져 보는 폰 ───────── */

function Hero() {
  const router = useRouter();
  const [idea, setIdea] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const Wallet = SCREENS["fintech-wallet"];
  const start = () => {
    if (idea.trim()) sessionStorage.setItem(IDEA_HANDOFF_KEY, idea.trim().slice(0, 4000));
    router.push("/director");
  };
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 md:px-8 md:pt-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:pt-20">
      <div>
        <p className="text-[15px] font-semibold text-[#1B64DA]">코딩을 몰라도 괜찮아요 · 무료 · 가입 없음</p>
        <h1 className="mt-3 text-[26px] font-extrabold leading-[1.35] tracking-tight sm:text-[34px] md:text-[46px] md:leading-[1.3]">
          만들고 싶은 앱을 글로 적으면,
          <br />
          손에 착 붙는 앱 화면이 나옵니다
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-black/70 md:text-[17px]">
          몇 줄만 적으면 실제 앱처럼 눌러 볼 수 있는 화면이 바로 나와요. 마음에 들면 AI 코딩 도구에 넘겨 진짜 앱으로 만드세요.
        </p>

        <div className="mt-8 max-w-xl rounded-2xl border border-black/[.08] bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,.06)]">
          <label htmlFor="hero-idea" className="sr-only">
            만들고 싶은 앱
          </label>
          <textarea
            id="hero-idea"
            ref={box}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) start();
            }}
            rows={3}
            placeholder={"어떤 앱을 만들고 싶으세요? 한 줄도 괜찮아요."}
            className="w-full resize-none rounded-xl px-3 py-2.5 text-[16px] leading-relaxed outline-none placeholder:text-black/55"
          />
          {/* 무엇을 적을지 막막한 사람이 한 번 눌러 시작하게 */}
          <div className="flex flex-wrap gap-1.5 px-1 pb-3" role="group" aria-label="아이디어 예시">
            {IDEAS.map((x) => (
              <button
                key={x.label}
                onClick={() => {
                  setIdea(x.text);
                  box.current?.focus({ preventScroll: true });
                }}
                className="h-10 rounded-full bg-[#F2F4F6] px-3.5 text-[15px] font-medium text-black/70 hover:bg-black/[.08]"
              >
                {x.label}
              </button>
            ))}
          </div>
          <button onClick={start} className="w-full rounded-xl bg-[#1F6FE5] px-5 py-4 text-[17px] font-bold text-white hover:bg-[#1B5FCB]">
            {idea.trim() ? "이 아이디어로 내 앱 만들기 →" : "내 앱 만들어 보기 →"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 text-[15px] font-semibold">
          <Link href="/explore" className="inline-flex h-11 items-center text-[#191F28] underline decoration-black/20 underline-offset-4 hover:decoration-black/60">
            먼저 예시 앱 구경하기
          </Link>
          <a href="#how" className="inline-flex h-11 items-center text-black/70 hover:text-black/80">
            어떻게 쓰는지 보기 ↓
          </a>
        </div>
      </div>

      <div className="flex flex-col items-center">
        <div className="flex h-[600px] w-full flex-col md:h-[680px]">
          <ScaledPhone>
            <Wallet />
          </ScaledPhone>
        </div>
        <p className="mt-1 rounded-full bg-[#F2F4F6] px-4 py-2 text-center text-[14px] text-black/70">
          👆 움직이는 화면이에요. 목록을 끌어 올리고 <b className="text-[#191F28]">[송금]</b>을 눌러 보세요
        </p>
      </div>
    </section>
  );
}

const IDEAS = [
  { label: "중고거래 앱", text: "동네 이웃끼리 안 쓰는 물건을 사고파는 중고거래 앱. 새로 올라온 물건을 보고 채팅으로 거래를 약속해요." },
  { label: "습관 기록 앱", text: "매일 물 마시기, 운동 같은 습관을 체크하는 건강 기록 앱. 이번 주에 얼마나 지켰는지 한눈에 보여 줘요." },
  { label: "카페 주문 앱", text: "줄 서지 않고 미리 시키는 카페 주문 앱. 자주 마시는 메뉴를 저장하고 바로 결제해요." },
];

/* ───────── ② 비포/애프터: '손맛'이 뭔지 눈으로 ───────── */

function BeforeAfter() {
  const id: ItemId = "slide-to-act";
  const slop = SLOP[id]!;
  const After = SCREENS[id];
  const [side, setSide] = useState<"before" | "after">("before"); // 좁은 화면에서는 한 자리에서 번갈아 본다
  return (
    <section className="bg-[#F2F4F6] py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Head
          label="손맛이 뭔가요?"
          title="같은 버튼인데, 누르는 느낌이 다릅니다"
          desc="파란 버튼을 직접 눌러 보고, 밀어 보세요."
        />
        <div className="mt-8 flex rounded-2xl bg-black/[.06] p-1 text-[15px] font-semibold md:hidden" role="radiogroup" aria-label="비교할 화면">
          {(["before", "after"] as const).map((v) => (
            <button key={v} role="radio" aria-checked={side === v} onClick={() => setSide(v)} className={`h-11 flex-1 rounded-xl ${side === v ? "bg-white shadow-sm" : "text-black/70"}`}>
              {v === "before" ? "그냥 만든 앱" : "Tactile로 만든 앱"}
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-6 md:mt-10 md:grid-cols-2">
          <Compare tone="before" hidden={side !== "before"} title="그냥 만든 앱" note="누르면 확인 창이 한 번 더 떠요. 실수로 누르기 쉽고 반응도 밋밋해요.">
            <slop.Screen />
          </Compare>
          <Compare
            tone="after"
            hidden={side !== "after"}
            title="Tactile로 만든 앱"
            note="끝까지 밀어야 결제돼요. 손가락을 따라오고, 다 밀면 폰이 진동해요."
          >
            <After />
          </Compare>
        </div>
      </div>
    </section>
  );
}

function Compare({ tone, hidden, title, note, children }: { tone: "before" | "after"; hidden: boolean; title: string; note: string; children: React.ReactNode }) {
  const before = tone === "before";
  return (
    <div className={`flex-col rounded-3xl bg-white p-5 md:flex ${hidden ? "hidden" : "flex"}`}>
      <h3 className={`hidden text-[18px] font-bold md:block ${before ? "text-black/60" : "text-[#1B64DA]"}`}>{title}</h3>
      {/* 무엇을 결제하는지까지 보여야 비교가 되므로 폰 전체를 보여 준다. */}
      <div className="flex h-[480px] flex-col md:mt-3 md:h-[560px]">
        <ScaledPhone quiet={before}>{children}</ScaledPhone>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-black/70">{note}</p>
    </div>
  );
}

/* ───────── ③ 스텝: 어떻게 쓰나 ───────── */

const STEPS = [
  {
    n: "1",
    title: "만들고 싶은 앱을 적어요",
    body: "몇 줄이면 충분해요. 기획서 파일을 올려도 돼요.",
  },
  {
    n: "2",
    title: "넣고 싶은 움직임을 골라요",
    body: "밀어서 지우기, 당겨서 새로고침처럼 누르는 대로 폰 속 내 앱에 바로 들어가요.",
  },
  {
    n: "3",
    title: "내 앱으로 가져가요",
    body: "[AI에게 줄 부탁문 복사]를 누르고 Cursor·Claude Code 같은 AI 코딩 도구에 붙여 넣으면, 그 도구가 앱 프로젝트를 만들어 줘요.",
  },
];

function Steps() {
  return (
    <section id="how" className="scroll-mt-16 py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Head label="사용법" title="세 단계면 끝나요" />
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-3xl border border-black/[.07] p-6">
              <span className="grid size-9 place-items-center rounded-full bg-[#191F28] text-[15px] font-bold text-white">{s.n}</span>
              <h3 className="mt-4 text-[18px] font-bold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-black/70">{s.body}</p>
            </li>
          ))}
        </ol>
        <Link href="/director" className="mt-8 inline-flex h-14 w-full items-center justify-center rounded-xl bg-[#1F6FE5] px-7 text-[17px] font-bold text-white hover:bg-[#1B5FCB] sm:w-auto">
          지금 내 앱 만들어 보기 →
        </Link>
      </div>
    </section>
  );
}

const KIT_EMOJI: Partial<Record<ItemId, string>> = {
  "fintech-wallet": "💸",
  "secure-onboarding": "🔐",
  "social-discovery": "💘",
  "delivery-status": "🛵",
  "local-market": "📦",
  "health-habit": "💪",
  "media-reader": "🎧",
  "ai-assistant": "💬",
};

/* ───────── ④ 예시 앱: 무엇을 만들 수 있나 ───────── */

function Kits() {
  const kits = ITEMS.filter((i) => i.kind === "kit");
  return (
    <section className="py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Head
          label="예시 앱"
          title="이런 앱을 바로 만져 볼 수 있어요"
          desc="마음에 드는 앱이 있으면 그 자리에서 내 앱으로 바꿔 시작할 수 있어요."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 md:mt-10 lg:grid-cols-4">
          {kits.map((k) => {
            const intro = PLAIN[k.id];
            return (
              <Link key={k.id} href={`/explore?id=${k.id}`} className="flex items-center gap-4 rounded-3xl border border-black/[.07] p-4 sm:flex-col sm:items-start sm:gap-0 sm:p-5 hover:border-black/20">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl text-[24px]" style={{ background: `color-mix(in srgb, ${intro.color} 14%, white)` }}>
                  {KIT_EMOJI[k.id]}
                </span>
                <span className="min-w-0 flex-1">
                  <h3 className="text-[17px] font-bold sm:mt-4">{intro.title}</h3>
                  <p className="mt-0.5 text-[15px] leading-snug text-black/70 sm:mb-4 sm:mt-1.5 sm:leading-relaxed">{intro.line}</p>
                </span>
                <span aria-hidden className="text-[18px] text-black/40 sm:hidden">
                  ›
                </span>
                <span className="mt-auto hidden sm:block text-[15px] font-semibold text-[#1B64DA]">만져 보기 →</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────── ⑤ FAQ ───────── */

const FAQ: { q: string; a: string }[] = [
  {
    q: "코딩을 하나도 몰라도 쓸 수 있나요?",
    a: "네. 아이디어를 적고 미리보기를 만져 보는 데까지는 코딩이 전혀 필요 없어요. 실제 앱으로 만들 때는 [AI에게 줄 부탁문 복사]로 복사한 글을 Cursor·Claude Code 같은 AI 코딩 도구에 붙여 넣으면, 그 도구가 코드를 작성해 줍니다.",
  },
  {
    q: "돈이 드나요?",
    a: "Tactile은 무료 오픈소스예요. 기본 진단은 설정 없이 무료로 돌아갑니다. Gemini나 OpenAI로 더 정확하게 진단하고 싶을 때만 본인 API 키가 필요하고, 그 요금은 각 회사 계정에 청구돼요.",
  },
  {
    q: "Flutter, React Native가 뭐예요? 뭘 골라야 하나요?",
    a: "둘 다 아이폰·안드로이드 앱을 한 번에 만드는 도구예요. 잘 모르겠으면 기본값(Flutter) 그대로 두세요. 이미 쓰는 도구가 있거나 AI 코딩 도구가 React Native(Expo)로 프로젝트를 만들었다면 그쪽을 고르면 됩니다.",
  },
  {
    q: "만든 화면을 내 휴대폰에서 볼 수 있나요?",
    a: "예시 앱 화면에서 [📱 내 폰에서]를 누르고 휴대폰 카메라로 찍으면 바로 열려요. React Native 예시는 Expo Go 앱으로 열면 진동(햅틱)까지 실제로 느낄 수 있어요.",
  },
  {
    q: "제가 넣은 아이디어나 캡처가 어딘가에 저장되나요?",
    a: "아니요. Tactile에는 서버가 없어서 입력한 내용은 내 브라우저 안에서만 처리돼요. Gemini·OpenAI를 고른 경우에만 그 회사 API로 직접 보내집니다.",
  },
];

function Faq() {
  return (
    <section className="bg-[#F2F4F6] py-14 md:py-16">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <Head label="자주 묻는 질문" title="처음이라 궁금한 것들" />
        <div className="mt-8 space-y-2">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-white px-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[16px] font-semibold">
                {f.q}
                <span className="text-black/60 transition-transform group-open:rotate-45">＋</span>
              </summary>
              <p className="pb-5 text-[15px] leading-relaxed text-black/70">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────── ⑥ CTA 밴드 + 푸터 ───────── */

function CtaBand() {
  return (
    <section className="bg-[#191F28] py-16 text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 md:flex-row md:items-center md:justify-between md:px-8">
        <div>
          <h2 className="text-[26px] font-extrabold leading-snug md:text-[30px]">아이디어 한 줄이면 시작할 수 있어요</h2>
          <p className="mt-2 text-[16px] text-white/70">무료 · 가입 없음 · 브라우저에서 바로</p>
        </div>
        <Link href="/director" className="inline-flex h-14 w-full items-center justify-center rounded-xl bg-[#1F6FE5] px-7 text-[17px] font-bold hover:bg-[#1B5FCB] md:w-auto">
          지금 내 앱 만들어 보기 →
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-8 text-[14px] text-black/60 md:px-8">
      <span className="font-bold text-black/70">Tactile</span>
      <Link href="/director" className="inline-flex h-10 items-center hover:text-black/80">AI로 만들기</Link>
      <Link href="/explore" className="inline-flex h-10 items-center hover:text-black/80">예시 앱</Link>
      <Link href="/docs" className="inline-flex h-10 items-center hover:text-black/80">개발자용</Link>
      <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center hover:text-black/80">GitHub ↗</a>
      <span className="ml-auto">MIT 오픈소스</span>
    </footer>
  );
}

function Head({ label, title, desc }: { label: string; title: string; desc?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[15px] font-semibold text-[#1B64DA]">{label}</p>
      <h2 className="mt-2 text-balance text-[26px] font-extrabold leading-snug tracking-tight md:text-[34px]">{title}</h2>
      {desc && <p className="mt-3 text-[16px] leading-relaxed text-black/70">{desc}</p>}
    </div>
  );
}
