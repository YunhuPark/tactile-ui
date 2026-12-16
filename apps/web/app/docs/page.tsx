import { marked } from "marked";
import Link from "next/link";
import { NPX } from "@/lib/catalog";
import { TopBar } from "@/components/top-bar";
import { ANTI_SLOP, COMMANDS, RN_COMMANDS } from "@/lib/generated/sources";

export const metadata = { title: "CLI & Skills Docs — Tactile" };

// 프론트매터는 화면에서 숨긴다.
const body = (md: string) => md.replace(/^---[\s\S]*?---\n/, "");

export default function DocsPage() {
  const sections = [
    { id: "anti-slop", title: "MOBILE_ANTI_SLOP.md", md: body(ANTI_SLOP) },
    ...Object.entries(COMMANDS).map(([file, md]) => ({
      id: file.replace(".md", ""),
      title: `/${file.replace(".md", "")}`,
      md: body(md),
    })),
    ...Object.entries(RN_COMMANDS).map(([file, md]) => ({
      id: `rn-${file.replace(".md", "")}`,
      title: `/${file.replace(".md", "")} · RN`,
      md: body(md),
    })),
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#191F28]">
      <div className="sticky top-0 z-10">
        <TopBar active="docs" />
      </div>
      <div className="mx-auto max-w-6xl gap-10 px-4 py-6 md:grid md:grid-cols-[220px_minmax(0,1fr)] md:px-6 md:py-10">
        <nav className="no-scrollbar mb-4 flex gap-1 overflow-x-auto text-[14px] md:sticky md:top-24 md:mb-0 md:block md:h-fit md:space-y-1">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="block shrink-0 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 font-mono text-[13px] hover:bg-black/[.04] md:bg-transparent">
              {s.title}
            </a>
          ))}
        </nav>
        <main className="min-w-0 space-y-8">
          <section className="rounded-2xl bg-[#FFF8E6] p-5 text-[14px] leading-relaxed text-[#8A5A00]">
            이 페이지는 AI 코딩 도구(Claude Code·Cursor)에 Tactile 규칙을 설치하려는 개발자를 위한 문서예요. 코딩 없이 앱 화면을 만들려면{" "}
            <Link href="/director" className="font-bold underline">AI로 만들기</Link>에서 시작하세요.
          </section>
          <section className="rounded-2xl bg-[#191F28] p-6 text-white">
            <div className="text-[13px] text-white/50">프로젝트 루트에서 한 줄로 설치</div>
            <code className="mt-2 block break-all font-mono text-[14px] md:text-[15px]">$ {NPX}</code>
            <p className="mt-3 text-[13px] leading-relaxed text-white/60">
              <code>.claude/skills/</code>, <code>.cursor/rules/</code>, <code>AGENTS.md</code> 에 아래 헌법과 슬래시 커맨드가 설치됩니다.
            </p>
          </section>
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="prose-tactile scroll-mt-20 overflow-x-auto rounded-2xl bg-white p-5 md:p-8" dangerouslySetInnerHTML={{ __html: marked.parse(s.md) as string }} />
          ))}
        </main>
      </div>
    </div>
  );
}
