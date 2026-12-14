import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/floating_pill.dart';

import 'helpers.dart';

void main() {
  late FloatingPillController pill;
  setUp(() => pill = FloatingPillController());
  tearDown(() => pill.dispose());

  Widget host() => MaterialApp(home: FloatingPillHost(controller: pill, child: const Scaffold(body: Center(child: Text('본문')))));

  Size pillSize(WidgetTester tester) => tester.getSize(find.descendant(of: find.byType(GestureDetector), matching: find.byType(Container)).first);

  testWidgets('show → 작은 알약, 탭하면 펼쳐지고 다시 탭하면 접힌다', (tester) async {
    await pumpPhone(tester, host());
    expect(find.text('배달 중'), findsNothing);

    pill.show(const PillContent(icon: Icons.delivery_dining_rounded, title: '배달 중', detail: '12분 후 도착', progress: 0.3));
    await frames(tester, 60);
    expect(find.text('배달 중'), findsOneWidget);
    final compact = pillSize(tester);
    expect(compact.height, closeTo(38, 1));

    await tester.tap(find.text('배달 중'));
    await frames(tester, 60);
    expect(pillSize(tester).height, closeTo(96, 1));
    expect(find.text('12분 후 도착'), findsOneWidget);

    await tester.tap(find.text('배달 중'));
    await frames(tester, 60);
    expect(pillSize(tester).height, closeTo(38, 1));
  });

  testWidgets('complete 는 펼쳐 알리고 잠시 뒤 사라진다', (tester) async {
    await pumpPhone(tester, host());
    pill.show(const PillContent(icon: Icons.upload_rounded, title: '업로드 중', progress: 0.5));
    await frames(tester, 30);
    pill.complete('업로드 완료', hideAfter: const Duration(seconds: 1));
    await frames(tester, 40);
    expect(find.text('업로드 완료'), findsOneWidget);
    expect(pill.expanded, isTrue);
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 40);
    expect(find.text('업로드 완료'), findsNothing);
  });

  testWidgets('스크린리더: 상태 문장을 읽고 탭으로 펼친다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    pill.show(const PillContent(icon: Icons.timer_rounded, title: '타이머', detail: '3분 남음'));
    await frames(tester, 30);
    final node = find.semantics.byPredicate((n) => n.label == '타이머, 3분 남음');
    expect(node, findsOne);
    tester.semantics.tap(node);
    await frames(tester, 30);
    expect(pill.expanded, isTrue);
    semantics.dispose();
  });
}
