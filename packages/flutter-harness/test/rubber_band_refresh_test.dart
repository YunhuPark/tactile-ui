import 'dart:async';

import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/rubber_band_refresh.dart';

import 'helpers.dart';

void main() {
  late int refreshes;
  late Completer<void> work;
  setUp(() => refreshes = 0);

  // Completer 는 테스트(가짜 시간 영역) 안에서 만들어야 완료가 가짜 시간에 처리된다.
  Widget host() {
    work = Completer<void>();
    return screen(RubberBandRefresh(
        onRefresh: () {
          refreshes++;
          return work.future;
        },
        child: ListView.builder(itemCount: 30, itemBuilder: (_, i) => SizedBox(height: 60, child: Text('항목 $i'))),
      ));
  }

  RubberBandRefreshState state(WidgetTester tester) => tester.state(find.byType(RubberBandRefresh));
  double firstItemTop(WidgetTester tester) => tester.getTopLeft(find.text('항목 0')).dy;

  testWidgets('충분히 당겼다 놓으면 새로고침하고, 끝나면 스프링으로 제자리', (tester) async {
    await pumpPhone(tester, host());
    final top = firstItemTop(tester);

    await tester.timedDrag(find.byType(ListView), const Offset(0, 300), const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(refreshes, 1);
    expect(state(tester).isRefreshing, isTrue);
    expect(firstItemTop(tester), greaterThan(top + 40), reason: '새로고침 동안 목록이 내려간 채 유지');

    work.complete();
    await frames(tester);
    expect(state(tester).isRefreshing, isFalse);
    expect(firstItemTop(tester), closeTo(top, 1));
  });

  testWidgets('조금만 당기면 새로고침하지 않고 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    final top = firstItemTop(tester);
    await tester.timedDrag(find.byType(ListView), const Offset(0, 50), const Duration(milliseconds: 400));
    await frames(tester);
    expect(refreshes, 0);
    expect(firstItemTop(tester), closeTo(top, 1));
  });

  testWidgets('고무줄: 아무리 당겨도 maxDistance(140) 를 넘지 않는다', (tester) async {
    await pumpPhone(tester, host());
    final top = firstItemTop(tester);
    final gesture = await tester.startGesture(tester.getCenter(find.byType(ListView)));
    for (var i = 0; i < 40; i++) {
      await gesture.moveBy(const Offset(0, 30));
      await tester.pump(const Duration(milliseconds: 16));
    }
    final pulled = firstItemTop(tester) - top;
    expect(pulled, greaterThan(72));
    expect(pulled, lessThanOrEqualTo(140));
    await gesture.up();
    await frames(tester, 10);
    work.complete();
    await frames(tester);
  });

  testWidgets('스크린리더: 사용자 지정 동작으로 새로고침할 수 있다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = tester.getSemantics(find.byType(RubberBandRefresh));
    final id = node.getSemanticsData().customSemanticsActionIds!
        .firstWhere((id) => CustomSemanticsAction.getAction(id)!.label == '새로고침');
    tester.semantics.performAction(find.semantics.byPredicate((n) => n.id == node.id),
        SemanticsAction.customAction, args: id);
    await frames(tester, 10);
    expect(refreshes, 1);
    work.complete();
    await frames(tester);
    semantics.dispose();
  });
}
