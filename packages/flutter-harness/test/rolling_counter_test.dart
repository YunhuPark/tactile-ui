import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/rolling_counter.dart';

import 'helpers.dart';

void main() {
  test('format: 천 단위 구분', () {
    expect(RollingCounter.format(1284500), '1,284,500');
    expect(RollingCounter.format(0), '0');
    expect(RollingCounter.format(-30000), '-30,000');
    expect(RollingCounter.format(1234, grouping: false), '1234');
  });

  testWidgets('값이 바뀌면 새 값으로 굴러가고, 스크린리더에는 한 덩어리로 읽힌다', (tester) async {
    final value = ValueNotifier(1000);
    await pumpPhone(
      tester,
      screen(Center(
        child: ValueListenableBuilder<int>(
          valueListenable: value,
          builder: (_, v, _) => RollingCounter(value: v, suffix: '원'),
        ),
      )),
    );
    expect(find.bySemanticsLabel('1,000원'), findsOneWidget);

    value.value = 25000;
    await frames(tester, 80);
    expect(find.bySemanticsLabel('25,000원'), findsOneWidget);
  });

  testWidgets('애니메이션 줄이기 설정이면 즉시 바뀐다', (tester) async {
    final value = ValueNotifier(1);
    await pumpPhone(
      tester,
      MediaQuery(
        data: const MediaQueryData(disableAnimations: true),
        child: screen(ValueListenableBuilder<int>(
          valueListenable: value,
          builder: (_, v, _) => RollingCounter(value: v),
        )),
      ),
    );
    value.value = 9;
    await tester.pump();
    expect(find.bySemanticsLabel('9'), findsOneWidget);
  });
}
