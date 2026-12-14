import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** dist/ 옆의 assets/ */
export const ASSETS = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const SKILLS = join(ASSETS, "skills");

const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

export type Motion = {
  motionId: string;
  name: string;
  category: string;
  status: string;
  codePath: { flutter?: string };
};
export type Kit = { kitId: string; name: string; motions: string[]; codePath: { flutter?: string } };
export type Registry = { version: string; motions: Motion[]; kits: Kit[] };

export function loadRegistry(): Registry {
  return JSON.parse(read(join(ASSETS, "registry.json")));
}

export function registryRaw(): string {
  return read(join(ASSETS, "registry.json"));
}

export function antiSlop(): string {
  return read(join(SKILLS, "MOBILE_ANTI_SLOP.md"));
}

/** commands/*.md → { "tactile-audit": "..." } */
export function commands(): Record<string, string> {
  const dir = join(SKILLS, "commands");
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .sort()
      .map((f) => [f.replace(/\.md$/, ""), read(join(dir, f))]),
  );
}

/** templates/flutter/*.dart → { "rolling_counter.dart": "..." } */
export function flutterTemplates(): Record<string, string> {
  const dir = join(SKILLS, "templates", "flutter");
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".dart"))
      .sort()
      .map((f) => [f, read(join(dir, f))]),
  );
}
