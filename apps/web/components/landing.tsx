"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IDEA_HANDOFF_KEY } from "@/lib/handoff";
import { PhysicsProvider } from "@/lib/physics";
import { ScaledPhone } from "@/components/scaled-phone";
import { SCREENS } from "@/components/screens";
import { TopBar } from "@/components/top-bar";

const IDEAS = [
  { label: "중고거래", text: "동네 이웃끼리 안 쓰는 물건을 사고파는 중고거래 앱. 채팅으로 약속해요." },
  { label: "습관 기록", text: "물 마시기, 운동 같은 습관을 매일 체크하는 습관 기록 앱" },
  { label: "카페 주문", text: "줄 서지 않고 미리 시키는 카페 주문 앱" },
];

/** 한 화면짜리 첫 화면. 설명 대신 바로 적게 하고, 곧장 만드는 화면으로 보낸다. */
export function Landing() {
  const router = useRouter();
  const [idea, setIdea] = useState("");
  const Wallet = SCREENS["fintech-wallet"];

  // 예전 주소(/#library)로 들어온 사람은 움직임 모음으로 보낸다.
  useEffect(() => {
    if (window.location.hash === "#library") router.replace("/explore?id=rolling-counter");
  }, [router]);

  const start = (text: string) => {
    if (text.trim()) sessionStorage.setItem(IDEA_HANDOFF_KEY, text.trim().slice(0, 4000));
    router.push("/director");
  };

  return (
    <PhysicsProvider>
      <div className="flex min-h-dvh flex-col bg-white text-[#191F28]">
        <TopBar active="home" />
        <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:py-6">
          <div className="w-full max-w-xl">
            <h1 className="text-[34px] font-extrabold leading-[1.25] tracking-tight md:text-[56px] md:leading-[1.2]">
              어떤 앱을
              <br />
              만들고 싶으세요?
            </h1>
            <form
              className="mt-8"
              onSubmit={(e) => {
                e.preventDefault();
                start(idea);
              }}
            >
              <input
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                aria-label="만들고 싶은 앱"
                placeholder="예: 동네 중고거래 앱"
                className="h-16 w-full rounded-2xl border-2 border-black/15 px-5 text-[18px] outline-none placeholder:text-black/55 focus:border-[#1F6FE5]"
              />
              <button className="mt-3 h-16 w-full rounded-2xl bg-[#1F6FE5] text-[19px] font-bold text-white hover:bg-[#1B5FCB]">앱 만들기 →</button>
            </form>
            {/* 적을 게 떠오르지 않으면 한 번 눌러 바로 만든다 */}
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="예시로 바로 만들기">
              {IDEAS.map((x) => (
                <button key={x.label} onClick={() => start(x.text)} className="h-11 rounded-full bg-[#F2F4F6] px-4 text-[15px] font-semibold text-black/70 hover:bg-black/[.08]">
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex h-[560px] flex-col lg:h-[min(680px,calc(100dvh-104px))]">
            <ScaledPhone>
              <Wallet />
            </ScaledPhone>
          </div>
        </main>
      </div>
    </PhysicsProvider>
  );
}
