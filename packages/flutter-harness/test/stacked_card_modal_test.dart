import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/stacked_card_modal.dart';

import 'helpers.dart';

void main() {
  String? result;
  setUp(() => result = null);

  Widget host() => MaterialApp(
        home: StackedCardScope(
          child: Scaffold(
            body: Builder(
              builder: (context) => Center(
                child: TextButton(
                  onPressed: () async {
                    result = await showStackedCardModal<String>(
                      context: context,
                      builder: (context) => Center(
                        child: TextButton(onPressed: () => Navigator.of(context).pop('저장'), child: const Text('저장하기')),
                      ),
                    );
                  },
                  child: const Text('편집'),
                ),
              ),
            ),
          ),
        ),
      );

  // 뒤 화면(페이지)의 배율. 모달이 닫혀 있으면 변형이 없다.
  double backScale(WidgetTester tester) {
    final t = find.descendant(
      of: find.byType(StackedCardScope),
      matching: find.byWidgetPredicate((w) => w is Transform && w.alignment == Alignment.topCenter),
    );
    if (t.evaluate().isEmpty) return 1;
    return tester.widget<Transform>(t.first).transform.entry(0, 0); // x 배율
  }


  testWidgets('열면 시트가 올라오고 뒤 화면은 작아지며 물러난다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    expect(find.text('저장하기'), findsOneWidget);
    expect(backScale(tester), closeTo(0.93, 0.01));
    // 시트 위쪽은 상태 표시줄 아래 + 10
    expect(tester.getTopLeft(find.bySemanticsLabel('닫기').last).dy, closeTo(10, 1));
  });

  testWidgets('조금 끌었다 놓으면 제자리로 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    final handle = tester.getCenter(find.bySemanticsLabel('닫기').last);
    await tester.timedDragFrom(handle, const Offset(0, 120), const Duration(milliseconds: 600));
    await frames(tester, 60);
    expect(find.text('저장하기'), findsOneWidget);
    expect(backScale(tester), closeTo(0.93, 0.01));
  });

  testWidgets('충분히 끌어 내리면 닫히고 뒤 화면도 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    final handle = tester.getCenter(find.bySemanticsLabel('닫기').last);
    await tester.timedDragFrom(handle, const Offset(0, 400), const Duration(milliseconds: 600));
    await frames(tester, 60);
    expect(find.text('저장하기'), findsNothing);
    expect(backScale(tester), 1);
    expect(result, isNull);
  });

  testWidgets('pop 값이 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    await tester.tap(find.text('저장하기'));
    await frames(tester, 60);
    expect(result, '저장');
    expect(find.text('저장하기'), findsNothing);
  });

  testWidgets('스크린리더: 손잡이의 닫기 버튼으로 닫힌다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    final close = find.semantics.byPredicate((n) => n.label == '닫기' && n.getSemanticsData().hasAction(SemanticsAction.tap));
    tester.semantics.tap(close.first);
    await frames(tester, 60);
    expect(find.text('저장하기'), findsNothing);
    semantics.dispose();
  });

  testWidgets('열고 닫아도 뒤 화면의 입력은 그대로다', (tester) async {
    await pumpPhone(
      tester,
      MaterialApp(
        home: StackedCardScope(
          child: Scaffold(
            body: Column(
              children: [
                const SizedBox(height: 100),
                const TextField(),
                Builder(
                  builder: (context) => TextButton(
                    onPressed: () => showStackedCardModal<void>(context: context, builder: (_) => const SizedBox()),
                    child: const Text('편집'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.enterText(find.byType(TextField), '쓰던 글');
    await tester.tap(find.text('편집'));
    await frames(tester, 60);
    expect(find.text('쓰던 글'), findsOneWidget);
    tester.state<NavigatorState>(find.byType(Navigator)).popUntil((r) => r.isFirst);
    await frames(tester);
    expect(find.text('쓰던 글'), findsOneWidget);
  });
}
