import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/container_transform.dart';

import 'helpers.dart';

void main() {
  final key = GlobalKey<ContainerTransformState>();

  Widget host() => screen(Align(
        alignment: const Alignment(0, -0.6),
        child: SizedBox(
          width: 300,
          height: 52,
          child: ContainerTransform(
            key: key,
            semanticLabel: '검색',
            closedBuilder: (_, open) => const Center(child: Text('무엇을 찾으세요?')),
            openBuilder: (_, close) => Scaffold(
              body: SafeArea(
                child: Column(children: [
                  IconButton(onPressed: close, icon: const Icon(Icons.arrow_back), tooltip: '닫기'),
                  const Text('검색 화면'),
                ]),
              ),
            ),
          ),
        ),
      ));

  testWidgets('탭하면 그 자리에서 커져 전체 화면이 된다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('무엇을 찾으세요?'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    // 중간: 아직 전체 화면이 아니다
    final mid = tester.getRect(find.byType(ClipRRect).last);
    expect(mid.width, lessThan(375));
    expect(mid.width, greaterThan(300));
    await frames(tester, 40);
    expect(find.text('검색 화면'), findsOneWidget);
    expect(tester.getRect(find.byType(ClipRRect).last).size, const Size(375, 812));
    expect(key.currentState!.isOpen, isTrue);
  });

  testWidgets('닫으면 원래 자리로 돌아오고 다시 보인다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('무엇을 찾으세요?'));
    await frames(tester, 40);
    await tester.tap(find.byTooltip('닫기'));
    await frames(tester, 40);
    expect(find.text('검색 화면'), findsNothing);
    expect(key.currentState!.isOpen, isFalse);
    final opacity = tester.widget<Opacity>(find.ancestor(of: find.text('무엇을 찾으세요?'), matching: find.byType(Opacity)).first);
    expect(opacity.opacity, 1);
  });

  testWidgets('시스템 뒤로가기로도 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('무엇을 찾으세요?'));
    await frames(tester, 40);
    await tester.binding.handlePopRoute();
    await frames(tester, 40);
    expect(find.text('검색 화면'), findsNothing);
  });

  testWidgets('스크린리더: 버튼으로 읽히고 탭으로 열린다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = find.semantics.byPredicate((n) => n.label == '검색');
    expect(node, findsOne);
    tester.semantics.tap(node);
    await frames(tester, 40);
    expect(find.text('검색 화면'), findsOneWidget);
    semantics.dispose();
  });
}
