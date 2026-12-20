#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import prompts from "prompts";
import { FRAMEWORK_LABEL, FRAMEWORKS, loadRegistry, type Framework } from "./assets.js";
import { AGENT_LABEL, ALL_AGENTS, detectProject, type Agent, type Project } from "./detect.js";
import { applyOps, DEFAULT_DIR, planAdd, planInit, type FileOp, type OpResult } from "./install.js";
import { activeMotions, frameMotions, PERSONA_PHYSICS, RN_SHELL_DEPENDENCIES, generateAppShell, generateRNAppShell, normalizeSpec } from "./scaffold.js";

const pkg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "package.json"), "utf8"));

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: number) => (s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const c = { bold: paint(1), dim: paint(2), green: paint(32), yellow: paint(33), blue: paint(34), red: paint(31) };

function printResults(results: OpResult[], dryRun: boolean) {
  const mark = { create: c.green("+"), update: c.yellow("~"), unchanged: c.dim("=") };
  for (const r of results) console.log(`  ${mark[r.status]} ${r.status === "unchanged" ? c.dim(r.path) : r.path}`);
  const n = (s: OpResult["status"]) => results.filter((r) => r.status === s).length;
  console.log(
    `\n  ${dryRun ? c.yellow("[dry-run] ") : ""}생성 ${n("create")} · 갱신 ${n("update")} · 그대로 ${n("unchanged")}`,
  );
}

function parseAgents(raw: string): Agent[] {
  const list = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const bad = list.filter((a) => !ALL_AGENTS.includes(a as Agent));
  if (bad.length) {
    console.error(c.red(`알 수 없는 에이전트: ${bad.join(", ")} (가능: ${ALL_AGENTS.join(", ")})`));
    process.exit(1);
  }
  return list as Agent[];
}

/** --framework 값을 확인하고, 없으면 프로젝트에서 감지한다(둘 다 없으면 flutter). */
function pickFramework(raw: string | undefined, project: Project): Framework {
  if (raw === undefined) return project.framework ?? "flutter";
  const fw = raw.toLowerCase().replace(/^rn$/, "react-native") as Framework;
  if (!FRAMEWORKS.includes(fw)) {
    console.error(c.red(`지원하지 않는 프레임워크: ${raw} (가능: ${FRAMEWORKS.join(", ")})`));
    console.error(c.dim("SwiftUI 는 커뮤니티 PR로 확장 예정입니다."));
    process.exit(1);
  }
  return fw;
}

const EXPO_HAPTICS_HINT = "npx expo install expo-haptics";

const cancel = () => {
  console.log(c.dim("취소했습니다."));
  process.exit(1);
};

const program = new Command();
program
  .name("tactile-ui")
  .description("AI 코딩 에이전트에 모바일 UX·모션 표준(Mobile Anti-Slop)을 주입합니다.")
  .version(pkg.version);

program
  .command("init")
  .description("현재 프로젝트에 Tactile 규칙·스킬·템플릿을 설치")
  .option("-f, --framework <name>", "대상 프레임워크 (flutter | react-native, 기본: 자동 감지)")
  .option("-a, --agents <list>", "설치할 에이전트 (claude,cursor,codex)")
  .option("-y, --yes", "질문 없이 기본값으로 진행")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action(async (o: { framework?: string; agents?: string; yes?: boolean; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const interactive = !o.yes && process.stdin.isTTY;

    const project = detectProject(root);
    const fw = pickFramework(o.framework, project);
    console.log(`\n${c.bold("Tactile")} ${c.dim(`v${pkg.version}`)}  ${c.dim(root)}\n`);

    if (project.framework !== fw) {
      const want = fw === "flutter" ? "pubspec.yaml 이 없습니다" : "package.json 에 react-native 의존성이 없습니다";
      console.log(c.yellow(`  ! ${want}. ${FRAMEWORK_LABEL[fw]} 프로젝트 루트에서 실행하는 것을 권장합니다.`));
      if (interactive) {
        const { go } = await prompts({ type: "confirm", name: "go", message: "그래도 설치할까요?", initial: false }, { onCancel: cancel });
        if (!go) cancel();
      }
    } else if (fw === "react-native") {
      console.log(`  ${c.green("✓")} React Native 프로젝트 ${c.bold(project.appName ?? "")}${project.isExpo ? c.dim(" (Expo)") : ""}`);
      console.log(
        project.hasExpoHaptics
          ? `  ${c.green("✓")} expo-haptics`
          : c.yellow(`  ! expo-haptics 가 없습니다. 템플릿을 쓰기 전에 설치하세요: ${EXPO_HAPTICS_HINT}`),
      );
    } else {
      console.log(`  ${c.green("✓")} Flutter 프로젝트 ${c.bold(project.appName ?? "")}`);
      console.log(
        `  ${c.green("✓")} Material import: ${
          project.materialImport === "material_ui" ? "package:material_ui (3.47+)" : "package:flutter/material.dart"
        }`,
      );
    }

    let agents: Agent[];
    if (o.agents) agents = parseAgents(o.agents);
    else if (interactive) {
      const res = await prompts(
        {
          type: "multiselect",
          name: "agents",
          message: "어떤 AI 에이전트에 설치할까요?",
          instructions: false,
          hint: "스페이스로 선택, 엔터로 확인",
          min: 1,
          choices: ALL_AGENTS.map((a) => ({
            title: AGENT_LABEL[a],
            value: a,
            selected: project.detectedAgents.length ? project.detectedAgents.includes(a) : true,
          })),
        },
        { onCancel: cancel },
      );
      agents = res.agents;
    } else agents = project.detectedAgents.length ? project.detectedAgents : ALL_AGENTS;

    console.log(`  ${c.green("✓")} 대상: ${agents.map((a) => AGENT_LABEL[a]).join(", ")}\n`);

    const ops = planInit({ root, agents, materialImport: project.materialImport, framework: fw });
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);

    if (fw === "react-native") {
      console.log(`
  ${c.bold("다음 단계")}
  ${c.blue("/tactile-audit app/(tabs)/index.tsx")}   화면의 UX 감점 요인 진단
  ${c.blue("/tactile-polish app/(tabs)/index.tsx")}  스프링·햅틱·시트로 리팩토링
  ${c.blue("npx tactile-ui add slide-to-act")}       모션 템플릿을 ${DEFAULT_DIR[fw]}/ 로 복사
`);
      return;
    }

    console.log(`
  ${c.bold("다음 단계")}
  ${c.blue("/tactile-audit lib/main.dart")}    화면의 UX 감점 요인 진단
  ${c.blue("/tactile-polish lib/main.dart")}   스프링·햅틱·시트로 리팩토링
  ${c.blue("npx tactile-ui add fintech-wallet")} 스타터 키트를 lib/tactile/ 로 복사
`);
  });

program
  .command("add")
  .description("모션/스타터 키트 템플릿을 프로젝트로 복사 (예: add rolling-counter slide-to-act)")
  .argument("<ids...>", "motionId 또는 kitId (tactile-ui list 참고)")
  .option("-f, --framework <name>", "대상 프레임워크 (flutter | react-native, 기본: 자동 감지)")
  .option("--dir <dir>", "복사할 폴더 (기본: Flutter lib/tactile, React Native components/tactile)")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action((ids: string[], o: { framework?: string; dir?: string; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const project = detectProject(root);
    const fw = pickFramework(o.framework, project);
    const { ops, unknown, unsupported, dependencies } = planAdd({ ids, dir: o.dir ?? DEFAULT_DIR[fw], materialImport: project.materialImport, framework: fw });
    if (unknown.length) {
      console.error(c.red(`알 수 없는 id: ${unknown.join(", ")}  →  tactile-ui list 로 확인하세요.`));
      process.exit(1);
    }
    if (unsupported.length) {
      console.error(c.red(`${FRAMEWORK_LABEL[fw]} 템플릿이 아직 없는 id: ${unsupported.join(", ")}  →  tactile-ui list 의 ${fw === "flutter" ? "" : "RN "}표시를 확인하세요.`));
      process.exit(1);
    }
    console.log();
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);
    const missing = dependencies.filter((d) => !project.packages.includes(d));
    if (fw === "react-native" && missing.length) {
      console.log(c.yellow(`\n  ! 이 템플릿에 필요한 패키지가 없습니다: ${missing.join(", ")}`));
      console.log(`    ${c.blue(`npx expo install ${missing.join(" ")}`)}`);
    }
    if (fw === "react-native" && dependencies.includes("react-native-gesture-handler")) {
      console.log(c.dim(`\n  · Gesture Handler 는 앱 루트가 <GestureHandlerRootView style={{ flex: 1 }}> 로 감싸져 있어야 합니다 (expo-router 는 이미 감쌈).`));
    }
    console.log();
  });

program
  .command("scaffold")
  .description("앱 스펙(JSON)으로 탭바 + 2–4개 화면 App Shell 을 생성 (/tactile-scaffold 가 호출)")
  .requiredOption("-s, --spec <file>", "AppSpec JSON 파일 (웹 AI Director 에서 내려받거나 에이전트가 작성)")
  .option("-f, --framework <name>", "flutter | react-native (기본: 프로젝트에서 감지)")
  .option("-o, --out <file>", "출력 파일 (기본: Flutter lib/tactile/app_shell.dart, React Native components/tactile/AppShell.tsx)")
  .option("--no-templates", "모션 템플릿을 함께 복사하지 않음")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action((o: { spec: string; framework?: string; out?: string; templates: boolean; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const project = detectProject(root);
    const fw = pickFramework(o.framework, project);
    const rn = fw === "react-native";
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(resolve(root, o.spec), "utf8"));
    } catch (e) {
      console.error(c.red(`스펙을 읽을 수 없습니다: ${o.spec} (${(e as Error).message})`));
      process.exit(1);
    }
    const spec = normalizeSpec(raw);
    const out = o.out ?? (rn ? `${DEFAULT_DIR[fw]}/AppShell.tsx` : `${DEFAULT_DIR[fw]}/app_shell.dart`);
    const code = rn ? generateRNAppShell(spec) : generateAppShell(spec, { materialImport: project.materialImport });
    const ops: FileOp[] = [{ path: out, content: code }];
    if (o.templates) {
      // 앱 뼈대는 fintech-wallet 키트의 구성 모션 5종(킬러 모션) + 스펙에서 고른 기법으로 조립된다. 키트 파일 자체는 필요 없다.
      const dir = out.replace(/[\\/][^\\/]+$/, "") || ".";
      const kitFile = rn ? "FintechWalletKit.tsx" : "fintech_wallet_kit.dart";
      ops.push(...planAdd({ ids: [...new Set(["fintech-wallet", ...activeMotions(spec), ...frameMotions(spec, fw)])], dir, materialImport: project.materialImport, framework: fw }).ops.filter((x) => !x.path.endsWith(kitFile)));
    }
    const ph = PERSONA_PHYSICS[spec.persona];
    console.log(`\n  ${c.bold(spec.appName)} · ${FRAMEWORK_LABEL[fw]} · ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · ${spec.brandColor}`);
    console.log(`  탭: ${spec.tabs.map((t, i) => `${t.label}(${i === 0 && spec.frame ? `${spec.frame} 화면` : t.kind})`).join(" · ")}\n`);
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);
    if (rn) {
      const missing = RN_SHELL_DEPENDENCIES.filter((d) => !project.packages.includes(d));
      if (missing.length) {
        console.log(`\n  ${c.yellow("!")} 이 앱 뼈대에 필요한 패키지가 없습니다: ${missing.join(", ")}`);
        console.log(`    ${c.blue(`npx expo install ${missing.join(" ")}`)}`);
      }
      console.log(`\n  App.tsx:  ${c.blue(`import { TactileAppShell } from "./${out.replace(/\.tsx$/, "")}";`)}`);
      console.log(`            ${c.blue("export default function App() { return <TactileAppShell />; }")}\n`);
    } else {
      console.log(`\n  main.dart:  ${c.blue("void main() => runApp(const TactileAppShell());")}\n`);
    }
  });

program
  .command("list")
  .description("사용 가능한 모션과 스타터 키트")
  .action(() => {
    const reg = loadRegistry();
    const rn = (has: boolean) => (has ? c.green("RN") : "  ");
    const motionRN = (id: string) => !!reg.motions.find((m) => m.motionId === id)?.codePath["react-native"];
    console.log(`\n${c.bold("Starter Kits")}`);
    for (const k of reg.kits) console.log(`  ${c.blue(k.kitId.padEnd(26))} ${rn(!!k.codePath["react-native"] && k.motions.every(motionRN))} ${k.name}`);
    console.log(`\n${c.bold("Motions")}`);
    for (const m of reg.motions) console.log(`  ${c.blue(m.motionId.padEnd(26))} ${rn(motionRN(m.motionId))} ${m.name} ${c.dim(`[${m.category}]`)}`);
    console.log(c.dim(`\n  모두 Flutter 지원 · RN = React Native 템플릿도 있음 (add 는 프로젝트를 보고 자동 선택, --framework 로 지정)\n`));
  });

program.parseAsync().catch((e) => {
  console.error(c.red(String(e?.message ?? e)));
  process.exit(1);
});
