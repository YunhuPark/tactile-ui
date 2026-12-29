import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep, win32 } from "node:path";
import { antiSlop, BASE_DEPENDENCIES, commands, FRAMEWORK_LABEL, loadRegistry, registryRaw, templates, type Framework } from "./assets.js";
import type { Agent, MaterialImport } from "./detect.js";

export type FileOp = { path: string; content: string };
export type OpStatus = "create" | "update" | "unchanged";
export type OpResult = { path: string; status: OpStatus };

export const MARK_START = "<!-- tactile-ui:start -->";
export const MARK_END = "<!-- tactile-ui:end -->";
const HOME = ".tactile";

export function splitFrontmatter(md: string): { fm: Record<string, string>; body: string } {
  const m = md.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { fm: {}, body: md };
  const fm: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  return { fm, body: md.slice(m[0].length) };
}

/** 스킬 문서 안의 상대 경로를 설치 위치(.tactile/)로 바꾼다. */
export function rewritePaths(md: string): string {
  return md
    .split("\n")
    .map((line) =>
      line.startsWith("#")
        ? line
        : line
            .replace(/(?<![\w./-])templates\/(flutter|react-native)\//g, `${HOME}/templates/$1/`)
            .replace(/(?<![\w./-])commands\/(tactile-[\w-]+\.md)/g, `${HOME}/commands/$1`)
            .replace(/(?<![\w./-])MOBILE_ANTI_SLOP\.md/g, `${HOME}/MOBILE_ANTI_SLOP.md`),
    )
    .join("\n");
}

/** 3.47 미만 프로젝트면 material_ui import 를 flutter/material 로 되돌린다. */
export function adaptTemplate(src: string, materialImport: MaterialImport, fw: Framework = "flutter"): string {
  if (fw !== "flutter" || materialImport === "material_ui") return src;
  return src.replace("import 'package:material_ui/material_ui.dart';", "import 'package:flutter/material.dart';");
}

/** 프레임워크마다 템플릿을 복사해 둘 기본 폴더 */
export const DEFAULT_DIR: Record<Framework, string> = { flutter: "lib/tactile", "react-native": "components/tactile" };

export function codexBlock(cmdNames: string[], fw: Framework = "flutter"): string {
  return [
    MARK_START,
    "## Tactile — 모바일 UX 규칙 (tactile-ui init 으로 생성됨, 이 블록은 재실행 시 덮어씀)",
    "",
    `${FRAMEWORK_LABEL[fw]} UI 코드를 쓰거나 고칠 때는 항상 \`${HOME}/MOBILE_ANTI_SLOP.md\` 를 먼저 읽고 그 규칙을 따른다.`,
    `모션·시트·숫자 표시가 필요하면 새로 짜지 말고 \`${HOME}/templates/${fw}/\` 의 파일을 \`${DEFAULT_DIR[fw]}/\` 로 복사해 쓴다.`,
    "",
    "사용자가 아래 커맨드를 입력하면 해당 파일의 절차를 그대로 수행한다.",
    "",
    ...cmdNames.map((n) => `- \`/${n}\` → \`${HOME}/commands/${n}.md\``),
    MARK_END,
  ].join("\n");
}

export function mergeAgentsMd(existing: string | null, block: string): string {
  if (!existing) return block + "\n";
  const s = existing.indexOf(MARK_START);
  const e = existing.indexOf(MARK_END);
  if (s >= 0 && e > s) return existing.slice(0, s) + block + existing.slice(e + MARK_END.length);
  return existing.replace(/\s*$/, "") + "\n\n" + block + "\n";
}

export function planInit(opts: { root: string; agents: Agent[]; materialImport: MaterialImport; framework?: Framework }): FileOp[] {
  const fw = opts.framework ?? "flutter";
  const ops: FileOp[] = [];
  const cmds = commands(fw);
  const constitution = rewritePaths(antiSlop(fw));

  // 공통 원본
  ops.push({ path: `${HOME}/MOBILE_ANTI_SLOP.md`, content: constitution });
  for (const [name, md] of Object.entries(cmds)) {
    ops.push({ path: `${HOME}/commands/${name}.md`, content: rewritePaths(md) });
  }
  for (const [file, src] of Object.entries(templates(fw))) {
    ops.push({ path: `${HOME}/templates/${fw}/${file}`, content: adaptTemplate(src, opts.materialImport, fw) });
  }
  ops.push({ path: `${HOME}/registry.json`, content: registryRaw() });

  if (opts.agents.includes("claude")) {
    const { fm } = splitFrontmatter(constitution);
    ops.push({ path: `.claude/skills/${fm.name ?? "tactile-mobile-anti-slop"}/SKILL.md`, content: constitution });
    for (const [name, md] of Object.entries(cmds)) {
      ops.push({ path: `.claude/skills/${name}/SKILL.md`, content: rewritePaths(md) });
    }
  }

  if (opts.agents.includes("cursor")) {
    const { fm, body } = splitFrontmatter(constitution);
    ops.push({
      path: ".cursor/rules/tactile-anti-slop.mdc",
      content: `---\ndescription: ${fm.description ?? "Tactile mobile UX rules"}\nglobs: ${fw === "flutter" ? "**/*.dart" : "**/*.{tsx,ts,jsx,js}"}\nalwaysApply: false\n---\n${body}`,
    });
    for (const [name, md] of Object.entries(cmds)) {
      const { body: cmdBody } = splitFrontmatter(rewritePaths(md));
      ops.push({
        path: `.cursor/commands/${name}.md`,
        content: cmdBody.replaceAll("$ARGUMENTS", "사용자가 커맨드 뒤에 적은 인자"),
      });
    }
  }

  if (opts.agents.includes("codex")) {
    const p = safeProjectFile(opts.root, "AGENTS.md");
    const existing = existsSync(p) ? readFileSync(p, "utf8") : null;
    ops.push({ path: "AGENTS.md", content: mergeAgentsMd(existing, codexBlock(Object.keys(cmds), fw)) });
  }

  return ops;
}

/**
 * id(모션 또는 키트) → 복사할 템플릿 파일 목록. 키트는 구성 모션을 함께 가져온다.
 * unsupported: 레지스트리에는 있지만 이 프레임워크 템플릿이 아직 없는 id (키트는 구성 모션 중 하나라도 없으면).
 */
export function resolveTemplates(
  ids: string[],
  fw: Framework = "flutter",
): { files: string[]; unknown: string[]; unsupported: string[]; dependencies: string[] } {
  const reg = loadRegistry();
  const files = new Set<string>();
  const deps = new Set<string>();
  const depsOf = (id: string) => reg.motions.find((x) => x.motionId === id)?.dependencies?.[fw] ?? [];
  const unknown: string[] = [];
  const unsupported: string[] = [];
  const fileOf = (p?: string) => p?.split("/").pop();
  const motionFile = (id: string) => fileOf(reg.motions.find((x) => x.motionId === id)?.codePath[fw]);

  for (const id of ids) {
    const motion = reg.motions.find((m) => m.motionId === id);
    const kit = reg.kits.find((k) => k.kitId === id);
    if (motion) {
      const f = motionFile(id);
      if (f) {
        files.add(f);
        for (const d of depsOf(id)) deps.add(d);
      } else unsupported.push(id);
    } else if (kit) {
      const f = fileOf(kit.codePath[fw]);
      const parts = kit.motions.map(motionFile);
      if (!f || parts.some((p) => !p)) {
        unsupported.push(id);
        continue;
      }
      files.add(f);
      for (const p of parts) files.add(p!);
      for (const m of kit.motions) for (const d of depsOf(m)) deps.add(d);
    } else unknown.push(id);
  }
  if (files.size) for (const d of BASE_DEPENDENCIES[fw]) deps.add(d);
  return { files: [...files], unknown, unsupported, dependencies: [...deps].sort() };
}

export function planAdd(opts: { ids: string[]; dir: string; materialImport: MaterialImport; framework?: Framework }) {
  const fw = opts.framework ?? "flutter";
  const { files, unknown, unsupported, dependencies } = resolveTemplates(opts.ids, fw);
  const tpl = templates(fw);
  const ops: FileOp[] = files.map((f) => ({
    path: `${opts.dir.replace(/\/$/, "")}/${f}`,
    content: adaptTemplate(tpl[f], opts.materialImport, fw),
  }));
  return { ops, unknown, unsupported, dependencies };
}

/** Reject writes through links or outside the explicitly selected project root. */
function safeProjectFile(root: string, path: string): string {
  const base = realpathSync(root);
  if (!path || isAbsolute(path) || win32.isAbsolute(path) || path.includes(":") ||
      path.includes("\0") || path.split(/[\\/]/).includes("..")) {
    throw new Error(`Unsafe project path: ${path}`);
  }
  const abs = resolve(base, path);
  const rel = relative(base, abs);
  if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error(`Unsafe project path: ${path}`);
  }
  let current = base;
  const parts = rel.split(sep);
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const st = lstatSync(current, { throwIfNoEntry: false });
    if (!st) break;
    const last = index === parts.length - 1;
    if (st.isSymbolicLink() || (last ? !st.isFile() || st.nlink > 1 : !st.isDirectory())) {
      throw new Error(`Unsafe project path: ${path}`);
    }
  }
  return abs;
}

export function applyOps(root: string, ops: FileOp[], dryRun: boolean): OpResult[] {
  // Validate the entire batch before reading or writing any target.
  for (const op of ops) safeProjectFile(root, op.path);
  return ops.map(({ path, content }) => {
    const abs = safeProjectFile(root, path);
    const before = existsSync(abs) ? readFileSync(abs, "utf8") : null;
    const status: OpStatus = before === null ? "create" : before === content ? "unchanged" : "update";
    if (!dryRun && status !== "unchanged") {
      mkdirSync(dirname(abs), { recursive: true });
      safeProjectFile(root, path);
      writeFileSync(abs, content);
    }
    return { path, status };
  });
}
