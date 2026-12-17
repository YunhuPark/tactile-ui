import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/shake_field.dart';

import 'helpers.dart';

void main() {
  late GlobalKey<ShakeFieldState> field;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(40),
              child: ShakeField(key: field, label: '이름', validator: (v) => v.trim().isEmpty ? '이름을 적어 주세요' : null),
            ),
          ),
        ),
      );

  setUp(() => field = GlobalKey<ShakeFieldState>());

  double left(WidgetTester tester) => tester.getTopLeft(find.byType(TextField)).dx;

  testWidgets('비어 있으면 좌우로 흔들리고 제자리에 멈추며 이유를 적는다', (tester) async {
    await pumpPhone(tester, host());
    final rest = left(tester);
    expect(field.currentState!.validate(), isFalse);
    var min = rest, max = rest;
    for (var i = 0; i < 40; i++) {
      await frames(tester, 1);
      final x = left(tester);
      if (x < min) min = x;
      if (x > max) max = x;
    }
    expect(max - rest, greaterThan(4));
    expect(rest - min, greaterThan(2));
    expect(max - rest, lessThan(20)); // 화면 밖으로 나갈 만큼 크지 않다
    await frames(tester, 60);
    expect(left(tester), closeTo(rest, 0.5));
    expect(find.text('이름을 적어 주세요'), findsOneWidget);
  });

  testWidgets('고치기 시작하면 오류가 사라지고, 맞으면 true', (tester) async {
    await pumpPhone(tester, host());
    field.currentState!.validate();
    await frames(tester, 60);
    await tester.enterText(find.byType(TextField), '바다');
    await frames(tester, 30);
    expect(find.text('이름을 적어 주세요'), findsNothing);
    expect(field.currentState!.validate(), isTrue);
    expect(field.currentState!.value, '바다');
  });

  testWidgets('애니메이션 줄이기: 흔들지 않고 이유만 적는다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    final rest = left(tester);
    field.currentState!.validate();
    for (var i = 0; i < 10; i++) {
      await frames(tester, 1);
      expect(left(tester), closeTo(rest, 0.01));
    }
    expect(find.text('이름을 적어 주세요'), findsOneWidget);
  });
}
