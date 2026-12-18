import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/streaming_text.dart';

import 'helpers.dart';

const _answer = '좋아요. 세 줄로 정리했어요.';

void main() {
  late List<String> haptics;

  Widget host({bool reduce = false, String text = _answer, VoidCallback? onDone}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(body: StreamingText(text: text, charsPerSecond: 50, onDone: onDone)),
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

  String shown(WidgetTester tester) => tester.widget<RichText>(find.byType(RichText).first).text.toPlainText();

  testWidgets('한 글자씩 이어서 쓰고, 다 쓰면 커서가 사라지며 selectionClick 한 번', (tester) async {
    final handle = tester.ensureSemantics();
    var done = 0;
    await pumpPhone(tester, host(onDone: () => done++));
    expect(find.bySemanticsLabel('답을 쓰는 중'), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(milliseconds: 100));
    final mid = shown(tester).replaceAll('▍', '');
    expect(mid.isNotEmpty && mid.length < _answer.length, isTrue, reason: mid);
    for (var i = 0; i < 40; i++) {
      await tester.pump(const Duration(milliseconds: 20));
    }
    expect(shown(tester), _answer);
    expect(find.bySemanticsLabel(_answer), findsOneWidget);
    expect(done, 1);
    expect(haptics.where((h) => h == 'HapticFeedbackType.selectionClick').length, 1);
    handle.dispose();
  });

  testWidgets('글을 이어 붙이면 앞부분을 다시 쓰지 않고 이어서 쓴다', (tester) async {
    await pumpPhone(tester, host(text: '첫 줄'));
    await frames(tester, 20);
    expect(shown(tester), '첫 줄');
    await tester.pumpWidget(host(text: '첫 줄 다음 줄'));
    await tester.pump(const Duration(milliseconds: 20));
    expect(shown(tester).startsWith('첫 줄'), isTrue);
    await frames(tester, 30);
    expect(shown(tester), '첫 줄 다음 줄');
  });

  testWidgets('동작 줄이기면 바로 다 보인다', (tester) async {
    var done = 0;
    await pumpPhone(tester, host(reduce: true, onDone: () => done++));
    await tester.pump();
    expect(shown(tester), _answer);
    expect(done, 1);
    expect(haptics, isEmpty);
  });
}
