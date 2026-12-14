import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/confetti_burst.dart';

import 'helpers.dart';

void main() {
  final key = GlobalKey<ConfettiBurstState>();
  var taps = 0;
  setUp(() => taps = 0);

  Widget host({bool reduce = false}) => MediaQuery(
        data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
        child: MaterialApp(
          home: Scaffold(
            body: ConfettiBurst(
              key: key,
              count: 40,
              child: Center(child: ElevatedButton(onPressed: () => taps++, child: const Text('버튼'))),
            ),
          ),
        ),
      );

  testWidgets('터뜨리면 조각이 생기고, 떨어져 모두 사라진다', (tester) async {
    await pumpPhone(tester, host());
    key.currentState!.burst();
    await tester.pump(const Duration(milliseconds: 16));
    await tester.pump(const Duration(milliseconds: 16));
    expect(key.currentState!.activeParticles, 40);
    await frames(tester, 400);
    expect(key.currentState!.activeParticles, 0);
  });

  testWidgets('조각이 날리는 중에도 아래 버튼은 눌린다', (tester) async {
    await pumpPhone(tester, host());
    key.currentState!.burst();
    await frames(tester, 5);
    await tester.tap(find.text('버튼'));
    expect(taps, 1);
    await frames(tester, 400);
  });

  testWidgets('애니메이션 줄이기 설정이면 조각을 만들지 않는다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    key.currentState!.burst();
    await tester.pump(const Duration(milliseconds: 16));
    expect(key.currentState!.activeParticles, 0);
  });
}
