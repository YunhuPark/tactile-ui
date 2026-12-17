import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/hero_card.dart';

import 'helpers.dart';

void main() {
  testWidgets('HeroCard 를 탭하면 같은 tag 의 HeroSurface 상세로 전환되고, 뒤로 가면 돌아온다', (tester) async {
    await pumpPhone(
      tester,
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: Center(
              child: HeroCard(
                tag: 'card-1',
                onTap: () => Navigator.of(context).push(TactilePageRoute<void>(
                  builder: (_) => const Scaffold(
                    body: HeroSurface(tag: 'card-1', child: SizedBox(height: 300, child: Text('상세'))),
                  ),
                )),
                child: const SizedBox(height: 80, child: Text('카드')),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('카드'));
    await tester.pump();
    await frames(tester, 40);
    expect(find.text('상세'), findsOneWidget);
    expect(find.text('카드'), findsNothing);

    tester.state<NavigatorState>(find.byType(Navigator)).pop();
    await tester.pump();
    await frames(tester, 40);
    expect(find.text('카드'), findsOneWidget);
  });

  testWidgets('TactilePressable 은 누르면 작아지고 탭 콜백을 부른다', (tester) async {
    var taps = 0;
    await pumpPhone(
      tester,
      screen(Center(child: TactilePressable(onTap: () => taps++, child: const SizedBox(width: 100, height: 50, child: Text('버튼'))))),
    );
    final gesture = await tester.startGesture(tester.getCenter(find.text('버튼')));
    await frames(tester, 10);
    final scale = tester.widget<AnimatedScale>(find.byType(AnimatedScale)).scale;
    expect(scale, lessThan(1));
    await gesture.up();
    await frames(tester, 10);
    expect(taps, 1);
  });

  testWidgets('TactilePressable squash 는 세로로 눌린 만큼 가로로 퍼진다 (부피 보존)', (tester) async {
    await pumpPhone(
      tester,
      screen(Center(child: TactilePressable(squash: true, onTap: () {}, child: const SizedBox(width: 100, height: 50, child: Text('버튼'))))),
    );
    final gesture = await tester.startGesture(tester.getCenter(find.text('버튼')));
    await frames(tester, 20);
    // 화면 전체에서 Transform 을 찾으면 페이지 전환 등 다른 Transform 을 집을 수 있어
    // TactilePressable 아래의 눌림 Transform 으로 한정한다.
    final pressTransform = find.descendant(of: find.byType(TactilePressable), matching: find.byType(Transform));
    expect(pressTransform, findsOneWidget);
    final m = tester.widget<Transform>(pressTransform).transform.storage;
    expect(m[5], closeTo(0.97, 0.001)); // scaleY
    expect(m[0], closeTo(1 / 0.97, 0.001)); // scaleX
    expect(m[0] * m[5], closeTo(1, 0.001)); // 면적 보존
    await gesture.up();
  });
}
