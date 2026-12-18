import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/live_tracker.dart';

import 'helpers.dart';

const steps = ['주문 접수', '준비 중', '가는 중', '도착'];

void main() {
  late ValueNotifier<int> stage;
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(20),
              child: ValueListenableBuilder(
                valueListenable: stage,
                builder: (_, value, _) => LiveTracker(steps: steps, current: value, eta: '약 8분 남음', color: Colors.blue),
              ),
            ),
          ),
        ),
      );

  setUp(() {
    stage = ValueNotifier(0);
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
    stage.dispose();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  int count(String type) => haptics.where((h) => h == 'HapticFeedbackType.$type').length;

  /// 채워진 막대의 너비
  double fillWidth(WidgetTester tester) {
    final boxes = tester.widgetList<Positioned>(
      find.descendant(of: find.byType(LiveTracker), matching: find.byType(Positioned)),
    );
    return boxes.elementAt(1).width ?? 0;
  }

  testWidgets('지금 단계와 남은 시간을 보여 주고, 단계 이름을 스크린리더가 읽는다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(find.text('약 8분 남음'), findsOneWidget);
    expect(find.bySemanticsLabel('지금 단계 주문 접수, 1/4'), findsOneWidget);
    expect(fillWidth(tester), 0);
    await frames(tester, 300); // 물결은 세 번 돌고 멈춘다
    expect(tester.hasRunningAnimations, isFalse);
    handle.dispose();
  });

  testWidgets('단계가 넘어가면 막대가 차오르고 selectionClick, 마지막엔 heavyImpact', (tester) async {
    await pumpPhone(tester, host());
    stage.value = 1;
    await frames(tester, 60);
    final span = tester.getSize(find.byType(LiveTracker)).width - 12;
    expect(fillWidth(tester), closeTo(span / 3, 1));
    expect(count('selectionClick'), 1);
    stage.value = 3;
    await frames(tester, 60);
    expect(fillWidth(tester), closeTo(span, 1));
    expect(count('heavyImpact'), 1);
    // 마지막 단계에서는 남은 시간을 숨긴다
    expect(find.text('약 8분 남음'), findsNothing);
  });

  testWidgets('동작 줄이기면 막대가 바로 차고 물결이 없다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    stage.value = 2;
    await tester.pump();
    final span = tester.getSize(find.byType(LiveTracker)).width - 12;
    expect(fillWidth(tester), closeTo(span * 2 / 3, 1));
    expect(tester.hasRunningAnimations, isFalse);
  });
}
