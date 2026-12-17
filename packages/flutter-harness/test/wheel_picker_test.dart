import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/wheel_picker.dart';

import 'helpers.dart';

void main() {
  late List<List<int>> seen;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: WheelPicker(
              columns: const [
                ['오늘', '내일', '모레'],
                ['9시', '10시', '11시', '12시', '13시'],
              ],
              labels: const ['날짜', '시간'],
              initial: const [0, 1],
              onChanged: seen.add,
            ),
          ),
        ),
      );

  setUp(() => seen = []);

  double mid(WidgetTester tester) => tester.getCenter(find.byType(WheelPicker)).dy;

  testWidgets('던지면 돌다가 한 칸에 딱 걸리고, 다른 열은 그대로다', (tester) async {
    await pumpPhone(tester, host());
    await tester.fling(find.text('10시'), const Offset(0, -60), 700);
    await frames(tester, 150);
    expect(seen, isNotEmpty);
    expect(seen.last.first, 0);
    final label = ['9시', '10시', '11시', '12시', '13시'][seen.last.last];
    expect(tester.getCenter(find.text(label)).dy, closeTo(mid(tester), 1));
  });

  testWidgets('보이는 칸을 누르면 그 칸이 가운데로 온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tapAt(Offset(90, mid(tester) + 44));
    await frames(tester, 40);
    expect(seen.last, [1, 1]);
  });

  testWidgets('스크린리더는 늘리기·줄이기 동작으로 고른다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host(reduce: true));
    tester.semantics.increase(find.semantics.byPredicate((n) => n.label == '시간'));
    await frames(tester, 3);
    expect(seen.last, [0, 2]);
    tester.semantics.decrease(find.semantics.byPredicate((n) => n.label == '시간'));
    await frames(tester, 3);
    expect(seen.last, [0, 1]);
    semantics.dispose();
  });
}
