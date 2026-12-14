import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/delivery_status_kit.dart';
import 'package:tactile_harness/tactile/morphing_action_button.dart';

import 'helpers.dart';

void main() {
  late bool fail;
  setUp(() => fail = false);

  Widget host() => MaterialApp(
        home: Scaffold(
          body: DeliveryTrackingScreen(
            onOrder: () async {
              await Future<void>.delayed(const Duration(milliseconds: 300));
              if (fail) throw Exception('결제 실패');
            },
            track: () => demoDeliveryStream(step: const Duration(milliseconds: 400)),
          ),
        ),
      );

  DeliveryTrackingScreenState s(WidgetTester t) => t.state(find.byType(DeliveryTrackingScreen));

  Future<void> order(WidgetTester tester) async {
    await tester.tap(find.byType(MorphingActionButton));
    await tester.pump(const Duration(milliseconds: 300)); // 주문 요청
    await frames(tester, 50); // 체크 → 추적 시작
  }

  testWidgets('주문 전: 가게·주문 버튼, 알약 없음', (tester) async {
    await pumpPhone(tester, host());
    expect(find.text('Tactile 분식'), findsOneWidget);
    expect(find.text('18,000원 주문하기'), findsOneWidget);
    expect(s(tester).pill.visible, isFalse);
  });

  testWidgets('주문하면 알약이 뜨고 단계가 진행되며, 도착하면 펼쳐 알린 뒤 사라진다', (tester) async {
    await pumpPhone(tester, host());
    await order(tester);
    expect(s(tester).stage, DeliveryStage.accepted);
    expect(s(tester).pill.visible, isTrue);
    expect(s(tester).pill.content!.title, '주문 접수');

    await tester.pump(const Duration(milliseconds: 400));
    await frames(tester, 10);
    expect(s(tester).stage, DeliveryStage.cooking);
    expect(s(tester).pill.content!.progress, 0.3);

    for (var i = 0; i < 3; i++) {
      await tester.pump(const Duration(milliseconds: 400));
      await frames(tester, 10);
    }
    expect(s(tester).stage, DeliveryStage.arrived);
    expect(s(tester).pill.expanded, isTrue);
    expect(s(tester).pill.content!.done, isTrue);

    await tester.pump(const Duration(seconds: 3));
    await frames(tester, 30);
    expect(s(tester).pill.visible, isFalse);
  });

  testWidgets('주문이 실패하면 추적을 시작하지 않는다', (tester) async {
    fail = true;
    await pumpPhone(tester, host());
    await order(tester);
    expect(s(tester).stage, DeliveryStage.ordered);
    expect(s(tester).pill.visible, isFalse);
    expect(tester.state<MorphingActionButtonState>(find.byType(MorphingActionButton)).state, MorphState.failure);
    await tester.pump(const Duration(seconds: 2));
  });

  testWidgets('스크린리더: 알약이 진행 상황을 읽는다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await order(tester);
    expect(find.semantics.byPredicate((n) => n.label == '주문 접수, 가게에서 주문을 확인했어요'), findsOne);
    semantics.dispose();
    // 남은 스트림 정리
    await tester.pump(const Duration(seconds: 5));
  });
}
