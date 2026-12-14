import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Framework } from "./assets.js";

export type Agent = "claude" | "cursor" | "codex";
export const ALL_AGENTS: Agent[] = ["claude", "cursor", "codex"];
export const AGENT_LABEL: Record<Agent, string> = {
  claude: "Claude Code",
  cursor: "Cursor",
  codex: "Codex (AGENTS.md)",
};

export type MaterialImport = "material_ui" | "flutter";

export type Project = {
  root: string;
  /** pubspec.yaml → flutter, package.json 의 react-native 의존성 → react-native */
  framework?: Framework;
  isFlutter: boolean;
  /** React Native 프로젝트에 expo-haptics 가 이미 있는지 */
  hasExpoHaptics: boolean;
  /** package.json 의 dependencies + devDependencies 이름 */
  packages: string[];
  isExpo: boolean;
  appName?: string;
  materialImport: MaterialImport;
  detectedAgents: Agent[];
};

export function detectProject(root: string): Project {
  const pubspecPath = join(root, "pubspec.yaml");
  const isFlutter = existsSync(pubspecPath);
  const pubspec = isFlutter ? readFileSync(pubspecPath, "utf8") : "";

  // Flutter 3.47+ 프로젝트는 flutter create 가 material_ui 를 의존성으로 넣는다.
  // 없으면 어느 버전에서도 컴파일되는 package:flutter/material.dart 를 쓴다.
  const materialImport: MaterialImport = /^\s+material_ui\s*:/m.test(pubspec) ? "material_ui" : "flutter";

  let pkg: { name?: string; dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = {};
  try {
    pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  } catch {
    /* package.json 없음 */
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const isRN = "react-native" in deps;
  const framework: Framework | undefined = isFlutter ? "flutter" : isRN ? "react-native" : undefined;

  const detectedAgents: Agent[] = [];
  if (existsSync(join(root, ".claude")) || existsSync(join(root, "CLAUDE.md"))) detectedAgents.push("claude");
  if (existsSync(join(root, ".cursor")) || existsSync(join(root, ".cursorrules"))) detectedAgents.push("cursor");
  if (existsSync(join(root, "AGENTS.md")) || existsSync(join(root, ".codex"))) detectedAgents.push("codex");

  return {
    root,
    framework,
    isFlutter,
    hasExpoHaptics: "expo-haptics" in deps,
    packages: Object.keys(deps),
    isExpo: "expo" in deps,
    appName: isFlutter ? pubspec.match(/^name:\s*([\w-]+)/m)?.[1] : pkg.name,
    materialImport,
    detectedAgents,
  };
}
