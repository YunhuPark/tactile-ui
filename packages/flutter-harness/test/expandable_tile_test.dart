import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/expandable_tile.dart';

import 'helpers.dart';

void main() {
  late List<bool> changes;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Align(
              alignment: Alignment.topCenter,
              child: ExpandableTile(title: const Text('질문'), onChanged: changes.add, child: const SizedBox(height: 80, child: Text('대답'))),
            ),
          ),
        ),
      );
  double height(WidgetTester tester) => tester.getSize(find.byType(ExpandableTile)).height;

  setUp(() => changes = []);

  testWidgets('누르면 펼쳐지고 다시 누르면 접힌다', (tester) async {
    await pumpPhone(tester, host());
    expect(height(tester), 56);
    expect(find.text('대답'), findsNothing);
    await tester.tap(find.text('질문'));
    await frames(tester, 60);
    expect(height(tester), closeTo(56 + 80 + 18, 1));
    await tester.tap(find.text('질문'));
    await frames(tester, 60);
    expect(height(tester), closeTo(56, 1));
    expect(find.text('대답'), findsNothing);
    expect(changes, [true, false]);
  });

  testWidgets('펼쳐지는 도중에 다시 눌러도 접힌 채로 끝난다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('질문'));
    await frames(tester, 6);
    await tester.tap(find.text('질문'));
    await frames(tester, 60);
    expect(height(tester), closeTo(56, 1));
    expect(find.text('대답'), findsNothing);
  });

  testWidgets('애니메이션 줄이기: 바로 펼쳐진다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.text('질문'));
    await tester.pump();
    expect(height(tester), closeTo(56 + 80 + 18, 1));
  });
}
