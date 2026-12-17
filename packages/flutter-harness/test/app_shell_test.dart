import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/app_shell.dart';
import 'package:tactile_harness/tactile/slide_to_act.dart';

import 'helpers.dart';

/// `tactile-ui scaffold --spec test/specs/all_kinds.json` 결과물 검사 (4종 화면 모두 포함).
void main() {
  testWidgets('생성된 앱 뼈대: 네 탭을 오가며 각 화면이 그려진다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 2));
    expect(find.text('대시보드'), findsWidgets);

    for (final (tab, title) in const [('피드', '피드'), ('실행', '실행'), ('나', '프로필')]) {
      await tester.tap(find.descendant(of: find.byType(NavigationBar), matching: find.text(tab)));
      await tester.pump();
      await frames(tester, 40);
      expect(find.text(title), findsWidgets, reason: '$tab 탭');
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets('홈 버튼 → 시트가 처음 높이일 때 확정 버튼이 화면 안에 있다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 2));
    await tester.tap(find.text('적립'));
    await frames(tester, 60);
    expect(find.byType(SlideToAct).hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
