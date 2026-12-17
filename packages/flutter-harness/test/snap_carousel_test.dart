import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/snap_carousel.dart';

import 'helpers.dart';

void main() {
  late List<int> seen;

  Widget host() => screen(Align(
        alignment: Alignment.topCenter,
        child: SnapCarousel(
          height: 180,
          itemCount: 3,
          semanticLabel: '추천',
          onChanged: seen.add,
          itemBuilder: (context, i) => ColoredBox(color: Colors.blue, child: Center(child: Text('사진 $i'))),
        ),
      ));

  setUp(() => seen = []);

  testWidgets('다음 장이 살짝 보이고, 밀면 한 장씩 가운데에 걸린다', (tester) async {
    await pumpPhone(tester, host());
    expect(find.text('사진 1'), findsOneWidget); // 이미 그려져 있다
    await tester.fling(find.text('사진 0'), const Offset(-120, 0), 900);
    await frames(tester, 90);
    expect(seen, [1]);
    expect(tester.getCenter(find.text('사진 1')).dx, closeTo(375 / 2, 1));
  });

  testWidgets('조금만 밀고 놓으면 제자리로 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('사진 0'), const Offset(-60, 0), const Duration(seconds: 1));
    await frames(tester, 90);
    expect(seen, isEmpty);
    expect(tester.getCenter(find.text('사진 0')).dx, closeTo(375 / 2, 1));
  });

  testWidgets('스크린리더는 늘리기 동작으로 넘긴다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    tester.semantics.increase(find.semantics.byPredicate((n) => n.label.startsWith('추천')));
    await frames(tester, 60);
    expect(seen, [1]);
    semantics.dispose();
  });
}
