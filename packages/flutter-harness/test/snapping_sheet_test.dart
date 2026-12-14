import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/snapping_sheet.dart';

import 'helpers.dart';

void main() {
  testWidgets('showTactileSheet: 첫 디텐트(60%)로 열리고 바깥을 탭하면 닫힌다', (tester) async {
    await pumpPhone(
      tester,
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: Center(
              child: TextButton(
                onPressed: () => showTactileSheet<void>(context, builder: (_) => const Text('시트 내용')),
                child: const Text('열기'),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('열기'));
    await tester.pump();
    await frames(tester);
    expect(find.text('시트 내용'), findsOneWidget);

    final top = tester.getTopLeft(find.byType(SnappingSheet).last).dy;
    final sheetTop = tester.getTopLeft(find.text('시트 내용')).dy;
    expect(sheetTop, inInclusiveRange(812 * 0.4 - 1 + top, 812 * 0.4 + 60 + top), reason: '시트 윗변이 화면 40% 지점 근처');

    await tester.tapAt(const Offset(187, 80)); // 시트 위쪽 바깥
    await tester.pump();
    await frames(tester);
    expect(find.text('시트 내용'), findsNothing);
  });

  testWidgets('snapTo: 디텐트가 바뀌면 콜백이 불린다', (tester) async {
    final key = GlobalKey<SnappingSheetState>();
    final changes = <int>[];
    await pumpPhone(
      tester,
      MaterialApp(
        home: SnappingSheet(
          key: key,
          detents: const [0.3, 0.6, 0.9],
          onDetentChanged: changes.add,
          body: const SizedBox.expand(),
          sheet: const Text('본문'),
        ),
      ),
    );
    key.currentState!.snapTo(2);
    await frames(tester);
    expect(key.currentState!.index, 2);
    expect(changes, [2]);
  });
}
