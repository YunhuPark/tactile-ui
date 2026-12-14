import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/fintech_wallet_kit.dart';
import 'package:tactile_harness/tactile/slide_to_act.dart';

import 'helpers.dart';

Future<void> _openSendSheet(WidgetTester tester) async {
  await pumpPhone(tester, const FintechWalletApp());
  await tester.pump(const Duration(seconds: 2)); // 스켈레톤 로딩 종료
  await tester.tap(find.text('송금'));
  await tester.pump();
  await frames(tester);
}

void main() {
  testWidgets('송금 시트: 첫 디텐트에서 Slide to Act 가 화면 안에 있다 (0.1.0 회귀)', (tester) async {
    await _openSendSheet(tester);
    expect(tester.getRect(find.byType(SlideToAct)).bottom, lessThan(812));
  });

  testWidgets('끝까지 밀면 송금 완료 후 시트가 닫힌다', (tester) async {
    await _openSendSheet(tester);
    final slider = find.byType(SlideToAct);
    final thumb = find.descendant(of: slider, matching: find.byType(GestureDetector)).first;
    await tester.timedDrag(thumb, Offset(tester.getSize(slider).width, 0), const Duration(milliseconds: 400));
    await tester.pump();
    expect(find.text('송금 완료'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 600));
    await frames(tester);
    expect(find.byType(SlideToAct), findsNothing);
  });

  testWidgets('끝까지 밀지 않으면 시트가 그대로다', (tester) async {
    await _openSendSheet(tester);
    final slider = find.byType(SlideToAct);
    final thumb = find.descendant(of: slider, matching: find.byType(GestureDetector)).first;
    await tester.timedDrag(thumb, Offset(tester.getSize(slider).width * 0.4, 0), const Duration(milliseconds: 300));
    await frames(tester);
    expect(find.text('송금 완료'), findsNothing);
    expect(find.byType(SlideToAct), findsOneWidget);
  });
}
