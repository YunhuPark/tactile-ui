// lib/tactile/ 을 실제 사용자와 똑같이 CLI 로 채운다 → 템플릿 + CLI(add · scaffold) 를 함께 검사.
// CLI 는 빌드 때 템플릿을 assets/ 로 복사하므로, 항상 먼저 빌드해 최신 템플릿을 쓴다.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "../cli/dist/index.js");
const run = (...args) => execFileSync(process.execPath, [cli, ...args, "--cwd", here], { stdio: "inherit" });

execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], { cwd: join(here, "../cli"), stdio: "inherit", shell: process.platform === "win32" });

rmSync(join(here, "lib/tactile"), { recursive: true, force: true });
run("add", "fintech-wallet");
run("scaffold", "--spec", join(here, "test/specs/all_kinds.json"), "-o", "lib/tactile/app_shell.dart");
