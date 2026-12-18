import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/scan_frame.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host(bool found, {bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(body: ScanFrame(found: found, hint: '잎을 맞춰 주세요', foundLabel: '몬스테라 같아요')),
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

  testWidgets('찾는 동안은 움직이고, 찾으면 medium 과 함께 멈추며 상태를 읽어 준다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host(false));
    await tester.pump(const Duration(milliseconds: 100));
    expect(find.text('잎을 맞춰 주세요'), findsOneWidget);
    expect(tester.hasRunningAnimations, isTrue);

    await tester.pumpWidget(host(true));
    await frames(tester, 90);
    expect(find.text('몬스테라 같아요'), findsOneWidget);
    expect(haptics, ['HapticFeedbackType.mediumImpact']);
    expect(tester.hasRunningAnimations, isFalse);
    handle.dispose();
  });

  testWidgets('동작 줄이기면 처음부터 멈춰 있다', (tester) async {
    await pumpPhone(tester, host(false, reduce: true));
    await tester.pump();
    expect(tester.hasRunningAnimations, isFalse);
    await tester.pumpWidget(host(true, reduce: true));
    await tester.pump();
    expect(find.text('몬스테라 같아요'), findsOneWidget);
  });
}
