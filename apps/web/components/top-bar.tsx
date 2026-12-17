"use client";

import Link from "next/link";

type Active = "home" | "director" | "explore" | "docs";

/** 처음 온 사람도 읽히는 말로 쓴 상단 메뉴. 개발자용 설치 명령은 개발자 문서에 둔다. */
export function TopBar({ active }: { active: Active }) {
  const cls = (a: Active) => `inline-flex h-10 items-center rounded-lg px-3 ${active === a ? "bg-black/[.05] text-[#191F28]" : "text-black/70 hover:bg-black/[.03]"}`;
  const item = (a: Active, label: string, href: string) => (
    <Link href={href} className={cls(a)} aria-current={active === a ? "page" : undefined}>
      {label}
    </Link>
  );

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-black/[.06] bg-white px-4 md:gap-8 md:px-5">
      <Link href="/" className="flex h-10 shrink-0 items-center gap-2 text-[17px] font-extrabold tracking-tight">
        <span className="grid size-7 place-items-center rounded-lg bg-[#191F28] text-[14px] text-white">T</span>
        <span className="hidden sm:inline">Tactile</span>
      </Link>
      <nav className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap text-[14px] font-medium md:text-[15px]">
        {/* 좁은 화면에서는 오른쪽 파란 버튼이 같은 곳으로 데려가므로 메뉴에서는 뺀다 */}
        <span className={active === "director" ? "" : "hidden md:inline"}>{item("director", "AI로 만들기", "/director")}</span>
        {item("explore", "예시 보기", "/explore")}
        {item("docs", "개발자용", "/docs")}
      </nav>
      {active !== "director" && (
        <Link
          href="/director"
          className="ml-auto grid h-10 shrink-0 place-items-center rounded-xl bg-[#1F6FE5] px-3.5 text-[14px] font-bold text-white hover:bg-[#1B5FCB]"
        >
          내 앱 만들기 →
        </Link>
      )}
    </header>
  );
}
