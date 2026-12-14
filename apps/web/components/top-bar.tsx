"use client";

import Link from "next/link";
import { useState } from "react";
import { NPX } from "@/lib/catalog";

type Active = "director" | "kits" | "library" | "docs";

export function TopBar({
  active,
  onKits,
  onLibrary,
}: {
  active: Active;
  onKits?: () => void;
  onLibrary?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const cls = (a: Active) => `rounded-lg px-3 py-1.5 ${active === a ? "bg-black/[.05] text-[#191F28]" : "text-black/60 hover:bg-black/[.03]"}`;
  const item = (a: Active, label: string, href: string, onClick?: () => void) =>
    onClick ? (
      <button onClick={onClick} className={cls(a)}>
        {label}
      </button>
    ) : (
      <Link href={href} className={cls(a)}>
        {label}
      </Link>
    );

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-black/[.06] bg-white px-4 md:gap-8 md:px-5">
      <Link href="/" className="flex shrink-0 items-center gap-2 text-[17px] font-extrabold tracking-tight">
        <span className="grid size-7 place-items-center rounded-lg bg-[#191F28] text-[13px] text-white">T</span>
        Tactile
      </Link>
      <nav className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap text-[13px] font-medium md:text-[14px]">
        {item("director", "AI Director", "/director")}
        {item("kits", "Starter Kits", "/", onKits)}
        {item("library", "Motion Library", "/#library", onLibrary)}
        {item("docs", "CLI Docs", "/docs")}
      </nav>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(NPX);
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        }}
        className="ml-auto hidden shrink-0 items-center gap-2 rounded-lg bg-[#191F28] xl:flex px-3 py-1.5 font-mono text-[12.5px] text-white hover:bg-black"
      >
        <span className="text-white/40">$</span> {NPX}
        <span className="ml-1 text-white/50">{copied ? "복사됨" : "복사"}</span>
      </button>
    </header>
  );
}
