import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

/// 스프링은 프레임 단위로 진행되므로 실제처럼 16ms 프레임을 여러 번 돌린다.
/// (스켈레톤 shimmer 처럼 끝나지 않는 애니메이션이 있어 pumpAndSettle 은 쓰지 않는다)
Future<void> frames(WidgetTester tester, [int n = 90]) async {
  for (var i = 0; i < n; i++) {
    await tester.pump(const Duration(milliseconds: 16));
  }
}

/// 375×812 (iPhone 13 mini 급) 화면에서 위젯을 띄운다.
Future<void> pumpPhone(WidgetTester tester, Widget child) async {
  await tester.binding.setSurfaceSize(const Size(375, 812));
  addTearDown(() => tester.binding.setSurfaceSize(null));
  await tester.pumpWidget(child);
}

Widget screen(Widget body) => MaterialApp(home: Scaffold(body: body));

/// 앱 뼈대 아래 막대의 탭 칸들
final Finder shellTabs = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('tab-'));

/// 이름으로 찾은 탭
Finder shellTab(String name) => find.descendant(of: shellTabs, matching: find.text(name));
