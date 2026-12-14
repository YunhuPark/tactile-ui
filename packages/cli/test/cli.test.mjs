import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const run = (cwd, ...args) => spawnSync(process.execPath, [BIN, ...args, "--cwd", cwd], { encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });

function project({ materialUi = true, agentsMd, claude = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "tactile-"));
  writeFileSync(
    join(dir, "pubspec.yaml"),
    `name: demo_app\ndependencies:\n  flutter:\n    sdk: flutter\n${materialUi ? "  material_ui: ^1.1.0\n" : ""}`,
  );
  if (agentsMd) writeFileSync(join(dir, "AGENTS.md"), agentsMd);
  if (claude) mkdirSync(join(dir, ".claude"));
  return dir;
}
const read = (dir, p) => readFileSync(join(dir, p), "utf8");

test("init --yes: 감지된 에이전트에만 설치하고 사용자 AGENTS.md 내용을 보존한다", () => {
  const dir = project({ agentsMd: "# My rules\n\nkeep me\n", claude: true });
  const r = run(dir, "init", "--yes");
  assert.equal(r.status, 0, r.stderr);

  assert.ok(existsSync(join(dir, ".tactile/MOBILE_ANTI_SLOP.md")));
  assert.ok(existsSync(join(dir, ".tactile/registry.json")));
  assert.ok(existsSync(join(dir, ".claude/skills/tactile-mobile-anti-slop/SKILL.md")));
  assert.ok(existsSync(join(dir, ".claude/skills/tactile-polish/SKILL.md")));
  assert.ok(!existsSync(join(dir, ".cursor")), "cursor 는 감지되지 않았으므로 설치하지 않는다");

  const agents = read(dir, "AGENTS.md");
  assert.match(agents, /keep me/);
  assert.match(agents, /tactile-ui:start/);
  assert.match(agents, /\/tactile-audit/);

  const skill = read(dir, ".claude/skills/tactile-polish/SKILL.md");
  assert.match(skill, /^---\nname: tactile-polish/);
  assert.match(skill, /\.tactile\/templates\/flutter\//);
  assert.doesNotMatch(skill, /[^/.]templates\/flutter\/rolling/);
});

test("init 재실행은 멱등이다 (블록 중복 없음, 모두 unchanged)", () => {
  const dir = project({ agentsMd: "# Mine\n", claude: true });
  run(dir, "init", "--yes");
  const r = run(dir, "init", "--yes");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /생성 0 · 갱신 0/);
  assert.equal(read(dir, "AGENTS.md").split("tactile-ui:start").length - 1, 1);
});

test("material_ui 가 없는 프로젝트는 flutter/material import 로 설치한다", () => {
  const dir = project({ materialUi: false });
  run(dir, "init", "--yes", "--agents", "cursor");
  const tpl = read(dir, ".tactile/templates/flutter/slide_to_act.dart");
  assert.match(tpl, /import 'package:flutter\/material.dart';/);
  assert.doesNotMatch(tpl, /import .package:material_ui/);
  const rule = read(dir, ".cursor/rules/tactile-anti-slop.mdc");
  assert.match(rule, /^---\ndescription: .+\nglobs: \*\*\/\*\.dart\nalwaysApply: false\n---\n/);
  const cmd = read(dir, ".cursor/commands/tactile-audit.md");
  assert.doesNotMatch(cmd, /^---/);
  assert.doesNotMatch(cmd, /\$ARGUMENTS/);
});

test("--dry-run 은 아무 파일도 쓰지 않는다", () => {
  const dir = project();
  const r = run(dir, "init", "--yes", "--dry-run", "--agents", "claude,cursor,codex");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readdirSync(dir).sort(), ["pubspec.yaml"]);
  assert.match(r.stdout, /\[dry-run\]/);
});

test("flutter 외 프레임워크와 알 수 없는 에이전트는 거부한다", () => {
  const dir = project();
  assert.equal(run(dir, "init", "--yes", "--framework", "react-native").status, 1);
  assert.equal(run(dir, "init", "--yes", "--agents", "copilot").status, 1);
});

test("add fintech-wallet 은 키트와 구성 모션 5종을 함께 복사한다", () => {
  const dir = project();
  const r = run(dir, "add", "fintech-wallet");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readdirSync(join(dir, "lib/tactile")).sort(), [
    "collapsing_sliver_header.dart",
    "fintech_wallet_kit.dart",
    "hero_card.dart",
    "rolling_counter.dart",
    "slide_to_act.dart",
    "snapping_sheet.dart",
  ]);
  assert.equal(run(dir, "add", "nope").status, 1);
});

test("list 는 레지스트리의 모션과 키트를 보여준다", () => {
  const r = spawnSync(process.execPath, [BIN, "list"], { encoding: "utf8" });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /fintech-wallet/);
  assert.match(r.stdout, /rolling-counter/);
});
