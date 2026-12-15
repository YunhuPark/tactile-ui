// 모노레포의 packages/skills 와 registry.json 을 CLI 패키지 안(assets/)으로 복사한다.
// npm 에 배포되는 것은 이 사본이다.
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(cli, "..", "..");
const out = join(cli, "assets");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// snack/ 은 웹 쇼케이스의 Expo Snack 데모라 CLI 사용자에게는 필요 없다.
const skills = join(root, "packages", "skills");
cpSync(skills, join(out, "skills"), { recursive: true, filter: (src) => !src.startsWith(join(skills, "snack")) });
cpSync(join(root, "registry.json"), join(out, "registry.json"));
console.log("assets copied");
