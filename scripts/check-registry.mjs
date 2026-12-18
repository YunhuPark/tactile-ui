// registry.json 이 가리키는 모든 것이 실제로 갖춰져 있는지 확인한다 (의존성 없음).
//   node scripts/check-registry.mjs
// 새 모션 PR 이 CONTRIBUTING.md 의 체크리스트를 빠뜨리면 여기서 이유와 함께 실패한다.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const registry = JSON.parse(read("registry.json"));
const catalog = read("apps/web/lib/catalog.ts");
const screens = read("apps/web/components/screens.tsx");

const CATEGORIES = ["scroll", "gesture", "sheet", "navigation", "data", "delight"];
const STATUS = ["stable", "beta", "planned"];
const HAPTICS = ["lightImpact", "mediumImpact", "heavyImpact", "selectionClick"];
// MOBILE_ANTI_SLOP 규칙(R) + /tactile-audit 체크리스트(T 템플릿 · D 데드엔드 · A 접근성)
const RULES = ["R1", "R2", "R3", "R4", "R5", "R6", "T1", "T2", "T3", "D1", "D2", "A1"];
const ALLOWED_IMPORT = /^(dart:|package:flutter\/|package:material_ui\/|\.{0,2}\/?[a-z0-9_]+\.dart$)/;

const errors = [];
const fail = (id, msg) => errors.push(`  ✗ ${id}: ${msg}`);
const ids = new Set();

function checkTemplate(id, codePath) {
  if (!codePath) return fail(id, "codePath.flutter 가 없습니다");
  if (!codePath.startsWith("packages/skills/templates/flutter/") || !codePath.endsWith(".dart"))
    return fail(id, `codePath.flutter 는 packages/skills/templates/flutter/*.dart 여야 합니다 (${codePath})`);
  if (!existsSync(join(root, codePath))) return fail(id, `템플릿 파일이 없습니다: ${codePath}`);

  const src = read(codePath);
  const lines = src.split("\n");
  if (!lines[0].startsWith("// Tactile")) fail(id, "첫 줄은 '// Tactile · <이름>' 헤더 주석이어야 합니다");
  if (!lines.slice(0, 3).some((l) => l.includes("zero 3rd-party deps")))
    fail(id, "헤더 2~3줄에 'Flutter 3.47+ (material_ui) · zero 3rd-party deps …' 안내가 있어야 합니다");

  const imports = [...src.matchAll(/^import '([^']+)'/gm)].map((m) => m[1]);
  const firstPackage = imports.find((i) => i.startsWith("package:"));
  if (firstPackage !== "package:material_ui/material_ui.dart")
    fail(id, "첫 package import 는 'package:material_ui/material_ui.dart' 여야 합니다 (CLI 가 3.24–3.46 용으로 바꿔 씁니다)");
  for (const i of imports) if (!ALLOWED_IMPORT.test(i)) fail(id, `서드파티 import 금지: ${i}`);

  const test = `packages/flutter-harness/test/${basename(codePath, ".dart")}_test.dart`;
  if (!existsSync(join(root, test))) fail(id, `위젯 테스트가 없습니다: ${test}`);
}

