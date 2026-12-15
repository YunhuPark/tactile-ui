"use client";

import Link from "next/link";

type Active = "home" | "director" | "kits" | "library" | "docs";

/** 처음 온 사람도 읽히는 말로 쓴 상단 메뉴. 개발자용 설치 명령은 개발자 문서에 둔다. */
export function TopBar({
  active,
  onKits,
  onLibrary,
}: {
  active: Active;
  onKits?: () => void;
  onLibrary?: () => void;
}) {
  const cls = (a: Active) => `rounded-lg px-3 py-1.5 ${active === a ? "bg-black/[.05] text-[#191F28]" : "text-black/60 hover:bg-black/[.03]"}`;
  const item = (a: Active, label: string, href: string, onClick?: () => void) =>
    onClick ? (
      <button onClick={onClick} className={cls(a)} aria-current={active === a ? "page" : undefined}>
        {label}
      </button>
    ) : (
      <Link href={href} className={cls(a)} aria-current={active === a ? "page" : undefined}>
        {label}
      </Link>
    );

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-black/[.06] bg-white px-4 md:gap-8 md:px-5">
      <Link href="/" className="flex shrink-0 items-center gap-2 text-[17px] font-extrabold tracking-tight">
        <span className="grid size-7 place-items-center rounded-lg bg-[#191F28] text-[13px] text-white">T</span>
        <span className="hidden sm:inline">Tactile</span>
      </Link>
      <nav className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap text-[13.5px] font-medium md:text-[14px]">
        {item("director", "AI로 만들기", "/director")}
        {item("kits", "예시 앱", "/explore", onKits)}
        {item("library", "모션 모음", "/explore?id=rolling-counter", onLibrary)}
        {item("docs", "개발자용", "/docs")}
      </nav>
      {active !== "director" && (
        <Link
          href="/director"
          className="ml-auto hidden shrink-0 rounded-lg bg-[#3182F6] px-3.5 py-1.5 text-[13.5px] font-bold text-white hover:bg-[#1B64DA] md:block"
        >
          내 앱 만들기 →
        </Link>
      )}
    </header>
  );
}
