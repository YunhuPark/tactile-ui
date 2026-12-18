import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/filter_chips.dart';

import 'helpers.dart';

void main() {
  late ValueNotifier<Set<int>> picked;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: ValueListenableBuilder(
              valueListenable: picked,
              builder: (_, value, _) => Column(
                children: [
                  FilterChips(labels: const ['새로운', '저장한'], selected: value, onChanged: (v) => picked.value = v),
                  FilterFade(trigger: value.join(','), child: Text('결과 ${value.length}')),
                ],
              ),
            ),
          ),
        ),
      );

  double opacity(WidgetTester tester) => tester
      .widget<FadeTransition>(find.descendant(of: find.byType(FilterFade), matching: find.byType(FadeTransition)))
      .opacity
      .value;

  setUp(() => picked = ValueNotifier({}));
  tearDown(() => picked.dispose());

  testWidgets('여러 개를 함께 켜고, 전체를 누르면 모두 꺼진다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('새로운'));
    await frames(tester, 40);
    await tester.tap(find.text('저장한'));
    await frames(tester, 40);
    expect(picked.value, {0, 1});
    await tester.tap(find.text('새로운'));
    await frames(tester, 40);
    expect(picked.value, {1});
    await tester.tap(find.text('전체'));
    await frames(tester, 40);
    expect(picked.value, isEmpty);
  });

  testWidgets('켜면 체크 자리만큼 옆 버튼이 비켜선다', (tester) async {
    await pumpPhone(tester, host());
    final before = tester.getTopLeft(find.text('저장한')).dx;
    await tester.tap(find.text('새로운'));
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('저장한')).dx, closeTo(before + 20, 0.5));
  });

  testWidgets('결과는 새로 떠오르고, 동작 줄이기면 바로 바뀐다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('새로운'));
    await frames(tester, 2);
    expect(opacity(tester), lessThan(0.9));
    await frames(tester, 60);
    expect(opacity(tester), closeTo(1, 0.01));

    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.text('저장한'));
    await frames(tester, 2);
    expect(opacity(tester), 1);
    expect(find.text('결과 2'), findsOneWidget);
  });

  testWidgets('스크린리더는 켜짐 여부를 읽고 누를 수 있다', (tester) async {
    final semantics = tester.ensureSemantics();
    picked.value = {0};
    await pumpPhone(tester, host());
    expect(
      tester.getSemantics(find.bySemanticsLabel('새로운')),
      matchesSemantics(label: '새로운', isButton: true, isSelected: true, hasSelectedState: true, hasTapAction: true),
    );
    semantics.dispose();
  });

  testWidgets('squash 는 세로로 눌린 만큼 가로로 퍼진다 (부피 보존)', (tester) async {
    await pumpPhone(
      tester,
      screen(FilterChips(labels: const ['새로운'], selected: const {}, squash: true, onChanged: (_) {})),
    );
    final gesture = await tester.startGesture(tester.getCenter(find.text('전체')));
    await frames(tester, 20);
    // 체크 아이콘 Transform 과 섞이지 않게 FilterChips 아래 Transform 들의 행렬을 본다.
    final matrices = tester
        .widgetList<Transform>(find.descendant(of: find.byType(FilterChips), matching: find.byType(Transform)))
        .map((w) => w.transform.storage);
    expect(matrices.any((m) => (m[5] - 0.95).abs() < 0.001 && (m[0] * m[5] - 1).abs() < 0.001), isTrue);
    await gesture.up();
  });
}
