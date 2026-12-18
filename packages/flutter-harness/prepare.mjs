// lib/tactile/ 을 실제 사용자와 똑같이 CLI 로 채운다 → 템플릿 + CLI(add · scaffold) 를 함께 검사.
// registry.json 의 모든 모션·키트(planned 제외)를 설치하므로, 새 모션은 registry 에 등록만 하면 여기서 검사된다.
// CLI 는 빌드 때 템플릿을 assets/ 로 복사하므로, 항상 먼저 빌드해 최신 템플릿을 쓴다.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "../cli/dist/index.js");
const run = (...args) => execFileSync(process.execPath, [cli, ...args, "--cwd", here], { stdio: "inherit" });

const win = process.platform === "win32";
execFileSync(win ? "npm.cmd" : "npm", ["run", "build"], { cwd: join(here, "../cli"), stdio: "inherit", shell: win });

const registry = JSON.parse(readFileSync(join(here, "../../registry.json"), "utf8"));
const live = (x) => x.status !== "planned";
const ids = [
  ...registry.motions.filter(live).map((m) => m.motionId),
  ...(registry.kits ?? []).filter(live).map((k) => k.kitId),
];

rmSync(join(here, "lib/tactile"), { recursive: true, force: true });
run("add", ...ids);
run("scaffold", "--spec", join(here, "test/specs/all_kinds.json"), "-o", "lib/tactile/app_shell.dart");
// 골라 넣는 기법을 켠 앱 뼈대도 같은 검사를 받는다. (앞선 22개 · 나머지 9개 · 31개 모두)
run("scaffold", "--spec", join(here, "test/specs/all_motions.json"), "-o", "lib/tactile/app_shell_motions.dart");
run("scaffold", "--spec", join(here, "test/specs/more_motions.json"), "-o", "lib/tactile/app_shell_more.dart");
run("scaffold", "--spec", join(here, "test/specs/every_motion.json"), "-o", "lib/tactile/app_shell_every.dart");
