// tactile/ 을 실제 사용자와 똑같이 CLI 로 채운다 → RN 템플릿 + CLI(감지 · add) 를 함께 검사.
// registry.json 에서 React Native 템플릿이 있는 모션·키트를 모두 설치하므로, 새 RN 템플릿은 registry 에 등록만 하면 여기서 검사된다.
// --framework 를 주지 않는다: package.json 의 react-native 의존성으로 자동 감지되는지도 함께 확인한다.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "../cli/dist/index.js");

const win = process.platform === "win32";
execFileSync(win ? "npm.cmd" : "npm", ["run", "build"], { cwd: join(here, "../cli"), stdio: "inherit", shell: win });

const registry = JSON.parse(readFileSync(join(here, "../../registry.json"), "utf8"));
const ids = [...registry.motions.map((m) => [m.motionId, m]), ...(registry.kits ?? []).map((k) => [k.kitId, k])]
  .filter(([, x]) => x.status !== "planned" && x.codePath["react-native"])
  .map(([id]) => id);

rmSync(join(here, "tactile"), { recursive: true, force: true });
execFileSync(process.execPath, [cli, "add", ...ids, "--dir", "tactile", "--cwd", here], { stdio: "inherit" });

// /tactile-scaffold 가 만드는 App Shell 도 같은 템플릿 옆에 생성해 타입 검사·렌더 검사한다(Flutter 하네스와 같은 스펙).
execFileSync(process.execPath, [cli, "scaffold", "--spec", join(here, "../flutter-harness/test/specs/all_kinds.json"), "-o", "tactile/AppShell.tsx", "--no-templates", "--cwd", here], { stdio: "inherit" });
// 골라 넣는 기법을 켠 앱 뼈대 (앞선 22개 · 나머지 9개 · 31개 모두)
for (const [spec, out] of [["all_motions", "AppShellMotions"], ["more_motions", "AppShellMore"], ["every_motion", "AppShellEvery"]]) {
  execFileSync(process.execPath, [cli, "scaffold", "--spec", join(here, `../flutter-harness/test/specs/${spec}.json`), "-o", `tactile/${out}.tsx`, "--no-templates", "--cwd", here], { stdio: "inherit" });
}

// 웹 쇼케이스의 'Expo Go로 열기'가 쓰는 Snack 데모(App.tsx)도 같은 템플릿으로 타입 검사·렌더 검사한다.
// Snack 안에서는 데모가 App.tsx, 템플릿이 tactile/ 에 놓이므로 여기서도 같은 배치로 둔다.
rmSync(join(here, "snack"), { recursive: true, force: true });
mkdirSync(join(here, "snack"));
cpSync(join(here, "../skills/snack"), join(here, "snack"), { recursive: true });
cpSync(join(here, "tactile"), join(here, "snack/tactile"), { recursive: true });
