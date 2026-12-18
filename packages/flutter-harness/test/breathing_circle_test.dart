import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/breathing_circle.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host(bool on, {bool reduce = false, ValueChanged<int>? onCycle}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Center(
              child: BreathingCircle(
                running: on,
                inhale: const Duration(milliseconds: 400),
                exhale: const Duration(milliseconds: 600),
                onCycle: onCycle,
              ),
            ),
          ),
        ),
      );

  setUp(() {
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
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  testWidgets('들이쉬기(light) → 내쉬기(selection) 를 되풀이하고, 멈추면 글자가 사라진다', (tester) async {
    final cycles = <int>[];
    await pumpPhone(tester, host(false, onCycle: cycles.add));
    expect(find.text('들이쉬기'), findsNothing);

    await tester.pumpWidget(host(true, onCycle: cycles.add));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('들이쉬기'), findsOneWidget);
    expect(haptics.last, 'HapticFeedbackType.lightImpact');
    await frames(tester, 30); // 400ms 지나 내쉬기
    expect(find.text('내쉬기'), findsOneWidget);
    expect(haptics.last, 'HapticFeedbackType.selectionClick');
    await frames(tester, 40); // 600ms 지나 한 번 다 쉼
    expect(cycles, [1]);
    expect(find.text('들이쉬기'), findsOneWidget);

    await tester.pumpWidget(host(false, onCycle: cycles.add));
    await frames(tester, 60);
    expect(find.text('들이쉬기'), findsNothing);
    expect(find.text('내쉬기'), findsNothing);
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('처음부터 켜 두면 바로 시작한다', (tester) async {
    await pumpPhone(tester, host(true));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('들이쉬기'), findsOneWidget);
    await tester.pumpWidget(host(false));
    await frames(tester, 60);
  });

  testWidgets('동작 줄이기면 원은 그대로, 글자와 진동만 바뀐다', (tester) async {
    await pumpPhone(tester, host(true, reduce: true));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('들이쉬기'), findsOneWidget);
    expect(tester.hasRunningAnimations, isFalse);
    await tester.pump(const Duration(milliseconds: 450));
    expect(find.text('내쉬기'), findsOneWidget);
    await tester.pumpWidget(host(false, reduce: true));
    await tester.pump(const Duration(seconds: 1));
  });
}
