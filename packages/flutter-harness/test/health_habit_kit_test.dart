import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/health_habit_kit.dart';
import 'package:tactile_harness/tactile/scrubbing_chart.dart';
import 'package:tactile_harness/tactile/spring_toggle.dart';
import 'package:tactile_harness/tactile/sticky_tab_sync.dart';

import 'helpers.dart';

void main() {
  late List<String> changes, haptics;
  setUp(() {
    changes = [];
    haptics = [];
  });

  Widget host() => MaterialApp(
        home: Scaffold(
          body: HealthDashboard(
            steps: demoSteps,
            sleep: demoSleep,
            habits: demoHabits.take(3).toList(),
            initialDone: const {'water'},
            onHabitChanged: (h, v) => changes.add('${h.id}:$v'),
          ),
        ),
      );

  HealthDashboardState s(WidgetTester t) => t.state(find.byType(HealthDashboard));

  Future<void> goHabits(WidgetTester tester) async {
    await tester.tap(find.descendant(of: find.byType(StickyTabSync), matching: find.text('습관')).first);
    await frames(tester, 90);
  }

  testWidgets('첫 화면: 오늘 걸음과 남은 목표', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 30);
    expect(find.text('오늘 걸음'), findsOneWidget);
    expect(find.text('9,030걸음'), findsOneWidget);
    expect(find.text('목표까지 970걸음'), findsOneWidget);
  });

  testWidgets('차트를 훑으면 그날 값이 크게 뜨고, 놓으면 오늘로 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    final r = tester.getRect(find.byType(ScrubbingChart).first);
    final g = await tester.startGesture(Offset(r.left + 2, r.center.dy));
    await g.moveBy(const Offset(30, 0));
    await tester.pump();
    await g.moveTo(Offset(r.left + r.width * 5 / 6, r.center.dy)); // 토요일
    await tester.pump();
    expect(find.text('토요일 걸음'), findsOneWidget);
    expect(find.text('12,890걸음'), findsWidgets);
    expect(find.text('목표 달성 🎉'), findsOneWidget);
    await g.up();
    await tester.pump();
    expect(find.text('오늘 걸음'), findsOneWidget);
  });

  testWidgets('습관 탭으로 이동해 모두 켜면 완료 + heavyImpact 한 번', (tester) async {
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method == 'HapticFeedback.vibrate') haptics.add(call.arguments as String);
      return null;
    });
    addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
    await pumpPhone(tester, host());
    await goHabits(tester);
    expect(tester.state<StickyTabSyncState>(find.byType(StickyTabSync)).active, 2);
    haptics.clear();

    await tester.tap(find.byType(SpringToggle).at(1));
    await frames(tester, 30);
    expect(s(tester).allDone, isFalse);
    await tester.tap(find.byType(SpringToggle).at(2));
    await frames(tester, 30);
    expect(s(tester).allDone, isTrue);
    expect(changes, ['stretch:true', 'walk:true']);
    expect(find.text('오늘 습관을 모두 지켰어요 🎉'), findsOneWidget);
    expect(haptics.where((h) => h == 'HapticFeedbackType.heavyImpact').length, 1);

    // 하나를 끄면 다시 남은 개수
    await tester.tap(find.byType(SpringToggle).at(0));
    await frames(tester, 30);
    expect(s(tester).done, {'stretch', 'walk'});
    expect(find.text('남은 습관 1개'), findsOneWidget);
  });

  testWidgets('스크린리더: 링이 완료 개수를 읽는다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await frames(tester, 30);
    expect(find.semantics.byPredicate((n) => n.label == '오늘 습관 3개 중 1개 완료'), findsOne);
    semantics.dispose();
  });
}
