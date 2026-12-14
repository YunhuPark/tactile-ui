"use client";

import dynamic from "next/dynamic";

// BYOK 키를 localStorage 에서 읽으므로 서버 렌더 없이 브라우저에서만 그린다(하이드레이션 불일치 방지).
export const DirectorLoader = dynamic(() => import("@/components/director"), {
  ssr: false,
  loading: () => <div className="grid h-screen place-items-center text-[13px] text-black/40">AI App Director 불러오는 중…</div>,
});
