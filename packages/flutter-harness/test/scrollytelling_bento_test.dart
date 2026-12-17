import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/scrollytelling_bento.dart';

import 'helpers.dart';

void main() {
  final key = GlobalKey<ScrollytellingBentoState>();
  const steps = [
    BentoStep(title: '모으기', body: '흩어진 계좌를 한 곳에', tile: Center(child: Text('타일0'))),
    BentoStep(title: '나누기', body: '목적별 통장으로', tile: Center(child: Text('타일1'))),
    BentoStep(title: '불리기', body: '남는 돈은 이자로', tile: Center(child: Text('타일2'))),
    BentoStep(title: '지키기', body: '이상 거래 알림', tile: Center(child: Text('타일3'))),
  ];

  Widget host({bool reduce = false}) => MediaQuery(
        data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
        child: screen(ScrollytellingBento(
          key: key,
          steps: steps,
          stepExtent: 300,
          footer: const SliverToBoxAdapter(child: SizedBox(height: 200, child: Text('끝'))),
        )),
      );

  double opacityOf(WidgetTester tester, String text) =>
      tester.widget<Opacity>(find.ancestor(of: find.text(text), matching: find.byType(Opacity)).first).opacity;

  testWidgets('처음엔 첫 카드만, 스크롤할수록 다음 카드가 떠오르고 설명이 바뀐다', (tester) async {
    await pumpPhone(tester, host());
    expect(opacityOf(tester, '타일0'), 1);
    expect(opacityOf(tester, '타일1'), 0);
    expect(find.text('모으기'), findsOneWidget);

    await tester.drag(find.byType(CustomScrollView), const Offset(0, -150));
    await tester.pump();
    final half = opacityOf(tester, '타일1');
    expect(half, greaterThan(0.3));
    expect(half, lessThan(1));

    await tester.drag(find.byType(CustomScrollView), const Offset(0, -330));
    await frames(tester, 30);
    expect(key.currentState!.step, 2);
    expect(find.text('불리기'), findsOneWidget);
    expect(opacityOf(tester, '타일1'), 1);
  });

  testWidgets('프레임은 화면에 고정된 채로 있다', (tester) async {
    await pumpPhone(tester, host());
    final y0 = tester.getTopLeft(find.text('타일0')).dy;
    await tester.drag(find.byType(CustomScrollView), const Offset(0, -500));
    await tester.pump();
    expect(tester.getTopLeft(find.text('타일0')).dy, closeTo(y0, 1));
  });

  testWidgets('마지막 단계를 지나면 프레임이 밀려 올라가고 footer 가 보인다', (tester) async {
    await pumpPhone(tester, host());
    expect(find.text('끝').hitTestable(), findsNothing);
    await tester.drag(find.byType(CustomScrollView), const Offset(0, -2000));
    await frames(tester, 30);
    expect(find.text('끝').hitTestable(), findsOneWidget);
    expect(key.currentState!.step, 3);
  });

  testWidgets('되감으면 카드도 다시 사라진다', (tester) async {
    await pumpPhone(tester, host());
    await tester.drag(find.byType(CustomScrollView), const Offset(0, -700));
    await tester.pump();
    await tester.drag(find.byType(CustomScrollView), const Offset(0, 700));
    await frames(tester, 30);
    expect(key.currentState!.step, 0);
    expect(opacityOf(tester, '타일2'), 0);
  });

  testWidgets('애니메이션 줄이기: 카드는 처음부터 모두 보인다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    for (final t in ['타일0', '타일1', '타일2', '타일3']) {
      expect(opacityOf(tester, t), 1);
    }
  });

  testWidgets('스크린리더: 모든 단계 설명을 읽는다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(
      find.semantics.byPredicate((n) => n.label.contains('1단계 모으기') && n.label.contains('4단계 지키기. 이상 거래 알림')),
      findsOne,
    );
    semantics.dispose();
  });
}