// React Native 템플릿은 선택. 기본 허용은 react · react-native · expo-haptics.
// Reanimated · Gesture Handler 는 registry 의 dependencies["react-native"] 에 적은 템플릿만 import 할 수 있다.
const RN_BASE_IMPORT = /^(react|react-native|expo-haptics|\.\/[A-Za-z]+)$/;
const RN_ALLOWED_DEPS = ["react-native-reanimated", "react-native-gesture-handler"];
const rnFiles = new Set();
/** localFiles: 키트처럼 같은 폴더의 정해진 템플릿만 import 해야 할 때, 허용 파일명 집합 (CLI 가 함께 복사하는 것만) */
function checkRNTemplate(id, codePath, deps = [], localFiles = null, demoDeps = deps) {
  for (const d of deps) if (!RN_ALLOWED_DEPS.includes(d)) fail(id, `허용되지 않은 RN 의존성: ${d} (가능: ${RN_ALLOWED_DEPS.join(", ")})`);
  if (!codePath) return;
  if (!codePath.startsWith("packages/skills/templates/react-native/") || !codePath.endsWith(".tsx"))
    return fail(id, `codePath["react-native"] 는 packages/skills/templates/react-native/*.tsx 여야 합니다 (${codePath})`);
  if (!existsSync(join(root, codePath))) return fail(id, `RN 템플릿 파일이 없습니다: ${codePath}`);
  rnFiles.add(basename(codePath));
  const src = read(codePath);
  const lines = src.split("\n");
  if (!lines[0].startsWith("// Tactile")) fail(id, "RN 템플릿 첫 줄은 '// Tactile · <이름>' 헤더 주석이어야 합니다");
  if (!lines.slice(0, 3).some((l) => l.includes("React Native 0.76+")))
    fail(id, "RN 템플릿 헤더 2~3줄에 'React Native 0.76+ (Expo SDK 52+) · …' 안내가 있어야 합니다");
  const used = new Set();
  for (const m of src.matchAll(/^import [^"]*"([^"]+)"/gm)) {
    const pkg = m[1];
    if (localFiles && pkg.startsWith("./") && !localFiles.has(`${pkg.slice(2)}.tsx`))
      fail(id, `키트가 구성 모션이 아닌 템플릿을 import 합니다: ${pkg} (CLI 가 함께 복사하지 않음 — motions 에 넣거나 키트 안에 직접 구현)`);
    if (RN_BASE_IMPORT.test(pkg)) continue;
    if (deps.includes(pkg)) used.add(pkg);
    else fail(id, `RN 템플릿이 registry 에 적지 않은 패키지를 import 합니다: ${pkg} (dependencies["react-native"] 에 적거나, 허용 목록 밖이면 빼세요)`);
  }
  for (const d of deps) if (!used.has(d)) fail(id, `dependencies 에 적었지만 import 하지 않는 패키지: ${d}`);
  const test = `packages/rn-harness/test/${basename(codePath, ".tsx")}.test.tsx`;
  if (!existsSync(join(root, test))) fail(id, `RN 테스트가 없습니다: ${test}`);
  // 웹 쇼케이스의 'Expo Go로 열기'(Expo Snack)가 App.tsx 로 쓰는 데모
  const demo = `packages/skills/snack/${id}.tsx`;
  if (!existsSync(join(root, demo))) fail(id, `Expo Snack 데모가 없습니다: ${demo}`);
  else {
    const demoSrc = read(demo);
    if (!/export default function App\(/.test(demoSrc)) fail(id, `${demo} 는 export default function App() 이어야 합니다`);
    // Snack 은 dependencies 에 없는 패키지를 막는다 → 데모도 이 id 의 의존성만 쓸 수 있다
    const okPkgs = new Set(["react", "react-native", "expo-haptics", ...demoDeps]);
    for (const m of demoSrc.matchAll(/from "([^".][^"]*)"/g))
      if (!okPkgs.has(m[1])) fail(id, `${demo} 가 의존성 밖의 패키지를 import 합니다: ${m[1]}`);
  }
}

function checkWeb(id) {
  if (!catalog.includes(`"${id}"`)) fail(id, "apps/web/lib/catalog.ts 의 ItemId · ITEMS 에 없습니다");
  if (!screens.includes(`"${id}":`)) fail(id, "apps/web/components/screens.tsx 의 SCREENS 에 데모가 없습니다");
}

for (const m of registry.motions) {
  const id = m.motionId ?? "(motionId 없음)";
  if (!/^[a-z0-9-]+$/.test(id)) fail(id, "motionId 는 kebab-case 여야 합니다");
  if (ids.has(id)) fail(id, "motionId 가 중복됩니다");
  ids.add(id);
  if (!m.name) fail(id, "name 이 없습니다");
  if (!CATEGORIES.includes(m.category)) fail(id, `category 는 ${CATEGORIES.join("|")} 중 하나`);
  if (m.status && !STATUS.includes(m.status)) fail(id, `status 는 ${STATUS.join("|")} 중 하나`);
  if (!m.physics || typeof m.physics !== "object") fail(id, "physics 가 없습니다");
  if (!Array.isArray(m.hapticPattern)) fail(id, "hapticPattern 배열이 없습니다 (없으면 [])");
  for (const h of m.hapticPattern ?? []) {
    if (!h.at) fail(id, "hapticPattern 항목에 at 이 없습니다");
    if (!HAPTICS.includes(h.type)) fail(id, `haptic type 은 ${HAPTICS.join("|")} 중 하나 (${h.type})`);
  }
  for (const r of m.rules ?? []) if (!RULES.includes(r)) fail(id, `알 수 없는 규칙 ${r}`);
  if (m.status === "planned") continue; // 계획 단계는 파일 없이 등록만 가능
  checkTemplate(id, m.codePath?.flutter);
  checkRNTemplate(id, m.codePath?.["react-native"], m.dependencies?.["react-native"]);
  checkWeb(id);
}

for (const k of registry.kits ?? []) {
  const id = k.kitId;
  if (ids.has(id)) fail(id, "kitId 가 motionId 와 겹칩니다");
  ids.add(id);
  for (const m of k.motions ?? [])
    if (!registry.motions.some((x) => x.motionId === m)) fail(id, `키트가 없는 모션을 참조합니다: ${m}`);
  if (k.status === "planned") continue;
  checkTemplate(id, k.codePath?.flutter);
  if (k.codePath?.["react-native"]) {
    const parts = (k.motions ?? []).map((m) => registry.motions.find((x) => x.motionId === m)?.codePath?.["react-native"]);
    if (parts.some((p) => !p)) fail(id, "RN 키트의 구성 모션 중 RN 템플릿이 없는 것이 있습니다");
    // 키트 파일 자체는 외부 패키지를 직접 import 하지 않는다 (필요한 건 구성 템플릿이 가져온다)
    const kitDeps = [...new Set((k.motions ?? []).flatMap((m) => registry.motions.find((x) => x.motionId === m)?.dependencies?.["react-native"] ?? []))];
    checkRNTemplate(id, k.codePath["react-native"], [], new Set(parts.filter(Boolean).map((p) => basename(p))), kitDeps);
  }
  checkWeb(id);
}

// 레지스트리에 없는 RN 템플릿은 CLI 로 설치되지 않으므로 잡아낸다.
for (const f of readdirSync(join(root, "packages/skills/templates/react-native")))
  if (f.endsWith(".tsx") && !rnFiles.has(f)) fail(f, "registry.json 어디에서도 가리키지 않는 RN 템플릿입니다");

const motions = registry.motions.filter((m) => m.status !== "planned").length;
const rn = rnFiles.size;
const kits = (registry.kits ?? []).filter((k) => k.status !== "planned").length;
if (errors.length) {
  console.error(`registry 검사 실패 (${errors.length}건)\n${errors.join("\n")}\n\nCONTRIBUTING.md 의 '새 모션 체크리스트'를 확인하세요.`);
  process.exit(1);
}
console.log(`registry OK — 모션 ${motions} · 키트 ${kits} · React Native ${rn}`);
