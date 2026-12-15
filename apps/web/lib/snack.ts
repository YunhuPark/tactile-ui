import { RN_DEPS, RN_SNACK } from "@/lib/generated/sources";

// Expo Snack 프리뷰 링크. 서버 없이(PRD 6.2) Snack 이 GitHub 원본을 직접 불러온다:
//   App.tsx        ← packages/skills/snack/<id>.tsx  (데모 화면)
//   tactile/*.tsx  ← packages/skills/templates/react-native/*  (CLI 가 복사하는 것과 같은 파일)
// 파일 내용을 URL 에 싣지 않으므로 키트처럼 큰 프로젝트도 링크가 짧다. 기준은 main 브랜치.
// sdkVersion 은 일부러 비워 둔다: 스토어의 Expo Go 는 최신 SDK 하나만 돌리므로, Snack 기본값(= 현재 Expo Go)을 따른다.
const RAW = "https://raw.githubusercontent.com/YunhuPark/tactile-ui/main/packages/skills";

export function hasSnack(id: string): boolean {
  return !!RN_SNACK[id];
}

export function snackUrl(id: string, name: string): string | null {
  const files = RN_SNACK[id];
  if (!files) return null;
  const snackFiles: Record<string, { type: "CODE"; url: string }> = {
    "App.tsx": { type: "CODE", url: `${RAW}/snack/${id}.tsx` },
  };
  for (const f of files) snackFiles[`tactile/${f}`] = { type: "CODE", url: `${RAW}/templates/react-native/${f}` };
  const params = new URLSearchParams({
    name: `Tactile · ${name}`,
    description: `npx tactile-ui add ${id}`,
    dependencies: ["expo-haptics", ...(RN_DEPS[id] ?? [])].join(","),
    platform: "mydevice",
    supportedPlatforms: "mydevice,ios,android,web",
    files: JSON.stringify(snackFiles),
  });
  return `https://snack.expo.dev/?${params.toString()}`;
}
