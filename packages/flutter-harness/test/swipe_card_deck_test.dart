import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/swipe_card_deck.dart';

import 'helpers.dart';

void main() {
  late List<String> log;
  var empty = false;
  final deck = GlobalKey<SwipeCardDeckState<String>>();
  setUp(() {
    log = [];
    empty = false;
  });

  Widget host() => screen(Center(
        child: SizedBox(
          width: 320,
          height: 440,
          child: SwipeCardDeck<String>(
            key: deck,
            items: const ['A', 'B', 'C'],
            builder: (_, s) => ColoredBox(color: Colors.white, child: Center(child: Text('카드 $s'))),
            onSwipe: (s, d) => log.add('$s:${d.name}'),
            onEmpty: () => empty = true,
          ),
        ),
      ));

  testWidgets('충분히 오른쪽으로 끌면 좋아요, 다음 카드가 맨 앞으로', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('카드 A'), const Offset(200, 0), const Duration(milliseconds: 600));
    await frames(tester, 40);
    expect(log, ['A:right']);
    expect(deck.currentState!.current, 'B');
  });

  testWidgets('조금만 끌면 제자리로 스프링 복귀', (tester) async {
    await pumpPhone(tester, host());
    final start = tester.getCenter(find.text('카드 A'));
    await tester.timedDrag(find.text('카드 A'), const Offset(-60, 0), const Duration(milliseconds: 600));
    await frames(tester);
    expect(log, isEmpty);
    expect(tester.getCenter(find.text('카드 A')).dx, closeTo(start.dx, 1));
  });

  testWidgets('짧아도 세게 던지면 넘어간다', (tester) async {
    await pumpPhone(tester, host());
    await tester.fling(find.text('카드 A'), const Offset(-80, 0), 2000);
    await frames(tester, 40);
    expect(log, ['A:left']);
  });

  testWidgets('버튼(swipe) 으로 모두 넘기면 onEmpty', (tester) async {
    await pumpPhone(tester, host());
    for (final d in [SwipeDirection.right, SwipeDirection.left, SwipeDirection.right]) {
      deck.currentState!.swipe(d);
      await frames(tester, 40);
    }
    expect(log, ['A:right', 'B:left', 'C:right']);
    expect(empty, isTrue);
    expect(find.textContaining('카드'), findsNothing);
  });

  testWidgets('스크린리더: 좋아요·패스 동작', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = tester.getSemantics(find.text('카드 A'));
    var n = node;
    while (n.getSemanticsData().customSemanticsActionIds?.isEmpty ?? true) {
      n = n.parent!;
    }
    final ids = n.getSemanticsData().customSemanticsActionIds!;
    final labels = ids.map((i) => CustomSemanticsAction.getAction(i)!.label).toList();
    expect(labels, containsAll(['좋아요', '패스']));
    tester.semantics.performAction(find.semantics.byPredicate((x) => x.id == n.id), SemanticsAction.customAction,
        args: ids[labels.indexOf('패스')]);
    await frames(tester, 40);
    expect(log, ['A:left']);
    semantics.dispose();
  });
}
