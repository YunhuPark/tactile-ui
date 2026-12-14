import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/confetti_burst.dart';
import 'package:tactile_harness/tactile/social_discovery_kit.dart';

import 'helpers.dart';

void main() {
  late List<String> liked, passed;
  setUp(() {
    liked = [];
    passed = [];
  });

  Widget host() => MaterialApp(
        home: Scaffold(
          body: SocialDiscoveryScreen(
            profiles: demoProfiles.take(3).toList(),
            // 지우·서연은 이미 나를 좋아한다
            onLike: (p) async {
              liked.add(p.id);
              return p.id != 'minjun';
            },
            onPass: (p) => passed.add(p.id),
          ),
        ),
      );

  SocialDiscoveryScreenState s(WidgetTester t) => t.state(find.byType(SocialDiscoveryScreen));

  testWidgets('서로 좋아요면 축하 파티클 + 매칭 배너, 목록에 추가', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.byTooltip('좋아요'));
    await frames(tester, 40);
    expect(liked, ['jiwoo']);
    expect(find.text('서로 좋아요!'), findsOneWidget);
    expect(tester.state<ConfettiBurstState>(find.byType(ConfettiBurst)).activeParticles, greaterThan(0));
    expect(s(tester).matches.map((p) => p.id), ['jiwoo']);
    // 배너는 잠시 뒤 스스로 닫힌다
    await tester.pump(const Duration(milliseconds: 2700));
    await frames(tester, 10);
    expect(find.text('서로 좋아요!'), findsNothing);
  });

  testWidgets('상대가 아직이면 매칭 없음, 패스는 onPass', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.byTooltip('패스'));
    await frames(tester, 40);
    expect(passed, ['jiwoo']);
    await tester.tap(find.byTooltip('좋아요'));
    await frames(tester, 40);
    expect(liked, ['minjun']);
    expect(find.text('서로 좋아요!'), findsNothing);
    expect(s(tester).matches, isEmpty);
  });

  testWidgets('매칭 목록을 길게 눌러 매칭 취소', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.byTooltip('좋아요'));
    await frames(tester, 40);
    await tester.tap(find.text('서로 좋아요!')); // 배너 닫기
    await frames(tester, 10);
    await tester.longPress(find.text('지우').first);
    await frames(tester, 30);
    await tester.tap(find.text('매칭 취소'));
    await frames(tester, 30);
    expect(s(tester).matches, isEmpty);
  });

  testWidgets('모두 넘기면 빈 화면, 버튼은 꺼진다', (tester) async {
    await pumpPhone(tester, host());
    for (var i = 0; i < 3; i++) {
      await tester.tap(find.byTooltip('패스'));
      await frames(tester, 40);
    }
    expect(find.text('오늘의 추천을 모두 봤어요'), findsOneWidget);
    expect(tester.widget<IconButton>(find.widgetWithIcon(IconButton, Icons.favorite_rounded)).onPressed, isNull);
  });

  testWidgets('스크린리더: 매칭을 소리로 알린다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await tester.tap(find.byTooltip('좋아요'));
    await frames(tester, 40);
    expect(find.semantics.byPredicate((n) => n.label == '지우님과 서로 좋아요! 매칭됐어요'), findsOne);
    semantics.dispose();
  });
}
