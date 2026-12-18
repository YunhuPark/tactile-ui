import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/progress_ring.dart';

import 'helpers.dart';

void main() {
  late ValueNotifier<double> progress;
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Center(
              child: ValueListenableBuilder(
                valueListenable: progress,
                builder: (_, value, _) => ProgressRing(progress: value, semanticLabel: '걸음 목표', size: 120),
              ),
            ),
          ),
        ),
      );

  setUp(() {
    progress = ValueNotifier(0.5);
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
    progress.dispose();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  int heavy() => haptics.where((h) => h == 'HapticFeedbackType.heavyImpact').length;

  double painted(WidgetTester tester) {
    final paint = tester.widget<CustomPaint>(
      find.descendant(of: find.byType(ProgressRing), matching: find.byType(CustomPaint)),
    );
    return (paint.painter! as ProgressRingPainter).value;
  }

  testWidgets('처음엔 0에서 시작해 스프링으로 차오르고, 값과 이름을 함께 읽힌다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(painted(tester), lessThan(0.05));
    await frames(tester, 90);
    expect(painted(tester), closeTo(0.5, 0.01));
    expect(tester.getSemantics(find.byType(ProgressRing)), matchesSemantics(label: '걸음 목표', value: '50%'));
    expect(find.text('50%'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('목표를 처음 넘을 때만 heavyImpact 한 번', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    progress.value = 0.9;
    await frames(tester, 60);
    expect(heavy(), 0);
    progress.value = 1.2;
    await frames(tester, 60);
    expect(heavy(), 1);
    expect(painted(tester), closeTo(1, 0.001)); // 넘쳐도 꽉 찬 링
    progress.value = 1.4;
    await frames(tester, 30);
    expect(heavy(), 1);
    // 내려갔다가 다시 넘으면 또 한 번
    progress.value = 0.6;
    await frames(tester, 30);
    progress.value = 1.0;
    await frames(tester, 30);
    expect(heavy(), 2);
  });

  testWidgets('동작 줄이기면 바로 목표 값으로 그린다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.pump();
    expect(painted(tester), closeTo(0.5, 0.001));
  });
}
