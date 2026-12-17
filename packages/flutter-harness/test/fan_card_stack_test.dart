import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/fan_card_stack.dart';

import 'helpers.dart';

const cards = ['파랑 카드', '민트 카드', '코랄 카드', '보라 카드', '노랑 카드'];

void main() {
  late ValueNotifier<int> picked;
  late List<String> haptics;
  late List<int> selects;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Center(
              child: ValueListenableBuilder(
                valueListenable: picked,
                builder: (_, value, _) => FanCardStack<String>(
                  items: cards,
                  selected: value,
                  labelOf: (c) => c,
                  onSelect: (i) {
                    selects.add(i);
                    picked.value = i;
                  },
                  builder: (_, card) => Container(
                    decoration: BoxDecoration(
                      color: Colors.blueGrey,
                      borderRadius: BorderRadius.circular(24),
                    ),
                    padding: const EdgeInsets.all(20),
                    child: Text(card, style: const TextStyle(color: Colors.white)),
                  ),
                ),
              ),
            ),
          ),
        ),
      );

  setUp(() {
    picked = ValueNotifier(2);
    haptics = [];
    selects = [];
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'HapticFeedback.vibrate') haptics.add(call.arguments as String);
        return null;
      },
    );
  });
  tearDown(() {
    picked.dispose();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  int count(String type) => haptics.where((h) => h == 'HapticFeedbackType.$type').length;

  // 부채꼴로 벌어진 가장 큰 각도(도). 스프링 중간값이 아니라 안착 뒤 최종 상태로 단언한다.
  double maxAngleDeg(WidgetTester tester) {
    var maxDeg = 0.0;
    for (final w in tester.widgetList<Transform>(
      find.descendant(of: find.byType(FanCardStack<String>), matching: find.byType(Transform)),
    )) {
      final m = w.transform.storage;
      final deg = math.atan2(m[1], m[0]) * 180 / math.pi;
      if (deg.abs() > maxDeg) maxDeg = deg.abs();
    }
    return maxDeg;
  }

  testWidgets('접힌 상태는 하나의 버튼으로 읽히고 탭하면 부채꼴로 펼쳐진다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(find.bySemanticsLabel('카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기'), findsOneWidget);
    expect(maxAngleDeg(tester), lessThan(5));

    await tester.tap(find.byType(FanCardStack<String>));
    await frames(tester, 120);
    // 5장 · 전체 상한 56도 → 한 칸 14도, 바깥 카드 ±28도에서 안착한다.
    expect(maxAngleDeg(tester), closeTo(28, 1));
    expect(find.bySemanticsLabel('접기'), findsOneWidget);
    expect(count('lightImpact'), 1);
    expect(selects, isEmpty);
    handle.dispose();
  });

  testWidgets('펼친 뒤 다른 카드를 고르면 콜백·selectionClick 한 번씩 오고 접힌다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.byType(FanCardStack<String>));
    await frames(tester, 120);

    // 왼쪽 바깥 카드(파랑)의 드러난 왼쪽 아래 모서리를 누른다.
    // 윗부분은 옆 카드가 덮고 있어 그 지점을 누르면 옆 카드가 골라진다.
    final rect = tester.getRect(find.byType(FanCardStack<String>));
    await tester.tapAt(Offset(rect.left + 16, rect.bottom - 18));
    await frames(tester, 120);
    expect(selects, [0]);
    expect(picked.value, 0);
    expect(count('selectionClick'), 1);
    // 접힌 더미는 선택 카드 기준 1.4도씩 어긋난다. 가장자리 카드를 고르면 반대쪽이 5.6도다.
    expect(maxAngleDeg(tester), closeTo(5.6, 0.5));
  });

  testWidgets('바깥을 누르면 선택 없이 접힌다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    // 접힌 상태의 단일 버튼(스택 전체)을 눌러 펼친다.
    await tester.tap(find.bySemanticsLabel('카드 5장, 현재 코랄 카드 선택됨. 눌러서 펼치기'));
    await frames(tester, 120);
    expect(find.bySemanticsLabel('접기'), findsOneWidget);
    expect(maxAngleDeg(tester), closeTo(28, 1));

    final rect = tester.getRect(find.byType(FanCardStack<String>));
    await tester.tapAt(Offset(rect.left + 6, rect.top + 6));
    await frames(tester, 120);
    expect(selects, isEmpty);
    expect(picked.value, 2);
    expect(maxAngleDeg(tester), lessThan(5));
    handle.dispose();
  });

  testWidgets('감속 설정이면 펼침이 즉시 최종 각도가 된다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.byType(FanCardStack<String>));
    await frames(tester, 2);
    expect(maxAngleDeg(tester), closeTo(28, 0.5));
  });
}
