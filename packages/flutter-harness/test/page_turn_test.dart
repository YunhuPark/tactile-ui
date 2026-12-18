import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/page_turn.dart';

import 'helpers.dart';

const _pages = ['첫 장 이야기', '둘째 장 이야기', '셋째 장 이야기'];

void main() {
  late List<String> haptics;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: const Scaffold(body: Padding(padding: EdgeInsets.all(20), child: PageTurn(pages: _pages, semanticLabel: '아침 산책'))),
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

  testWidgets('오른쪽을 누르면 넘어가고(selection), 왼쪽으로 밀어도 넘어간다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final box = tester.getRect(find.byType(PageTurn));
    await tester.tapAt(Offset(box.right - 20, box.center.dy));
    await tester.pump(const Duration(milliseconds: 16));
    expect(find.text('첫 장 이야기'), findsOneWidget); // 넘어가는 중에는 앞 장도 보인다
    await frames(tester, 90);
    expect(find.text('첫 장 이야기'), findsNothing);
    expect(find.bySemanticsLabel('아침 산책, 2/3쪽'), findsOneWidget);
    expect(haptics.last, 'HapticFeedbackType.selectionClick');

    await tester.fling(find.byType(PageTurn), const Offset(-200, 0), 800);
    await frames(tester, 90);
    expect(find.text('셋째 장 이야기'), findsOneWidget);

    await tester.tapAt(Offset(box.right - 20, box.center.dy)); // 마지막 장에서 더 넘기면 버틴다
    await frames(tester, 40);
    expect(haptics.last, 'HapticFeedbackType.lightImpact');
    expect(find.text('셋째 장 이야기'), findsOneWidget);
    expect(tester.takeException(), isNull);
    handle.dispose();
  });

  testWidgets('동작 줄이기면 장만 바뀐다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    final box = tester.getRect(find.byType(PageTurn));
    await tester.tapAt(Offset(box.right - 20, box.center.dy));
    await tester.pump();
    expect(find.text('둘째 장 이야기'), findsOneWidget);
    expect(find.text('첫 장 이야기'), findsNothing);
  });
}
