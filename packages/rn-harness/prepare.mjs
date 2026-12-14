// tactile/ 을 실제 사용자와 똑같이 CLI 로 채운다 → RN 템플릿 + CLI(감지 · add) 를 함께 검사.
// registry.json 에서 React Native 템플릿이 있는 모션·키트를 모두 설치하므로, 새 RN 템플릿은 registry 에 등록만 하면 여기서 검사된다.
// --framework 를 주지 않는다: package.json 의 react-native 의존성으로 자동 감지되는지도 함께 확인한다.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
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
