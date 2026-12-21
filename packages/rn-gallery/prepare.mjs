// rn-harness 가 CLI 로 만든 분야별 첫 화면(tactile/Frame<n>.tsx)과 템플릿을 가져오고, 목록(tactile/gallery.ts)을 만든다.
// 먼저 rn-harness 에서 node prepare.mjs 를 돌려 둔다.
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "../rn-harness/tactile");
rmSync(join(here, "tactile"), { recursive: true, force: true });
cpSync(src, join(here, "tactile"), { recursive: true });

const { RN_FRAME_KINDS } = await import(new URL("../cli/dist/frames-rn.js", import.meta.url));
const { FRAME_KINDS } = await import(new URL("../cli/dist/frames.js", import.meta.url));
const specs = JSON.parse(readFileSync(join(here, "../flutter-harness/test/specs/frames.json"), "utf8")).filter((x) => RN_FRAME_KINDS.includes(FRAME_KINDS[x.frame].kind));
writeFileSync(
  join(here, "tactile/gallery.ts"),
  `// prepare.mjs 가 만든다
${specs.map((_, n) => `import { TactileAppShell as F${n} } from "./Frame${n}";`).join("\n")}

export const SCREENS = [
${specs.map((s, n) => `  { name: ${JSON.stringify(s.frame)}, App: F${n} },`).join("\n")}
];
`,
);
console.log(`gallery: ${specs.length}개`);
