import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/drag_pin.dart';

import 'helpers.dart';

const _spots = [
  PinSpot(Offset(140, 100), '역 1번 출구 앞'),
  PinSpot(Offset(300, 228), '공원 정문'),
  PinSpot(Offset(430, 372), '도서관 건너편'),
];

class _Host extends StatefulWidget {
  const _Host();
  @override
  State<_Host> createState() => _HostState();
}

class _HostState extends State<_Host> {
  int at = 1;
  @override
  Widget build(BuildContext context) => MaterialApp(
        home: Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(20),
            child: DragPin(spots: _spots, value: at, height: 300, onChanged: (i) => setState(() => at = i)),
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

  testWidgets('지도를 끌면 핀이 들리고(light), 놓으면 가까운 장소로 맞춰지며 medium', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, const _Host());
    expect(find.text('공원 정문'), findsOneWidget);

    final g = await tester.startGesture(tester.getCenter(find.byType(DragPin)));
    for (var i = 0; i < 10; i++) {
      await g.moveBy(const Offset(-13, -14));
      await tester.pump(const Duration(milliseconds: 16));
    }
    expect(haptics.first, 'HapticFeedbackType.lightImpact');
    expect(find.text('놓으면 가까운 곳으로 맞춰요'), findsOneWidget);
    await g.up();
    await frames(tester, 90);
    expect(find.text('도서관 건너편'), findsOneWidget);
    expect(haptics.last, 'HapticFeedbackType.mediumImpact');
    expect(find.bySemanticsLabel('장소 고르기'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('스크린리더는 늘리기·줄이기로 장소를 하나씩 옮긴다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, const _Host());
    expect(tester.getSemantics(find.bySemanticsLabel('장소 고르기')).value, '공원 정문');
    tester.semantics.performAction(find.semantics.byPredicate((n) => n.label == '장소 고르기'), SemanticsAction.increase);
    await frames(tester, 60);
    expect(find.text('도서관 건너편'), findsOneWidget);
    handle.dispose();
  });
}
