import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/swipe_action_row.dart';

import 'helpers.dart';

void main() {
  late List<String> log;
  setUp(() => log = []);

  Widget host({bool fullSwipe = true}) => screen(Column(children: [
        SwipeActionRow(
          fullSwipe: fullSwipe,
          actions: [
            SwipeAction(label: '삭제', icon: Icons.delete_rounded, color: Colors.red, onTap: () => log.add('삭제')),
            SwipeAction(label: '보관', icon: Icons.archive_rounded, color: Colors.grey, onTap: () => log.add('보관')),
          ],
          child: const SizedBox(height: 72, child: Center(child: Text('메시지'))),
        ),
      ]));

  SwipeActionRowState row(WidgetTester tester) => tester.state(find.byType(SwipeActionRow));

  testWidgets('조금 밀면 액션이 열린 위치에 걸리고, 액션을 탭하면 실행 후 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('메시지'), const Offset(-120, 0), const Duration(milliseconds: 400));
    await frames(tester);
    expect(row(tester).isOpen, isTrue);
    expect(log, isEmpty);

    await tester.tap(find.text('보관'));
    await frames(tester);
    expect(log, ['보관']);
    expect(row(tester).isOpen, isFalse);
  });

  testWidgets('살짝 밀고 놓으면 제자리로 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('메시지'), const Offset(-30, 0), const Duration(milliseconds: 400));
    await frames(tester);
    expect(row(tester).isOpen, isFalse);
    expect(tester.getCenter(find.text('메시지')).dx, closeTo(187.5, 1));
  });

  testWidgets('끝까지 밀면(60% 이상) 첫 번째 액션이 바로 실행된다', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('메시지'), const Offset(-300, 0), const Duration(milliseconds: 500));
    await frames(tester);
    expect(log, ['삭제']);
  });

  testWidgets('fullSwipe: false 면 끝까지 밀어도 열리기만 한다', (tester) async {
    await pumpPhone(tester, host(fullSwipe: false));
    await tester.timedDrag(find.text('메시지'), const Offset(-300, 0), const Duration(milliseconds: 500));
    await frames(tester);
    expect(log, isEmpty);
    expect(row(tester).isOpen, isTrue);
  });

  testWidgets('스크린리더: 액션이 사용자 지정 동작으로 노출된다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = tester.getSemantics(find.byType(SwipeActionRow));
    final labels = node.getSemanticsData().customSemanticsActionIds!
        .map((id) => CustomSemanticsAction.getAction(id)!.label)
        .toList();
    expect(labels, containsAll(['삭제', '보관']));
    semantics.dispose();
  });
}
