#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "commander";
import prompts from "prompts";
import { loadRegistry } from "./assets.js";
import { AGENT_LABEL, ALL_AGENTS, detectProject, type Agent } from "./detect.js";
import { applyOps, planAdd, planInit, type FileOp, type OpResult } from "./install.js";
import { PERSONA_PHYSICS, generateAppShell, normalizeSpec } from "./scaffold.js";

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
  .option("-f, --framework <name>", "대상 프레임워크 (v1: flutter)", "flutter")
  .option("-a, --agents <list>", "설치할 에이전트 (claude,cursor,codex)")
  .option("-y, --yes", "질문 없이 기본값으로 진행")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action(async (o: { framework: string; agents?: string; yes?: boolean; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const interactive = !o.yes && process.stdin.isTTY;

    if (o.framework !== "flutter") {
      console.error(c.red(`v1.0은 flutter만 지원합니다. (요청: ${o.framework})`));
      console.error(c.dim("React Native · SwiftUI 는 커뮤니티 PR로 확장 예정입니다."));
      process.exit(1);
    }

    const project = detectProject(root);
    console.log(`\n${c.bold("Tactile")} ${c.dim(`v${pkg.version}`)}  ${c.dim(root)}\n`);

    if (!project.isFlutter) {
      console.log(c.yellow("  ! pubspec.yaml 이 없습니다. Flutter 프로젝트 루트에서 실행하는 것을 권장합니다."));
      if (interactive) {
        const { go } = await prompts({ type: "confirm", name: "go", message: "그래도 설치할까요?", initial: false }, { onCancel: cancel });
        if (!go) cancel();
      }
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

    const ops = planInit({ root, agents, materialImport: project.materialImport });
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);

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
  .option("--dir <dir>", "복사할 폴더", "lib/tactile")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action((ids: string[], o: { dir: string; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const project = detectProject(root);
    const { ops, unknown } = planAdd({ ids, dir: o.dir, materialImport: project.materialImport });
    if (unknown.length) {
      console.error(c.red(`알 수 없는 id: ${unknown.join(", ")}  →  tactile-ui list 로 확인하세요.`));
      process.exit(1);
    }
    console.log();
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);
    console.log();
  });

program
  .command("scaffold")
  .description("앱 스펙(JSON)으로 탭바 + 3개 화면 App Shell 을 생성 (/tactile-scaffold 가 호출)")
  .requiredOption("-s, --spec <file>", "AppSpec JSON 파일 (웹 AI Director 에서 내려받거나 에이전트가 작성)")
  .option("-o, --out <file>", "출력 파일", "lib/tactile/app_shell.dart")
  .option("--no-templates", "모션 템플릿을 함께 복사하지 않음")
  .option("--dry-run", "파일을 쓰지 않고 계획만 출력")
  .option("--cwd <dir>", "프로젝트 루트", process.cwd())
  .action((o: { spec: string; out: string; templates: boolean; dryRun?: boolean; cwd: string }) => {
    const root = resolve(o.cwd);
    const project = detectProject(root);
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(resolve(root, o.spec), "utf8"));
    } catch (e) {
      console.error(c.red(`스펙을 읽을 수 없습니다: ${o.spec} (${(e as Error).message})`));
      process.exit(1);
    }
    const spec = normalizeSpec(raw);
    const ops: FileOp[] = [{ path: o.out, content: generateAppShell(spec, { materialImport: project.materialImport }) }];
    if (o.templates) {
      const dir = o.out.replace(/[\\/][^\\/]+$/, "") || ".";
      ops.push(...planAdd({ ids: ["fintech-wallet"], dir, materialImport: project.materialImport }).ops.filter((x) => !x.path.endsWith("fintech_wallet_kit.dart")));
    }
    const ph = PERSONA_PHYSICS[spec.persona];
    console.log(`\n  ${c.bold(spec.appName)} · ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · ${spec.brandColor}`);
    console.log(`  탭: ${spec.tabs.map((t) => `${t.label}(${t.kind})`).join(" · ")}\n`);
    printResults(applyOps(root, ops, !!o.dryRun), !!o.dryRun);
    console.log(`\n  main.dart:  ${c.blue("void main() => runApp(const TactileAppShell());")}\n`);
  });

program
  .command("list")
  .description("사용 가능한 모션과 스타터 키트")
  .action(() => {
    const reg = loadRegistry();
    console.log(`\n${c.bold("Starter Kits")}`);
    for (const k of reg.kits) console.log(`  ${c.blue(k.kitId.padEnd(26))} ${k.name}`);
    console.log(`\n${c.bold("Motions")}`);
    for (const m of reg.motions) console.log(`  ${c.blue(m.motionId.padEnd(26))} ${m.name} ${c.dim(`[${m.category}]`)}`);
    console.log();
  });

program.parseAsync().catch((e) => {
  console.error(c.red(String(e?.message ?? e)));
  process.exit(1);
});
