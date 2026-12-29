import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyOps } from "../dist/install.js";

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), "tactile-boundary-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = join(base, "project"), outside = join(base, "outside");
  mkdirSync(root); mkdirSync(outside);
  writeFileSync(join(outside, "keep.txt"), "original");
  return { root, outside };
}
const op = (path) => ({ path, content: "new" });

test("normal writes and unchanged detection", (t) => {
  const { root } = fixture(t);
  assert.equal(applyOps(root, [op("lib/a.txt")], false)[0].status, "create");
  assert.equal(applyOps(root, [op("lib/a.txt")], false)[0].status, "unchanged");
});
test("reject traversal and preflight entire batch", (t) => {
  const { root, outside } = fixture(t);
  assert.throws(() => applyOps(root, [op("safe.txt"), op("../outside/keep.txt")], false), /Unsafe/);
  assert.equal(existsSync(join(root, "safe.txt")), false);
  assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "original");
});
test("reject absolute and drive-relative paths, including dry run", (t) => {
  const { root, outside } = fixture(t);
  for (const path of [join(outside, "keep.txt"), "C:keep.txt", "C:/keep.txt", "..\\outside\\keep.txt"]) {
    assert.throws(() => applyOps(root, [op(path)], true), /Unsafe/);
  }
});
function symlinkOrSkip(t, target, path, type) {
  try { symlinkSync(target, path, type); return true; }
  catch (e) { if (["EPERM", "EACCES", "ENOSYS"].includes(e.code)) { t.skip(e.code); return false; } throw e; }
}
test("reject linked directory", (t) => {
  const { root, outside } = fixture(t);
  if (!symlinkOrSkip(t, outside, join(root, "linked"), "junction")) return;
  assert.throws(() => applyOps(root, [op("linked/keep.txt")], false), /Unsafe/);
  assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "original");
});
test("reject linked file and dangling link", (t) => {
  const { root, outside } = fixture(t);
  if (!symlinkOrSkip(t, join(outside, "keep.txt"), join(root, "link.txt"), "file")) return;
  if (!symlinkOrSkip(t, join(outside, "missing.txt"), join(root, "dangling.txt"), "file")) return;
  for (const path of ["link.txt", "dangling.txt"]) assert.throws(() => applyOps(root, [op(path)], false), /Unsafe/);
  assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "original");
  assert.equal(existsSync(join(outside, "missing.txt")), false);
});
test("reject hardlinked target", (t) => {
  const { root, outside } = fixture(t);
  try { linkSync(join(outside, "keep.txt"), join(root, "hard.txt")); }
  catch (e) { if (["EPERM", "EACCES", "ENOSYS", "ENOTSUP"].includes(e.code)) { t.skip(e.code); return; } throw e; }
  assert.throws(() => applyOps(root, [op("hard.txt")], false), /Unsafe/);
  assert.equal(readFileSync(join(outside, "keep.txt"), "utf8"), "original");
});
test("dry run preserves filesystem", (t) => {
  const { root } = fixture(t);
  assert.equal(applyOps(root, [op("lib/a.txt")], true)[0].status, "create");
  assert.equal(existsSync(join(root, "lib")), false);
});
