import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/skeleton_shimmer.dart';

import 'helpers.dart';

void main() {
  Widget host(bool loading, {bool reduce = false}) => MediaQuery(
        data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
        child: screen(SkeletonSwitcher(
          loading: loading,
          skeleton: const Shimmer(
            child: Column(children: [SkeletonBox(height: 120), SizedBox(height: 12), SkeletonText(lines: 3)]),
          ),
          child: const Text('도착한 내용'),
        )),
      );

  testWidgets('로딩 중엔 자리가 보이고 빛이 흐른다', (tester) async {
    await pumpPhone(tester, host(true));
    expect(find.byType(SkeletonBox), findsNWidgets(4));
    expect(find.text('도착한 내용'), findsNothing);
    expect(tester.hasRunningAnimations, isTrue);
  });

  testWidgets('내용이 오면 크로스페이드로 바뀌고 자리는 사라진다', (tester) async {
    await pumpPhone(tester, host(true));
    await pumpPhone(tester, host(false));
    await frames(tester, 30);
    expect(find.text('도착한 내용'), findsOneWidget);
    expect(find.byType(SkeletonBox), findsNothing);
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('애니메이션 줄이기: 빛이 멈춰 있다', (tester) async {
    await pumpPhone(tester, host(true, reduce: true));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('스크린리더: 자리 대신 "불러오는 중" 하나만 읽는다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host(true));
    expect(find.semantics.byPredicate((n) => n.label == '불러오는 중'), findsOne);
    semantics.dispose();
  });
}
