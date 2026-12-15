// Figma·앱 화면 스크린샷 입력.
// 브라우저 안에서만 처리한다: 줄여서(긴 변 1600px, JPEG) BYOK 비전 모델에 보낼 data URL 을 만들고,
// 키 없는 로컬 진단을 위해 캔버스로 브랜드 색 후보를 뽑는다. 이미지는 어디에도 업로드되지 않는다.

export type ScreenshotInput = {
  name: string;
  /** 비전 모델로 보낼 JPEG data URL (줄인 사본) */
  dataUrl: string;
  width: number;
  height: number;
  /** 채도 높은 색부터, 많이 쓰인 순 (#RRGGBB) */
  colors: string[];
};

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
const MAX_EDGE = 1600;
const MAX_BYTES = 15 * 1024 * 1024;

export const isImageFile = (f: File) => /^image\/(png|jpe?g|webp|gif)$/.test(f.type);

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("이미지를 읽을 수 없습니다."));
    };
    img.src = url;
  });
}

export async function readScreenshot(file: File): Promise<ScreenshotInput> {
  if (!isImageFile(file)) throw new Error("PNG · JPG · WebP · GIF 이미지만 넣을 수 있습니다.");
  if (file.size > MAX_BYTES) throw new Error("이미지가 너무 큽니다(15MB 이하).");
  const img = await loadBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // 투명 PNG 는 흰 배경 위에
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return {
    name: file.name || "screenshot",
    dataUrl: canvas.toDataURL("image/jpeg", 0.85),
    width: w,
    height: h,
    colors: brandColors(img),
  };
}

/** 작은 캔버스로 줄여 색을 4비트씩 묶고, 흰·검·회색을 뺀 뒤 (개수 × 채도) 순으로 고른다. */
export function brandColors(img: CanvasImageSource & { naturalWidth?: number; naturalHeight?: number }, max = 5): string[] {
  const S = 96;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);
  const buckets = new Map<number, { n: number; r: number; g: number; b: number; sat: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b) / 255;
    const mn = Math.min(r, g, b) / 255;
    const l = (mx + mn) / 2;
    const sat = mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
    if (sat < 0.3 || l > 0.9 || l < 0.22) continue; // 배경·글자·회색 테두리·다크 모드 바탕
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0, sat: 0 };
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
    // 선명도(chroma = 최대−최소)의 제곱으로 가중: 그라데이션의 어두운 중간색보다 버튼·칩의 선명한 원색이 앞선다
    e.sat += (mx - mn) ** 2;
    buckets.set(key, e);
  }
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  const minPixels = S * S * 0.004; // 안티에일리어싱 가장자리처럼 면적이 거의 없는 색은 버린다
  // 비슷한 색끼리 묶고(그라데이션·명암 차이), 묶음 순서는 면적 × 선명도², 대표색은 묶음 안에서 가장 선명한 색.
  // 그라데이션 카드의 '평균'인 어두운 중간색 대신 버튼·칩에 쓰인 원래 브랜드 색이 나온다.
  type Member = { rgb: [number, number, number]; chroma: number; score: number };
  const groups: { seed: [number, number, number]; score: number; members: Member[] }[] = [];
  for (const e of [...buckets.values()].filter((x) => x.n >= minPixels).sort((a, b) => b.sat - a.sat)) {
    const rgb: [number, number, number] = [e.r / e.n, e.g / e.n, e.b / e.n];
    const m: Member = { rgb, chroma: (Math.max(...rgb) - Math.min(...rgb)) / 255, score: e.sat };
    const g = groups.find((x) => Math.hypot(x.seed[0] - rgb[0], x.seed[1] - rgb[1], x.seed[2] - rgb[2]) < 72);
    if (g) {
      g.score += m.score;
      g.members.push(m);
    } else groups.push({ seed: rgb, score: m.score, members: [m] });
  }
  return groups
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((g) => {
      const best = g.members.reduce((a, b) => (b.chroma > a.chroma ? b : a));
      return `#${hex(best.rgb[0])}${hex(best.rgb[1])}${hex(best.rgb[2])}`.toUpperCase();
    });
}

/** data URL → { mime, base64 } (Gemini inlineData 용) */
export function splitDataUrl(dataUrl: string): { mime: string; base64: string } {
  const m = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
  if (!m) throw new Error("이미지 데이터가 올바르지 않습니다.");
  return { mime: m[1], base64: m[2] };
}

export const SCREENSHOT_BRIEF = (extra: string) =>
  `Attached is a screenshot of the app's design (a Figma frame or an existing app screen). Read it like a designer: the bottom tab bar labels, screen titles, the main call-to-action, list rows, numbers with units, and the primary brand color (the color of the main buttons / active tab). Use those exact labels where they exist; infer the rest.` +
  (extra.trim() ? `\n\nAdditional notes from the user:\n${extra.trim().slice(0, 6000)}` : "");
