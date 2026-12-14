"use client";

import { useEffect, useState } from "react";

/** Shiki 로 Dart 를 강조한다. 하이라이터는 처음 한 번만 불러온다. */
export function CodeView({ code, lang = "dart" }: { code: string; lang?: "dart" | "tsx" }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    import("shiki").then(({ codeToHtml }) =>
      codeToHtml(code, { lang, theme: "github-light" }).then((h) => alive && setHtml(h)),
    );
    return () => {
      alive = false;
    };
  }, [code, lang]);

  if (!html) {
    return <pre className="code-view whitespace-pre text-black/70">{code}</pre>;
  }
  return <div className="code-view" dangerouslySetInnerHTML={{ __html: html }} />;
}
