"use client";

import { useState } from "react";
import { COPY_FAILED, copyText } from "@/lib/copy";

type Fw = "flutter" | "react-native";

const REPO = "https://github.com/YunhuPark/tactile-ui";
const FW_LABEL: Record<Fw, string> = { flutter: "Flutter", "react-native": "React Native" };
const NEEDS: Record<Fw, string> = {
  flutter: "Flutter 3.24+ · 외부 패키지 0개",
  "react-native": "Expo SDK 52+ · expo-haptics, reanimated, gesture-handler",
};

const COMMANDS = [
  ["tactile-audit", "화면 파일의 UX 감점 요인을 점수로 진단"],
  ["tactile-polish", "스프링·햅틱·시트를 넣어 리팩터링"],
  ["tactile-flow", "두 화면을 공유 요소 전환으로 연결"],
  ["tactile-scaffold", "기획서에서 탭바와 화면 2–4개 생성"],
] as const;

const CLI = [
  ["init", "규칙·커맨드·템플릿 설치"],
  ["add rolling-counter", "모션이나 키트를 골라 복사"],
  ["list", "쓸 수 있는 모션과 키트 보기"],
  ["scaffold --spec app-spec.json", "스펙 파일로 앱 뼈대 생성"],
] as const;

const RULES = [
  ["값은 순간 이동하지 않는다", "숫자와 상태는 움직여서 바꾼다"],
  ["시트는 손가락을 따라온다", "끌 수 있고, 알맞은 높이에 붙는다"],
  ["확정되는 순간 진동한다", "동작과 햅틱의 시점을 맞춘다"],
  ["플랫폼다운 물리를 쓴다", "linear 대신 스프링"],
  ["로딩으로 막지 않는다", "스피너 대신 스켈레톤"],
  ["상태 변화는 두 신호로 알린다", "모션·햅틱·텍스트 중 최소 두 가지"],
] as const;

/** 개발자용: 설치 → 커맨드 → CLI → 규칙. 원문은 GitHub 에 두고 여기서는 한 줄씩만. */
export function DevDocs() {
  const [fw, setFw] = useState<Fw>("flutter");
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const install = `npx tactile-ui@latest init --framework ${fw}`;
  const src = `${REPO}/blob/main/packages/skills/${fw === "flutter" ? "" : "react-native/"}`;

  async function copy() {
    const ok = await copyText(install);
    setCopied(ok ? "ok" : "fail");
    setTimeout(() => setCopied(null), ok ? 1400 : 5000);
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-extrabold tracking-tight">개발자용</h1>
        <div className="flex rounded-xl bg-black/[.05] p-1 text-[14px] font-semibold" role="radiogroup" aria-label="프레임워크">
          {(Object.keys(FW_LABEL) as Fw[]).map((k) => (
            <button key={k} role="radio" aria-checked={fw === k} onClick={() => setFw(k)} className={`h-10 rounded-lg px-3.5 ${fw === k ? "bg-white shadow-sm" : "text-black/60"}`}>
              {FW_LABEL[k]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#191F28] py-3 pl-5 pr-3 text-white">
        <code className="min-w-0 flex-1 break-words font-mono text-[14px] leading-relaxed">
          npx tactile-ui@latest init <span className="whitespace-nowrap">--framework {fw}</span>
        </code>
        <button onClick={copy} className="shrink-0 rounded-xl bg-white/10 h-10 px-3.5 text-[14px] font-semibold hover:bg-white/20">
          {copied === "ok" ? "복사됨 ✓" : "복사"}
        </button>
      </div>
      <p role="status" className={`mt-2 text-[14px] ${copied === "fail" ? "font-semibold text-[#D92D20]" : "text-black/60"}`}>
        {copied === "fail" ? COPY_FAILED : `Claude Code · Cursor · Codex 지원 · ${NEEDS[fw]}`}
      </p>

      <Block title="슬래시 커맨드">
        {COMMANDS.map(([name, what]) => (
          <Row key={name} id={name} left={`/${name}`} right={what} href={`${src}commands/${name}.md`} />
        ))}
      </Block>

      <Block title="CLI">
        {CLI.map(([cmd, what]) => (
          <Row key={cmd} left={cmd} right={what} />
        ))}
      </Block>

      <Block title="여섯 가지 규칙" link={{ label: "규칙 전문 ↗", href: `${src}MOBILE_ANTI_SLOP.md` }}>
        {RULES.map(([rule, how]) => (
          <Row key={rule} left={rule} right={how} plain />
        ))}
      </Block>

      <p className="mt-10 flex gap-5 text-[14px] font-semibold text-black/60">
        <a href={REPO} target="_blank" rel="noopener noreferrer" className="hover:text-black">GitHub ↗</a>
        <a href="https://www.npmjs.com/package/tactile-ui" target="_blank" rel="noopener noreferrer" className="hover:text-black">npm ↗</a>
      </p>
    </main>
  );
}

function Block({ title, link, children }: { title: string; link?: { label: string; href: string }; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold">{title}</h2>
        {link && (
          <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-[14px] font-semibold text-black/60 hover:text-black">
            {link.label}
          </a>
        )}
      </div>
      <ul className="mt-2 divide-y divide-black/[.06] border-y border-black/[.06]">{children}</ul>
    </section>
  );
}

function Row({ id, left, right, href, plain }: { id?: string; left: string; right: string; href?: string; plain?: boolean }) {
  const head = `text-[14px] font-semibold sm:w-64 sm:shrink-0 ${plain ? "" : "font-mono text-[13px]"}`;
  return (
    <li id={id} className="flex scroll-mt-20 flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={`${head} hover:underline`}>
          {left}
        </a>
      ) : (
        <span className={head}>{left}</span>
      )}
      <span className="text-[14px] text-black/60">{right}</span>
    </li>
  );
}
