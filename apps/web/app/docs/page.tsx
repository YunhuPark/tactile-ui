import { marked } from "marked";
import Link from "next/link";
import { NPX } from "@/lib/catalog";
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
      <header className="sticky top-0 z-10 flex h-14 items-center gap-6 border-b border-black/[.06] bg-white/90 px-5 backdrop-blur">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-[#191F28] text-[13px] text-white">T</span>
          Tactile
        </Link>
        <span className="text-[14px] font-medium text-black/50">CLI & Skills Docs</span>
      </header>
      <div className="mx-auto grid max-w-6xl grid-cols-[220px_1fr] gap-10 px-6 py-10">
        <nav className="sticky top-24 h-fit space-y-1 text-[14px]">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 font-mono text-[13px] hover:bg-black/[.04]">
              {s.title}
            </a>
          ))}
        </nav>
        <main className="min-w-0 space-y-8">
          <section className="rounded-2xl bg-[#191F28] p-6 text-white">
            <div className="text-[13px] text-white/50">프로젝트 루트에서 한 줄로 설치</div>
            <code className="mt-2 block font-mono text-[15px]">$ {NPX}</code>
            <p className="mt-3 text-[13px] leading-relaxed text-white/60">
              <code>.claude/skills/</code>, <code>.cursor/rules/</code>, <code>AGENTS.md</code> 에 아래 헌법과 슬래시 커맨드가 설치됩니다. (CLI npm 배포는 Phase 2)
            </p>
          </section>
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="prose-tactile scroll-mt-20 rounded-2xl bg-white p-8" dangerouslySetInnerHTML={{ __html: marked.parse(s.md) as string }} />
          ))}
        </main>
      </div>
    </div>
  );
}
