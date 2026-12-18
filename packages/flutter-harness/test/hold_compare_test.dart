import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/hold_compare.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host() => const MaterialApp(
        home: Scaffold(
          body: HoldCompare(
            semanticLabel: '보정한 사진',
            before: ColoredBox(color: Colors.grey, child: Center(child: Text('전'))),
            after: ColoredBox(color: Colors.orange, child: Center(child: Text('후'))),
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

  double beforeOpacity(WidgetTester tester) => tester.widget<AnimatedOpacity>(find.byType(AnimatedOpacity)).opacity;

  testWidgets('누르고 있는 동안만 원본, 떼면 돌아온다. 누를 때 light 한 번', (tester) async {
    await pumpPhone(tester, host());
    expect(beforeOpacity(tester), 0);
    expect(find.text('적용'), findsOneWidget);
    final g = await tester.startGesture(tester.getCenter(find.byType(HoldCompare)));
    await tester.pump(const Duration(milliseconds: 300));
    expect(beforeOpacity(tester), 1);
    expect(find.text('원본'), findsOneWidget);
    expect(haptics, ['HapticFeedbackType.lightImpact']);
    await g.up();
    await tester.pump(const Duration(milliseconds: 300));
    expect(beforeOpacity(tester), 0);
    expect(find.text('적용'), findsOneWidget);
  });

  testWidgets('스크린리더는 두 번 탭으로 켜고 끈다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = tester.getSemantics(find.bySemanticsLabel(RegExp('^보정한 사진')));
    tester.binding.pipelineOwner.semanticsOwner!.performAction(node.id, SemanticsAction.tap);
    await tester.pump();
    expect(beforeOpacity(tester), 1);
    handle.dispose();
  });
}
