import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** dist/ 옆의 assets/ */
export const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const SKILLS = join(ASSETS, "skills");

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

export type Framework = "flutter" | "react-native";
export const FRAMEWORKS: Framework[] = ["flutter", "react-native"];
export const FRAMEWORK_LABEL: Record<Framework, string> = { flutter: "Flutter", "react-native": "React Native" };

export type CodePath = Partial<Record<Framework, string>>;
/** 템플릿이 import 하는 서드파티 패키지. React Native 는 expo-haptics 가 늘 기본이라 적지 않는다. */
export type Dependencies = Partial<Record<Framework, string[]>>;
export type Motion = {
  motionId: string;
  name: string;
  category: string;
  status: string;
  codePath: CodePath;
  dependencies?: Dependencies;
};

/** 프레임워크마다 모든 템플릿이 기본으로 쓰는 패키지 */
export const BASE_DEPENDENCIES: Record<Framework, string[]> = { flutter: [], "react-native": ["expo-haptics"] };
export type Kit = { kitId: string; name: string; motions: string[]; codePath: CodePath };
export type Registry = { version: string; motions: Motion[]; kits: Kit[] };

export function loadRegistry(): Registry {
  return JSON.parse(read(join(ASSETS, "registry.json")));
}

export function registryRaw(): string {
  return read(join(ASSETS, "registry.json"));
}

/** 프레임워크별 규칙·커맨드 위치. Flutter 는 skills/ 바로 아래, 그 밖은 skills/<framework>/. */
const docsDir = (fw: Framework) => (fw === "flutter" ? SKILLS : join(SKILLS, fw));

export function antiSlop(fw: Framework = "flutter"): string {
  return read(join(docsDir(fw), "MOBILE_ANTI_SLOP.md"));
}

/** commands/*.md → { "tactile-audit": "..." } */
export function commands(fw: Framework = "flutter"): Record<string, string> {
  const dir = join(docsDir(fw), "commands");
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => [f.replace(/\.md$/, ""), read(join(dir, f))]),
  );
}

/** templates/<fw>/* → { "rolling_counter.dart": "..." } / { "RollingCounter.tsx": "..." } */
export function templates(fw: Framework): Record<string, string> {
  const dir = join(SKILLS, "templates", fw);
  const ext = fw === "flutter" ? ".dart" : ".tsx";
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(ext))
      .sort()
      .map((f) => [f, read(join(dir, f))]),
  );
}

export const flutterTemplates = () => templates("flutter");
