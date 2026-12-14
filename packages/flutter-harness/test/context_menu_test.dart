import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/context_menu.dart';

import 'helpers.dart';

void main() {
  late List<String> log;
  setUp(() => log = []);

  Widget host() => screen(Center(
        child: TactileContextMenu(
          actions: [
            TactileMenuAction(label: '답장', icon: Icons.reply_rounded, onTap: () => log.add('답장')),
            TactileMenuAction(label: '삭제', icon: Icons.delete_outline_rounded, onTap: () => log.add('삭제'), destructive: true),
          ],
          child: const SizedBox(width: 200, height: 60, child: Center(child: Text('메시지'))),
        ),
      ));

  testWidgets('짧게 탭하면 열리지 않는다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('메시지'));
    await frames(tester, 30);
    expect(find.text('답장'), findsNothing);
  });

  testWidgets('길게 누르면 메뉴가 열리고, 항목을 고르면 닫히며 실행', (tester) async {
    await pumpPhone(tester, host());
    await tester.longPress(find.text('메시지'));
    await frames(tester, 30);
    expect(find.text('답장'), findsOneWidget);
    expect(find.byType(BackdropFilter), findsOneWidget);

    await tester.tap(find.text('삭제'));
    await frames(tester, 30);
    expect(log, ['삭제']);
    expect(find.text('답장'), findsNothing);
  });

  testWidgets('바깥을 탭하면 아무것도 실행하지 않고 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    await tester.longPress(find.text('메시지'));
    await frames(tester, 30);
    await tester.tapAt(const Offset(20, 60));
    await frames(tester, 30);
    expect(find.text('답장'), findsNothing);
    expect(log, isEmpty);
  });

  testWidgets('화면 아래쪽 요소는 메뉴가 화면 밖으로 나가지 않는다', (tester) async {
    await pumpPhone(
      tester,
      screen(Align(
        alignment: Alignment.bottomCenter,
        child: TactileContextMenu(
          actions: [for (final l in ['하나', '둘', '셋']) TactileMenuAction(label: l, icon: Icons.circle, onTap: () {})],
          child: const SizedBox(width: 200, height: 60, child: Center(child: Text('아래'))),
        ),
      )),
    );
    await tester.longPress(find.text('아래'));
    await frames(tester, 30);
    expect(tester.getRect(find.text('셋')).bottom, lessThan(812));
    expect(tester.getRect(find.text('하나')).top, greaterThan(0));
  });

  testWidgets('스크린리더: 메뉴 항목이 사용자 지정 동작으로 노출된다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    var n = tester.getSemantics(find.text('메시지'));
    while (n.getSemanticsData().customSemanticsActionIds?.isEmpty ?? true) {
      n = n.parent!;
    }
    final labels = n.getSemanticsData().customSemanticsActionIds!.map((i) => CustomSemanticsAction.getAction(i)!.label);
    expect(labels, containsAll(['답장', '삭제']));
    semantics.dispose();
  });
}
