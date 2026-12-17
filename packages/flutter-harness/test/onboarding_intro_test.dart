import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/onboarding_intro.dart';

import 'helpers.dart';

void main() {
  late int done;

  const pages = [
    IntroPage(art: SizedBox(width: 220, height: 220), title: '첫째 장', text: '하나'),
    IntroPage(art: SizedBox(width: 220, height: 220), title: '둘째 장', text: '둘'),
    IntroPage(art: SizedBox(width: 220, height: 220), title: '셋째 장', text: '셋'),
  ];
  Widget host({bool reduce = false, double textScale = 1}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce, textScaler: TextScaler.linear(textScale)),
          child: OnboardingIntro(pages: pages, onDone: () => done++),
        ),
      );

  setUp(() => done = 0);

  testWidgets('다음으로 끝까지 넘기면 시작하기가 되고, 누르면 한 번만 끝난다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('다음'));
    await frames(tester, 40);
    expect(tester.getCenter(find.text('둘째 장')).dx, closeTo(375 / 2, 1));
    await tester.tap(find.text('다음'));
    await frames(tester, 40);
    expect(find.text('건너뛰기'), findsNothing);
    await tester.tap(find.text('시작하기'));
    await frames(tester, 2);
    expect(done, 0); // 열리는 동안에는 아직
    await frames(tester, 90);
    expect(done, 1);
  });

  testWidgets('옆으로 밀어서도 넘긴다', (tester) async {
    await pumpPhone(tester, host());
    await tester.fling(find.text('첫째 장'), const Offset(-200, 0), 900);
    await frames(tester, 90);
    expect(tester.getCenter(find.text('둘째 장')).dx, closeTo(375 / 2, 1));
  });

  testWidgets('건너뛰면 바로 끝난다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('건너뛰기'));
    await frames(tester, 90);
    expect(done, 1);
  });

  testWidgets('동작 줄이기면 움직임 없이 넘어가고, 큰 글씨에서도 넘치지 않는다', (tester) async {
    await pumpPhone(tester, host(reduce: true, textScale: 2));
    await tester.tap(find.text('다음'));
    await frames(tester, 2);
    expect(tester.getCenter(find.text('둘째 장')).dx, closeTo(375 / 2, 1));
    await tester.tap(find.text('건너뛰기'));
    await frames(tester, 2);
    expect(done, 1);
    expect(tester.takeException(), isNull);
  });
}
