import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/parallax_card.dart';

import 'helpers.dart';

void main() {
  Widget host({bool reduce = false}) => MediaQuery(
        data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
        child: screen(ListView(
          children: [
            for (var i = 0; i < 8; i++)
              ParallaxCard(
                key: ValueKey(i),
                background: Container(key: ValueKey('bg$i'), color: Colors.teal),
                child: Align(alignment: Alignment.bottomLeft, child: Text('카드 $i')),
              ),
          ],
        )),
      );

  // 카드 안에서 배경의 상대 위치 (카드 위쪽 기준).
  double bgOffset(WidgetTester tester, int i) =>
      tester.getTopLeft(find.byKey(ValueKey('bg$i'))).dy - tester.getTopLeft(find.byKey(ValueKey(i))).dy;

  testWidgets('스크롤하면 배경이 카드보다 느리게 움직인다 (카드 안 배경 위치가 바뀐다)', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    final before = bgOffset(tester, 1);
    await tester.drag(find.byType(ListView), const Offset(0, -200));
    await tester.pump();
    final after = bgOffset(tester, 1);
    expect(after, greaterThan(before), reason: '카드가 올라가면 배경은 카드 안에서 아래로 밀린다');
  });

  testWidgets('배경은 카드를 벗어나 빈틈을 보이지 않는다', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    for (var dy = 0; dy < 4; dy++) {
      for (final i in [0, 1, 2]) {
        final card = tester.getRect(find.byKey(ValueKey(i))).deflate(0);
        final bg = tester.getRect(find.byKey(ValueKey('bg$i')));
        // 카드 패딩(margin) 안쪽 영역을 배경이 덮는다.
        expect(bg.top, lessThanOrEqualTo(card.top + 8 + 0.5));
        expect(bg.bottom, greaterThanOrEqualTo(card.bottom - 8 - 0.5));
      }
      await tester.drag(find.byType(ListView), const Offset(0, -60));
      await tester.pump();
    }
  });

  testWidgets('애니메이션 줄이기: 시차 없음', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.pump();
    final before = bgOffset(tester, 1);
    await tester.drag(find.byType(ListView), const Offset(0, -200));
    await tester.pump();
    expect(bgOffset(tester, 1), closeTo(before, 0.01));
  });
}
