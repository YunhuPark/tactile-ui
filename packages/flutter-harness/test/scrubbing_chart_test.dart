import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/scrubbing_chart.dart';

import 'helpers.dart';

const _pts = [
  ChartPoint('월', 4200),
  ChartPoint('화', 6100),
  ChartPoint('수', 3000),
  ChartPoint('목', 8800),
  ChartPoint('금', 5000),
];

void main() {
  late List<int?> log;
  setUp(() => log = []);

  Widget host() => screen(Padding(
        padding: const EdgeInsets.all(20),
        child: Center(child: ScrubbingChart(points: _pts, onScrub: log.add, semanticLabel: '걸음 수')),
      ));

  ScrubbingChartState chart(WidgetTester tester) => tester.state(find.byType(ScrubbingChart));

  testWidgets('문지르는 위치의 점을 따라가고, 놓으면 해제된다', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    final r = tester.getRect(find.byType(ScrubbingChart));
    final g = await tester.startGesture(Offset(r.left + 2, r.center.dy));
    await g.moveBy(const Offset(30, 0)); // 드래그 인식
    await tester.pump();
    for (final f in [0.25, 0.5, 0.75, 1.0]) {
      await g.moveTo(Offset(r.left + r.width * f - 1, r.center.dy));
      await tester.pump();
    }
    expect(chart(tester).index, 4);
    await g.up();
    await tester.pump();
    expect(chart(tester).index, isNull);
    expect(log.whereType<int>().toList(), [0, 1, 2, 3, 4]);
    expect(log.last, isNull);
  });

  testWidgets('탭하는 동안만 가장 가까운 점이 선택된다', (tester) async {
    await pumpPhone(tester, host());
    final r = tester.getRect(find.byType(ScrubbingChart));
    final g = await tester.startGesture(Offset(r.left + r.width * 0.5, r.center.dy));
    // 가로 드래그와 경쟁하므로 탭 다운은 누름 판정 시간(100ms) 뒤에 온다.
    await tester.pump(const Duration(milliseconds: 150));
    expect(chart(tester).index, 2);
    await g.up();
    await tester.pump();
    expect(chart(tester).index, isNull);
  });

  testWidgets('스크린리더: 마지막 값을 읽고 감소 동작으로 이전 점으로 이동', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = find.semantics.byPredicate((n) => n.label == '걸음 수');
    expect(node.evaluate().single.getSemanticsData().value, '금 5000');
    tester.semantics.performAction(node, SemanticsAction.decrease);
    await tester.pump();
    expect(chart(tester).index, 3);
    expect(node.evaluate().single.getSemanticsData().value, '목 8800');
    semantics.dispose();
  });
}
