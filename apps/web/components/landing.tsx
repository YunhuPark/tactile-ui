"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  const Wallet = SCREENS["fintech-wallet"];
  const start = () => {
    if (idea.trim()) sessionStorage.setItem(IDEA_HANDOFF_KEY, idea.trim().slice(0, 4000));
    router.push("/director");
  };
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:pt-20">
      <div>
        <p className="text-[14px] font-semibold text-[#3182F6]">코딩을 몰라도 괜찮아요 · 무료 · 가입 없음</p>
        <h1 className="mt-3 text-[30px] font-extrabold leading-[1.3] tracking-tight sm:text-[34px] md:text-[46px]">
          만들고 싶은 앱을 글로 적으면,
          <br />
          손에 착 붙는 앱 화면이 나옵니다
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-black/60 md:text-[17px]">
          아이디어 몇 줄이면 실제 앱처럼 눌러 볼 수 있는 첫 화면이 나와요. 마음에 들면 AI 코딩 도구에 그대로 넘기세요.
        </p>

        <div className="mt-8 max-w-xl rounded-2xl border border-black/[.08] bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,.06)]">
          <label htmlFor="hero-idea" className="sr-only">
            만들고 싶은 앱
          </label>
          <textarea
            id="hero-idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) start();
            }}
            rows={3}
            placeholder={"어떤 앱을 만들고 싶으세요?\n예: 동네 이웃끼리 안 쓰는 물건을 사고파는 앱. 채팅으로 거래 약속."}
            className="w-full resize-none rounded-xl px-3 py-2.5 text-[15px] leading-relaxed outline-none placeholder:text-black/35"
          />
          <div className="flex flex-wrap items-center gap-2 px-1 pb-1">
            <button onClick={start} className="rounded-xl bg-[#3182F6] px-5 py-3 text-[15px] font-bold text-white hover:bg-[#1B64DA]">
              {idea.trim() ? "이 아이디어로 앱 만들기 →" : "AI로 내 앱 만들어 보기 →"}
            </button>
            <span className="text-[13px] text-black/45">기획서 파일도 다음 화면에서 넣을 수 있어요</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14.5px] font-semibold">
          <Link href="/explore" className="text-[#191F28] underline decoration-black/20 underline-offset-4 hover:decoration-black/60">
            먼저 예시 앱 구경하기
          </Link>
          <a href="#how" className="text-black/55 hover:text-black/80">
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
        <p className="mt-1 rounded-full bg-[#F2F4F6] px-4 py-2 text-center text-[13px] text-black/60">
          👆 진짜 앱이에요. 목록을 끌어 올리고 <b className="text-[#191F28]">[송금]</b>을 눌러 보세요
        </p>
      </div>
    </section>
  );
}

/* ───────── ② 비포/애프터: '손맛'이 뭔지 눈으로 ───────── */

function BeforeAfter() {
  const id: ItemId = "slide-to-act";
  const slop = SLOP[id]!;
  const After = SCREENS[id];
  return (
    <section className="bg-[#F2F4F6] py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Head
          label="손맛이 뭔가요?"
          title="같은 버튼인데, 누르는 느낌이 다릅니다"
          desc="두 화면의 파란 버튼을 직접 눌러 보고, 밀어 보세요."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Compare tone="before" title="그냥 만든 앱" note="누르면 확인 창이 한 번 더 떠요. 실수로 누르기 쉽고 반응도 밋밋해요.">
            <slop.Screen />
          </Compare>
          <Compare
            tone="after"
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

function Compare({ tone, title, note, children }: { tone: "before" | "after"; title: string; note: string; children: React.ReactNode }) {
  const before = tone === "before";
  return (
    <div className="flex flex-col rounded-3xl bg-white p-5">
      <div className="flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${before ? "bg-[#F04452]/10 text-[#F04452]" : "bg-[#3182F6]/10 text-[#3182F6]"}`}>
          {before ? "Before" : "After"}
        </span>
        <span className="text-[16px] font-bold">{title}</span>
      </div>
      {/* 볼 것은 아래쪽 버튼과 가운데 확인 창이라, 비어 있는 폰 윗부분은 잘라 낸다. */}
      <div className="relative mt-3 h-[330px] overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 flex h-[560px] flex-col">
          <ScaledPhone quiet={before}>{children}</ScaledPhone>
        </div>
      </div>
      <p className="mt-2 text-[14.5px] leading-relaxed text-black/60">{note}</p>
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
    body: "[AI에게 줄 부탁문 복사]를 누르고 Cursor·Claude Code에 붙여 넣으면 실제 앱이 돼요.",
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
              <p className="mt-2 text-[14.5px] leading-relaxed text-black/60">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────── ④ 예시 앱: 무엇을 만들 수 있나 ───────── */

function Kits() {
  const kits = ITEMS.filter((i) => i.kind === "kit");
  return (
    <section className="py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Head
          label="예시 앱"
          title="이런 앱을 바로 만져 볼 수 있어요"
        />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kits.map((k) => {
            const intro = PLAIN[k.id];
            return (
              <Link key={k.id} href={`/explore?id=${k.id}`} className="rounded-3xl border border-black/[.07] p-5 hover:border-black/20">
                <span className="block h-1.5 w-10 rounded-full" style={{ background: intro.color }} />
                <h3 className="mt-4 text-[17px] font-bold">{intro.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-black/55">{intro.line}</p>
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
    a: "네. 아이디어를 적고 미리보기를 만져 보는 데까지는 코딩이 전혀 필요 없어요. 실제 앱으로 만들 때는 [AI에게 복사]한 내용을 Cursor·Claude Code 같은 AI 코딩 도구에 붙여 넣으면, 그 도구가 코드를 작성해 줍니다.",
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
            <details key={f.q} className="group rounded-2xl bg-white px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold">
                {f.q}
                <span className="text-black/35 transition-transform group-open:rotate-45">＋</span>
              </summary>
              <p className="mt-3 text-[14.5px] leading-relaxed text-black/60">{f.a}</p>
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
          <h2 className="text-[26px] font-extrabold leading-snug md:text-[30px]">아이디어 세 줄이면 시작할 수 있어요</h2>
          <p className="mt-2 text-[15px] text-white/60">무료 · 가입 없음 · 브라우저에서 바로</p>
        </div>
        <Link href="/director" className="rounded-xl bg-[#3182F6] px-6 py-3.5 text-[16px] font-bold hover:bg-[#1B64DA]">
          AI로 내 앱 만들기 →
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-8 text-[13.5px] text-black/45 md:px-8">
      <span className="font-bold text-black/70">Tactile</span>
      <Link href="/director" className="hover:text-black/80">AI로 만들기</Link>
      <Link href="/explore" className="hover:text-black/80">예시 앱</Link>
      <Link href="/docs" className="hover:text-black/80">개발자용</Link>
      <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="hover:text-black/80">GitHub ↗</a>
      <span className="ml-auto">MIT 오픈소스</span>
    </footer>
  );
}

function Head({ label, title, desc }: { label: string; title: string; desc?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[14px] font-semibold text-[#3182F6]">{label}</p>
      <h2 className="mt-2 text-[28px] font-extrabold leading-snug tracking-tight md:text-[34px]">{title}</h2>
      {desc && <p className="mt-3 text-[16px] leading-relaxed text-black/60">{desc}</p>}
    </div>
  );
}
