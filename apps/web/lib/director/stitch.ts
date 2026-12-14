// Google Stitch(또는 아무 정적 HTML) 시안에서 앱 구조 단서를 뽑는다. 브라우저 전용(DOMParser).

export type StitchSummary = {
  title: string;
  navItems: string[];
  headings: string[];
  buttons: string[];
  colors: string[]; // 많이 쓰인 순, 무채색 제외
  primary?: string;
  text: string;
};

export const looksLikeHtml = (s: string) => /^\s*(<!doctype html|<html|<body|<div|<main|<section)/i.test(s);

function hexOf(raw: string): string | null {
  const h = raw.toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(h)) return h.toUpperCase();
  if (/^#[0-9a-f]{3}$/.test(h)) return ("#" + [...h.slice(1)].map((c) => c + c).join("")).toUpperCase();
  const m = h.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (m) return "#" + [m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase();
  return null;
}

function isChromatic(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min > 40 && max > 60 && min < 235;
}

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

export function parseStitchHtml(html: string): StitchSummary {
  const doc = new DOMParser().parseFromString(html, "text/html");
  // 아이콘 리가처(material-symbols 의 "home" 같은 텍스트)는 라벨이 아니다.
  doc.querySelectorAll('[class*="material"], [class*="icon"], svg, script, style').forEach((el) => el.remove());

  const uniq = (xs: string[], max: number, maxLen: number) =>
    [...new Set(xs.map(clean).filter((x) => x && x.length <= maxLen))].slice(0, max);

  const navEls = doc.querySelectorAll("nav a, nav button, footer a, footer button, [role=tablist] [role=tab]");
  const navItems = uniq([...navEls].map((e) => e.textContent ?? ""), 5, 10);

  const counts = new Map<string, number>();
  for (const m of html.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]+\)/g)) {
    const hex = hexOf(m[0]);
    if (hex && isChromatic(hex)) counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }
  const colors = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 6);
  const primaryRaw = html.match(/["']?primary["']?\s*:\s*["'](#[0-9a-fA-F]{3,6})["']/)?.[1];
  const primary = primaryRaw ? hexOf(primaryRaw) ?? undefined : undefined;

  return {
    title: clean(doc.querySelector("title")?.textContent) || clean(doc.querySelector("h1")?.textContent),
    navItems,
    headings: uniq([...doc.querySelectorAll("h1, h2, h3")].map((e) => e.textContent ?? ""), 12, 40),
    buttons: uniq([...doc.querySelectorAll("button, [role=button], a.btn")].map((e) => e.textContent ?? ""), 12, 20),
    colors,
    primary: primary && isChromatic(primary) ? primary : undefined,
    text: clean(doc.body?.textContent).slice(0, 3000),
  };
}

export function summaryToPrompt(s: StitchSummary): string {
  return [
    `[Stitch HTML 시안 요약]`,
    `제목: ${s.title || "(없음)"}`,
    `하단/상단 내비게이션: ${s.navItems.join(" · ") || "(없음)"}`,
    `제목들: ${s.headings.join(" · ") || "(없음)"}`,
    `버튼 문구: ${s.buttons.join(" · ") || "(없음)"}`,
    `브랜드 색 후보(많이 쓰인 순): ${[s.primary, ...s.colors].filter(Boolean).join(", ") || "(없음)"}`,
    `본문 일부: ${s.text}`,
  ].join("\n");
}
