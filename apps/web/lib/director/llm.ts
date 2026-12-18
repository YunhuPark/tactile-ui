// BYOK: 사용자의 API 키로 브라우저에서 사업자 API 를 직접 호출한다.
// 키는 localStorage 에만 있고, 이 앱의 서버로는 절대 보내지 않는다(서버 자체가 없다).
import { ICON_NAMES, SCREEN_KINDS, SHELL_MOTION_IDS } from "@/lib/generated/scaffold";
import { splitDataUrl } from "@/lib/director/image";

export type Provider = "local" | "gemini" | "openai";

export const PROVIDERS: Record<Provider, { label: string; keyHint: string; keyUrl?: string }> = {
  local: { label: "기본 진단 (무료 · 설정 없음)", keyHint: "" },
  gemini: { label: "Google Gemini (내 API 키)", keyHint: "AIza…", keyUrl: "https://aistudio.google.com/apikey" },
  openai: { label: "OpenAI (내 API 키)", keyHint: "sk-…", keyUrl: "https://platform.openai.com/api-keys" },
};

const KEY_STORE = (p: Provider) => `tactile.byok.${p}`;
const MODEL_STORE = (p: Provider) => `tactile.byok.${p}.model`;

export const keyStore = {
  get: (p: Provider) => (typeof window === "undefined" ? "" : localStorage.getItem(KEY_STORE(p)) ?? ""),
  set: (p: Provider, v: string) => (v ? localStorage.setItem(KEY_STORE(p), v) : localStorage.removeItem(KEY_STORE(p))),
  getModel: (p: Provider) => (typeof window === "undefined" ? "" : localStorage.getItem(MODEL_STORE(p)) ?? ""),
  setModel: (p: Provider, v: string) => localStorage.setItem(MODEL_STORE(p), v),
};

export const SYSTEM_PROMPT = `You are Tactile's AI App Director. Read a product brief (PRD, idea, a summary of a static Google Stitch HTML design, or a screenshot of a Figma / app design) for a mobile app and return ONLY a JSON object describing its initial app shell. All user-facing strings must be in the same language as the brief (Korean if the brief is Korean).

Choose "persona":
- "crisp"  = Crisp & Reliable: fintech, payments, productivity, B2B, security — trust and precision.
- "bouncy" = Bouncy & Playful: social, community, commerce, marketplace, games — fun and responsiveness.
- "fluid"  = Fluid & Editorial: content, media, reading, travel, health, lifestyle — calm and immersive.

Choose "look" (how the home screen looks):
- "card"  = white cards on a light background: finance, productivity, booking, utilities.
- "photo" = a big photo on top and photo thumbnails in lists: travel, pets, food, shopping, media, dating, places.
- "bold"  = a deep brand-color block with a large number: sports, games, fitness, investing, learning streaks.

Design 3 tabs (2–4 allowed). Each tab "kind" must be one of:
${Object.entries(SCREEN_KINDS).map(([k, v]) => `- "${k}": ${v}`).join("\n")}
Usually the first tab is "dashboard" and the last is "profile".

JSON shape (no extra keys, no markdown):
{
  "appName": string (<=24 chars),
  "tagline": string (<=60 chars),
  "persona": "crisp" | "bouncy" | "fluid",
  "personaReason": string (one sentence: why this persona, citing the brief),
  "brandColor": "#RRGGBB" (use the design's primary color if a Stitch summary or screenshot shows one),
  "look": "card" | "photo" | "bold",
  "tabs": [{
    "label": string (<=8 chars, bottom tab label),
    "icon": one of ${ICON_NAMES.map((i) => `"${i}"`).join(", ")},
    "kind": "dashboard" | "feed" | "action" | "profile",
    "title": string (<=16), "subtitle": string (<=24, may be ""),
    "sectionLabel": string (<=16, heading above the list),
    "metricLabel": string (<=16, dashboard only), "metricValue": integer, "metricSuffix": string (<=4, e.g. "원", "P", "분"),
    "ctaLabel": string (<=12, the main action verb, e.g. "송금하기"),
    "items": string[] (3–6 realistic list rows for this screen, <=28 chars each)
  }],
  "motions": string[] (2–4 interactions that fit this app, from: ${SHELL_MOTION_IDS.join(", ")})
}

Make every app feel its own: pick tab names, list rows, numbers, brand color and motions that match its purpose and mood. Never reuse generic rows like "item 1" or "new item".`;

function parseJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const m = t.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error("모델 응답에서 JSON 을 찾지 못했습니다.");
  }
}

async function failText(res: Response) {
  let msg = `${res.status} ${res.statusText}`;
  try {
    const j = await res.json();
    msg = j?.error?.message ?? msg;
  } catch {}
  return msg;
}

/** 키로 사용 가능한 모델 목록을 가져온다(모델명을 하드코딩하지 않기 위해). */
export async function listModels(p: Provider, key: string): Promise<string[]> {
  if (p === "gemini") {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
      headers: { "x-goog-api-key": key },
    });
    if (!res.ok) throw new Error(await failText(res));
    const j = (await res.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
    return (j.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent") && /gemini/i.test(m.name) && !/embedding|image|tts|audio|live/i.test(m.name))
      .map((m) => m.name.replace(/^models\//, ""))
      .sort()
      .reverse();
  }
  if (p === "openai") {
    const res = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${key}` } });
    if (!res.ok) throw new Error(await failText(res));
    const j = (await res.json()) as { data?: { id: string }[] };
    return (j.data ?? [])
      .map((m) => m.id)
      .filter((id) => /^(gpt|o\d)/.test(id) && !/audio|realtime|transcribe|tts|image|search|embedding|instruct/.test(id))
      .sort()
      .reverse();
  }
  return [];
}

/** image: 스크린샷 data URL(JPEG). 비전을 지원하는 모델이어야 한다. */
export async function generateSpec(p: Provider, key: string, model: string, brief: string, image?: string): Promise<unknown> {
  if (p === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: "user",
              parts: [
                ...(image ? [{ inlineData: { mimeType: splitDataUrl(image).mime, data: splitDataUrl(image).base64 } }] : []),
                { text: brief },
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
        }),
      },
    );
    if (!res.ok) throw new Error(await failText(res));
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = j.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ?? "";
    return parseJson(text);
  }
  if (p === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          image
            ? { role: "user", content: [{ type: "text", text: brief }, { type: "image_url", image_url: { url: image, detail: "high" } }] }
            : { role: "user", content: brief },
        ],
      }),
    });
    if (!res.ok) throw new Error(await failText(res));
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return parseJson(j.choices?.[0]?.message?.content ?? "");
  }
  throw new Error("로컬 엔진은 generateSpec 을 쓰지 않습니다.");
}
