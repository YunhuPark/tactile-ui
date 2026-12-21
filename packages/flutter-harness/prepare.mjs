// lib/tactile/ 을 실제 사용자와 똑같이 CLI 로 채운다 → 템플릿 + CLI(add · scaffold) 를 함께 검사.
// registry.json 의 모든 모션·키트(planned 제외)를 설치하므로, 새 모션은 registry 에 등록만 하면 여기서 검사된다.
// CLI 는 빌드 때 템플릿을 assets/ 로 복사하므로, 항상 먼저 빌드해 최신 템플릿을 쓴다.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

// 분야별 첫 화면: 분야마다 앱 뼈대를 만들고(lib/tactile/frame_<n>.dart), 띄워서 눌러 보는 검사(test/frames_test.dart)를 함께 만든다.
const { DART_FRAME_KINDS } = await import(new URL("../cli/dist/frames-dart.js", import.meta.url));
const { FRAME_KINDS } = await import(new URL("../cli/dist/frames.js", import.meta.url));
const specs = JSON.parse(readFileSync(join(here, "test/specs/frames.json"), "utf8")).filter((x) => DART_FRAME_KINDS.includes(FRAME_KINDS[x.frame].kind));
const tmp = join(here, ".tactile/frames");
mkdirSync(tmp, { recursive: true });
specs.forEach((spec, n) => {
  const file = join(tmp, `${n}.json`);
  writeFileSync(file, JSON.stringify(spec));
  run("scaffold", "--spec", file, "-o", `lib/tactile/frame_${n}.dart`, "--no-templates");
});
const dart = (s) => `'${s.replace(/'/g, "\\'")}'`;
writeFileSync(
  join(here, "test/frames_test.dart"),
  `// prepare.mjs 가 만든다 — 분야별 첫 화면을 띄우고, 화면 안의 눌리는 것을 차례로 눌러 본다.
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
${specs.map((_, n) => `import 'package:tactile_harness/tactile/frame_${n}.dart' as f${n};`).join("\n")}

import 'helpers.dart';

Future<void> poke(WidgetTester tester, List<String> tabs) async {
  await tester.pump(const Duration(seconds: 2));
  await frames(tester, 30);
  final frame = find.byWidgetPredicate((w) => w.runtimeType.toString() == '_Frame');
  expect(frame, findsOneWidget);
  final taps = find.descendant(of: frame, matching: find.byWidgetPredicate((w) => w is GestureDetector || w is InkWell || w is ButtonStyleButton)).hitTestable();
  final n = taps.evaluate().length;
  for (var i = 0; i < n && i < 10; i++) {
    final now = find.descendant(of: frame, matching: find.byWidgetPredicate((w) => w is GestureDetector || w is InkWell || w is ButtonStyleButton)).hitTestable();
    if (i >= now.evaluate().length) break;
    await tester.tap(now.at(i), warnIfMissed: false);
    await frames(tester, 40);
  }
  await tester.pump(const Duration(seconds: 3));
  await frames(tester, 30);
  // 다른 탭에 갔다가 돌아와도 그대로 있다. 탭바가 세그먼트(끈적한 선택 탭)이면 탭 이름을 누른다.
  final nav = find.byType(NavigationDestination);
  Finder tab(int i) => nav.evaluate().length > i ? nav.at(i) : find.text(tabs[i]).last;
  await tester.tap(tab(1));
  await frames(tester, 30);
  await tester.tap(tab(0));
  await frames(tester, 30);
  expect(tester.takeException(), isNull);
}

void main() {
${specs.map((s, n) => `  testWidgets(${dart(`${s.frame} 화면`)}, (tester) async {
    await pumpPhone(tester, const f${n}.TactileAppShell());
    await poke(tester, [${s.tabs.map((t) => dart(t.label)).join(", ")}]);
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 5));
  });`).join("\n")}
}
`,
);

// 폰 브라우저에서 손짓을 직접 시험하는 모음 앱(lib/gallery.dart). flutter build web -t lib/gallery.dart 로 웹에 올린다.
writeFileSync(
  join(here, "lib/gallery.dart"),
  `// prepare.mjs 가 만든다 — 분야별 첫 화면을 골라 띄우는 모음 앱. 웹으로 빌드해 폰에서 손짓을 시험한다.
import 'package:material_ui/material_ui.dart';
${specs.map((_, n) => `import 'tactile/frame_${n}.dart' as f${n};`).join("\n")}

const _names = <String>[${specs.map((s) => dart(s.frame)).join(", ")}];

Widget _app(int i) {
  switch (i) {
${specs.map((_, n) => `    case ${n}:\n      return const f${n}.TactileAppShell();`).join("\n")}
  }
  return const SizedBox();
}

void main() => runApp(const Gallery());

class Gallery extends StatefulWidget {
  const Gallery({super.key});

  @override
  State<Gallery> createState() => _GalleryState();
}

class _GalleryState extends State<Gallery> {
  int? _open;

  @override
  Widget build(BuildContext context) {
    final open = _open;
    if (open != null) {
      return Directionality(
        textDirection: TextDirection.ltr,
        child: Stack(
          children: [
            Positioned.fill(child: KeyedSubtree(key: ValueKey(open), child: _app(open))),
            Positioned(
              right: 10,
              bottom: 96,
              child: GestureDetector(
                onTap: () => setState(() => _open = null),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.55), borderRadius: BorderRadius.circular(20)),
                  child: const Text('목록', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700, decoration: TextDecoration.none)),
                ),
              ),
            ),
          ],
        ),
      );
    }
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      home: Scaffold(
        appBar: AppBar(title: Text('Flutter · 분야 \${_names.length}개')),
        body: ListView.builder(
          itemCount: _names.length,
          itemBuilder: (context, i) => ListTile(
            title: Text(_names[i]),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => setState(() => _open = i),
          ),
        ),
      ),
    );
  }
}
`,
);

