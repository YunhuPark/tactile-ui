import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/gooey_segmented.dart';

import 'helpers.dart';

void main() {
  late ValueNotifier<int> tab;
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(20),
              child: ValueListenableBuilder(
                valueListenable: tab,
                builder: (_, value, _) => GooeySegmentedControl(
                  labels: const ['오늘', '이번 주', '이번 달'],
                  selected: value,
                  onChanged: (i) => tab.value = i,
                ),
              ),
            ),
          ),
        ),
      );

  setUp(() {
    tab = ValueNotifier(0);
    haptics = [];
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'HapticFeedback.vibrate') haptics.add(call.arguments as String);
        return null;
      },
    );
  });
  tearDown(() {
    tab.dispose();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  testWidgets('탭을 바꾸면 콜백과 selectionClick 이 한 번씩만 온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('이번 달'));
    await frames(tester, 90);
    expect(tab.value, 2);
    expect(haptics.where((h) => h == 'HapticFeedbackType.selectionClick').length, 1);

    // 같은 탭 다시 누름: 콜백도 햅틱도 중복 없음
    await tester.tap(find.text('이번 달'));
    await frames(tester, 30);
    expect(tab.value, 2);
    expect(haptics.where((h) => h == 'HapticFeedbackType.selectionClick').length, 1);
  });

  testWidgets('이동 중에는 인디케이터가 한 칸보다 넓게 늘어난다', (tester) async {
    await pumpPhone(tester, host());
    // CustomPaint 의 페인터는 비공개 타입이라, 늘어남은 그림이 차지하는 폭 대신
    // 선택 글자 색이 중간값으로 섞이는지로 확인한다(덮인 만큼 흰색으로).
    await tester.tap(find.text('이번 달'));
    await frames(tester, 6);
    final mid = tester.widget<Text>(find.text('이번 주')).style!.color!;
    expect(mid, isNot(const Color(0xFF4E5968)));
    expect(mid, isNot(Colors.white));
    await frames(tester, 120);
    expect(tester.widget<Text>(find.text('이번 달')).style!.color, Colors.white);
    expect(tester.widget<Text>(find.text('오늘')).style!.color, const Color(0xFF4E5968));
  });

  testWidgets('동작 줄이기면 바로 최종 상태가 된다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.text('이번 주'));
    await frames(tester, 2);
    expect(tab.value, 1);
    expect(tester.widget<Text>(find.text('이번 주')).style!.color, Colors.white);
    expect(tester.widget<Text>(find.text('오늘')).style!.color, const Color(0xFF4E5968));
  });

  testWidgets('스크린리더는 선택 여부를 읽고 누를 수 있다', (tester) async {
    final semantics = tester.ensureSemantics();
    tab.value = 1;
    await pumpPhone(tester, host());
    expect(
      tester.getSemantics(find.bySemanticsLabel('이번 주')),
      matchesSemantics(label: '이번 주', isButton: true, isSelected: true, hasSelectedState: true, hasTapAction: true),
    );
    expect(
      tester.getSemantics(find.bySemanticsLabel('오늘')),
      matchesSemantics(label: '오늘', isButton: true, isSelected: false, hasSelectedState: true, hasTapAction: true),
    );
    semantics.dispose();
  });
}
