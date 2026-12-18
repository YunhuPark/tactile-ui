import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/mini_player.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: const Scaffold(
            body: Align(
              alignment: Alignment.bottomCenter,
              child: Padding(padding: EdgeInsets.all(16), child: MiniPlayer(title: '새벽 산책', subtitle: '잔잔한 밴드')),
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

  testWidgets('재생은 light, 누르면 큰 화면으로 펼쳐지고(selection) 다시 누르면 접힌다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final bar = find.byType(MiniPlayer);
    expect(tester.getSize(bar).height, 64);

    await tester.tap(find.bySemanticsLabel('재생'));
    await tester.pump();
    expect(haptics.last, 'HapticFeedbackType.lightImpact');
    expect(find.bySemanticsLabel(RegExp('^새벽 산책, 재생 중. 눌러서 펼치기')), findsOneWidget);

    await tester.tap(find.text('잔잔한 밴드'));
    await frames(tester, 90);
    expect(haptics.last, 'HapticFeedbackType.selectionClick');
    expect(tester.getSize(bar).height, closeTo(400, 1));
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('3:00'), findsOneWidget);
    expect(find.text('0:00'), findsNothing); // 재생 중이라 시간이 흐른다
    expect(tester.takeException(), isNull);

    await tester.tap(find.text('잔잔한 밴드'));
    await frames(tester, 90);
    expect(tester.getSize(bar).height, closeTo(64, 1));
    await tester.tap(find.bySemanticsLabel('멈춤'));
    await tester.pump();
    handle.dispose();
  });

  testWidgets('동작 줄이기면 바로 펼쳐진다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.text('잔잔한 밴드'));
    await tester.pump();
    expect(tester.getSize(find.byType(MiniPlayer)).height, 400);
  });
}
