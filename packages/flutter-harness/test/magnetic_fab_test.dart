import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/magnetic_fab.dart';

import 'helpers.dart';

void main() {
  var taps = 0;
  final fab = GlobalKey<MagneticFabState>();
  setUp(() => taps = 0);

  Widget host() => screen(Stack(children: [
        const Center(child: Text('본문')),
        MagneticFab(key: fab, onPressed: () => taps++, semanticLabel: '새 글', child: const Icon(Icons.edit_rounded)),
      ]));

  Offset center(WidgetTester tester) => tester.getCenter(find.byIcon(Icons.edit_rounded));

  testWidgets('처음엔 오른쪽 아래, 탭하면 onPressed', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    expect(center(tester).dx, closeTo(375 - 16 - 28, 1));
    await tester.tap(find.byIcon(Icons.edit_rounded));
    expect(taps, 1);
  });

  testWidgets('왼쪽 절반에 놓으면 왼쪽 가장자리로 달라붙는다', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    await tester.timedDrag(find.byIcon(Icons.edit_rounded), const Offset(-250, -200), const Duration(milliseconds: 800));
    await frames(tester, 90);
    expect(center(tester).dx, closeTo(16 + 28, 1));
    expect(fab.currentState!.onRight, isFalse);
    expect(taps, 0, reason: '끌기는 탭이 아니다');
  });

  testWidgets('오른쪽 절반이면 다시 오른쪽으로', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    await tester.timedDrag(find.byIcon(Icons.edit_rounded), const Offset(-100, -100), const Duration(milliseconds: 800));
    await frames(tester, 90);
    expect(center(tester).dx, closeTo(375 - 16 - 28, 1));
  });

  testWidgets('스크린리더: 왼쪽으로 옮기기 동작', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await tester.pump();
    final finder = find.semantics.byPredicate((n) => n.label == '새 글');
    final n = finder.evaluate().single;
    final id = n.getSemanticsData().customSemanticsActionIds!
        .firstWhere((i) => CustomSemanticsAction.getAction(i)!.label == '왼쪽으로 옮기기');
    tester.semantics.performAction(finder, SemanticsAction.customAction, args: id);
    await frames(tester, 90);
    expect(fab.currentState!.onRight, isFalse);
    semantics.dispose();
  });
}
