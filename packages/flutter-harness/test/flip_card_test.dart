import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/flip_card.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: const Scaffold(
            body: Padding(
              padding: EdgeInsets.all(20),
              child: FlipCard(
                semanticLabel: '오늘의 카드',
                front: ColoredBox(color: Colors.indigo, child: Center(child: Text('눌러서 뒤집기'))),
                back: ColoredBox(color: Colors.white, child: Center(child: Text('작은 행운'))),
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

  testWidgets('누르면 반 바퀴 돌아 뒷면이 나오고 lightImpact, 다시 누르면 앞면', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(find.text('눌러서 뒤집기'), findsOneWidget);
    expect(find.bySemanticsLabel('오늘의 카드, 앞면. 눌러서 뒤집기'), findsOneWidget);

    await tester.tap(find.byType(FlipCard));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('눌러서 뒤집기'), findsOneWidget); // 돌기 시작할 때는 아직 앞면
    await frames(tester, 90);
    expect(find.text('작은 행운'), findsOneWidget);
    expect(find.text('눌러서 뒤집기'), findsNothing);
    expect(find.bySemanticsLabel('오늘의 카드, 뒷면. 눌러서 뒤집기'), findsOneWidget);
    expect(haptics.where((h) => h == 'HapticFeedbackType.lightImpact').length, 1);

    await tester.tap(find.byType(FlipCard));
    await frames(tester, 90);
    expect(find.text('눌러서 뒤집기'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('동작 줄이기면 회전 없이 바로 뒷면', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.byType(FlipCard));
    await tester.pump();
    expect(find.text('작은 행운'), findsOneWidget);
  });
}
