import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/floating_hearts.dart';

import 'helpers.dart';

class _Host extends StatefulWidget {
  const _Host({this.reduce = false});
  final bool reduce;
  @override
  State<_Host> createState() => _HostState();
}

class _HostState extends State<_Host> {
  int n = 10;
  @override
  Widget build(BuildContext context) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: widget.reduce),
          child: Scaffold(
            body: Center(child: FloatingHearts(count: n, semanticLabel: '응원하기', maxHearts: 5, onTap: () => setState(() => n++))),
          ),
        ),
      );
}

void main() {
  late List<String> haptics;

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

  /// 떠 있는 하트 수(버튼 안의 하트 하나는 뺀다)
  int floating(WidgetTester tester) => find.text('♥').evaluate().length - 1;

  testWidgets('누를 때마다 하트가 떠오르고 lightImpact, 최대 개수를 넘지 않으며 다 오르면 사라진다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, const _Host());
    expect(find.bySemanticsLabel('응원하기, 10번'), findsOneWidget);
    for (var i = 0; i < 8; i++) {
      await tester.tap(find.bySemanticsLabel(RegExp(r'^응원하기')));
      await tester.pump(const Duration(milliseconds: 50));
    }
    expect(find.bySemanticsLabel('응원하기, 18번'), findsOneWidget);
    expect(floating(tester), 5);
    expect(haptics.where((h) => h == 'HapticFeedbackType.lightImpact').length, 8);
    await frames(tester, 100);
    expect(floating(tester), 0);
    expect(tester.takeException(), isNull);
    handle.dispose();
  });

  testWidgets('동작 줄이기면 하트가 떠오르지 않는다', (tester) async {
    await pumpPhone(tester, const _Host(reduce: true));
    await tester.tap(find.text('♥'));
    await frames(tester, 30);
    expect(floating(tester), 0);
    expect(haptics.length, 1);
  });
}
