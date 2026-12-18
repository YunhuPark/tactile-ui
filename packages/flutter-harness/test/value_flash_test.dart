import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/value_flash.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host(num v, {bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(body: Center(child: ValueFlash(value: v, semanticLabel: '우리 팀', format: (n) => '$n%'))),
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

  testWidgets('오르면 ▲ 와 빨강, 내리면 ▼ 와 파랑. 바뀔 때마다 selectionClick', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host(54));
    expect(find.text('54%'), findsOneWidget);
    expect(haptics, isEmpty);

    await tester.pumpWidget(host(57));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('▲ 3%'), findsOneWidget);
    expect(tester.widget<Text>(find.text('57%')).style!.color, const Color(0xFFF04452));
    expect(find.bySemanticsLabel('우리 팀 57%, 올라서 3%'), findsOneWidget);
    await frames(tester, 60); // 번쩍임이 가라앉는다
    expect(tester.hasRunningAnimations, isFalse);

    await tester.pumpWidget(host(52));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('▼ 5%'), findsOneWidget);
    expect(tester.widget<Text>(find.text('52%')).style!.color, const Color(0xFF3182F6));
    expect(haptics.where((h) => h == 'HapticFeedbackType.selectionClick').length, 2);
    await frames(tester, 60);
    handle.dispose();
  });

  testWidgets('동작 줄이기면 번쩍이지 않고 화살표만 붙는다', (tester) async {
    await pumpPhone(tester, host(10, reduce: true));
    await tester.pumpWidget(host(12, reduce: true));
    await tester.pump();
    expect(find.text('▲ 2%'), findsOneWidget);
    expect(tester.hasRunningAnimations, isFalse);
  });
}
