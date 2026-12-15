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

test("지원하지 않는 프레임워크와 알 수 없는 에이전트는 거부한다", () => {
  const dir = project();
  assert.equal(run(dir, "init", "--yes", "--framework", "swiftui").status, 1);
  assert.equal(run(dir, "init", "--yes", "--agents", "copilot").status, 1);
});

function rnProject({ haptics = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "tactile-rn-"));
  const dependencies = { expo: "~54.0.0", react: "19.1.0", "react-native": "0.81.5", ...(haptics ? { "expo-haptics": "~15.0.7" } : {}) };
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "rn-demo", dependencies }));
  return dir;
}

test("React Native 프로젝트는 자동 감지해 RN 규칙·커맨드·템플릿을 설치한다", () => {
  const dir = rnProject();
  const r = run(dir, "init", "--yes", "--agents", "claude,cursor,codex");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /React Native 프로젝트 rn-demo/);
  assert.match(r.stdout, /npx expo install expo-haptics/);

  assert.match(read(dir, ".tactile/MOBILE_ANTI_SLOP.md"), /React Native · Expo/);
  assert.ok(existsSync(join(dir, ".tactile/templates/react-native/SlideToAct.tsx")));
  assert.ok(!existsSync(join(dir, ".tactile/templates/flutter")), "Flutter 템플릿은 설치하지 않는다");
  assert.deepEqual(readdirSync(join(dir, ".tactile/commands")).sort(), ["tactile-audit.md", "tactile-flow.md", "tactile-polish.md", "tactile-scaffold.md"]);
  assert.match(read(dir, ".claude/skills/tactile-scaffold/SKILL.md"), /components\/tactile\/AppShell\.tsx/);
  assert.match(read(dir, ".claude/skills/tactile-flow/SKILL.md"), /sharedTransitionTag` 는 쓰지 않는다/);

  const skill = read(dir, ".claude/skills/tactile-polish/SKILL.md");
  assert.match(skill, /\.tactile\/templates\/react-native\//);
  assert.match(read(dir, ".cursor/rules/tactile-anti-slop.mdc"), /globs: \*\*\/\*\.\{tsx,ts,jsx,js\}/);
  assert.match(read(dir, "AGENTS.md"), /React Native UI 코드/);
  assert.match(read(dir, "AGENTS.md"), /components\/tactile\//);
});

test("RN add: components/tactile 로 복사하고, 모르는 id 는 거부한다", () => {
  const dir = rnProject({ haptics: true });
  const r = run(dir, "add", "slide-to-act", "rolling-counter");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readdirSync(join(dir, "components/tactile")).sort(), ["RollingCounter.tsx", "SlideToAct.tsx"]);
  assert.doesNotMatch(r.stdout, /expo-haptics/, "이미 설치돼 있으면 안내하지 않는다");

  const bad = run(dir, "add", "no-such-motion");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /알 수 없는 id: no-such-motion/);

  // 8개 키트 모두 RN 화면이 있다
  const market = run(dir, "add", "local-market");
  assert.equal(market.status, 0, market.stderr);
  for (const f of ["LocalMarketKit.tsx", "ParallaxCard.tsx", "SwipeActionRow.tsx", "PinchZoom.tsx", "SnappingSheet.tsx"])
    assert.ok(existsSync(join(dir, "components/tactile", f)), f);

  // RN 키트: 키트 화면 + 구성 모션을 함께, 구성 모션의 의존성을 합쳐 안내
  const kit = run(dir, "add", "social-discovery");
  assert.equal(kit.status, 0, kit.stderr);
  for (const f of ["SocialDiscoveryKit.tsx", "SwipeCardDeck.tsx", "ConfettiBurst.tsx", "ContextMenu.tsx"])
    assert.ok(existsSync(join(dir, "components/tactile", f)), f);
  assert.match(kit.stdout, /npx expo install react-native-gesture-handler react-native-reanimated/);

  // Reanimated · Gesture Handler 가 필요한 템플릿은 없는 패키지만 골라 설치 명령을 알려 준다
  const hero = run(dir, "add", "hero-card");
  assert.equal(hero.status, 0, hero.stderr);
  assert.match(hero.stdout, /npx expo install react-native-gesture-handler react-native-reanimated/);
  assert.doesNotMatch(hero.stdout, /install[^\n]*expo-haptics/, "이미 있는 expo-haptics 는 빼고 안내");
  assert.match(hero.stdout, /GestureHandlerRootView/);
  assert.doesNotMatch(run(dir, "add", "spring-toggle").stdout, /npx expo install/, "기본 API 템플릿은 추가 패키지 없음");

  // 명시하면 같은 프로젝트에도 Flutter 템플릿을 받을 수 있다
  assert.equal(run(dir, "add", "rubber-band-refresh", "--framework", "flutter").status, 0);
  assert.ok(existsSync(join(dir, "lib/tactile/rubber_band_refresh.dart")));
  assert.equal(run(dir, "add", "rubber-band-refresh").status, 0, "자동 감지로는 RN 템플릿");
  assert.ok(existsSync(join(dir, "components/tactile/RubberBandRefresh.tsx")));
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
  assert.match(r.stdout, /slide-to-act\s+RN /);
  assert.match(r.stdout, /hero-card\s+RN /);
  assert.match(r.stdout, /rubber-band-refresh\s+RN /);
  assert.match(r.stdout, /fintech-wallet\s+RN /);
  for (const k of ["local-market", "health-habit", "media-reader", "ai-assistant"]) assert.match(r.stdout, new RegExp(`${k}\\s+RN `));
});

test("RN scaffold: AppShell.tsx + 구성 모션 5개, 빠진 패키지만 설치 안내", () => {
  const dir = rnProject({ haptics: true });
  writeFileSync(join(dir, "spec.json"), JSON.stringify({ appName: "동네장터", persona: "bouncy", brandColor: "#FF6F0F", tabs: [{ kind: "dashboard", label: "홈" }, { kind: "feed", label: "채팅" }] }));
  const r = run(dir, "scaffold", "--spec", "spec.json");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /React Native · Bouncy & Playful/);
  assert.match(r.stdout, /npx expo install react-native-reanimated react-native-gesture-handler/);
  assert.doesNotMatch(r.stdout, /install[^\n]*expo-haptics/);
  assert.match(r.stdout, /import \{ TactileAppShell \} from "\.\/components\/tactile\/AppShell";/);
  const files = readdirSync(join(dir, "components/tactile")).sort();
  assert.deepEqual(files, ["AppShell.tsx", "CollapsingHeader.tsx", "HeroCard.tsx", "RollingCounter.tsx", "SlideToAct.tsx", "SnappingSheet.tsx"]);
  const code = read(dir, "components/tactile/AppShell.tsx");
  assert.match(code, /const SPRING = \{ stiffness: 400, damping: 18, mass: 1 \};/);
  assert.match(code, /const BRAND = "#FF6F0F";/);
  // --framework 로 강제하면 Flutter 프로젝트가 아니어도 Dart 를 만든다
  assert.equal(run(dir, "scaffold", "--spec", "spec.json", "--framework", "flutter", "--dry-run").status, 0);
});
