import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/reorder_list.dart';

import 'helpers.dart';

void main() {
  late List<String> rows;
  late int longPresses;

  // 스크롤되는 목록 안, 길게 누르기가 있는 줄에 넣는다. 손잡이는 둘 다에게 이겨야 한다.
  Widget body() => StatefulBuilder(
        builder: (context, setState) => SingleChildScrollView(
          child: ReorderList(
            itemCount: rows.length,
            itemKey: (i) => rows[i],
            itemLabel: (i) => rows[i],
            onReorder: (from, to) => setState(() => rows.insert(to, rows.removeAt(from))),
            itemBuilder: (context, i, handle) => GestureDetector(
              onLongPress: () => longPresses++,
              child: SizedBox(height: 60, child: Row(children: [Expanded(child: Text(rows[i])), handle])),
            ),
          ),
        ),
      );
  Widget app() => screen(body());

  setUp(() {
    rows = ['하나', '둘', '셋'];
    longPresses = 0;
  });

  Finder handle(int i) => find.byIcon(Icons.drag_handle_rounded).at(i);

  testWidgets('한 칸 아래로 끌면 자리가 바뀐다', (tester) async {
    await pumpPhone(tester, app());
    await tester.timedDrag(handle(0), const Offset(0, 60), const Duration(milliseconds: 300));
    await frames(tester, 90);
    expect(rows, ['둘', '하나', '셋']);
    expect(tester.getTopLeft(find.text('둘')).dy, lessThan(tester.getTopLeft(find.text('하나')).dy));
  });

  testWidgets('맨 아래에서 맨 위로, 목록 밖까지 끌어도 안전하다', (tester) async {
    await pumpPhone(tester, app());
    await tester.timedDrag(handle(2), const Offset(0, -400), const Duration(milliseconds: 300));
    await frames(tester, 90);
    expect(rows, ['셋', '하나', '둘']);
  });

  testWidgets('끄는 동안 이웃이 비켜서고, 되돌아와 놓으면 그대로다', (tester) async {
    await pumpPhone(tester, app());
    final before = tester.getTopLeft(find.text('둘')).dy;
    final g = await tester.startGesture(tester.getCenter(handle(0)));
    await g.moveBy(const Offset(0, 60));
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('둘')).dy, closeTo(before - 68, 1)); // 줄 60 + 간격 8
    await g.moveBy(const Offset(0, -60));
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('둘')).dy, closeTo(before, 1));
    await g.up();
    await frames(tester, 60);
    expect(rows, ['하나', '둘', '셋']);
  });

  testWidgets('손잡이를 오래 잡고 있어도 길게 누르기가 실행되지 않는다', (tester) async {
    await pumpPhone(tester, app());
    await tester.longPress(handle(1));
    await frames(tester, 60);
    expect(longPresses, 0);
    await tester.longPress(find.text('둘'));
    expect(longPresses, 1);
  });

  testWidgets('스크린리더: 손잡이에 아래로 옮기기 동작이 있다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, app());
    final node = tester.getSemantics(find.bySemanticsLabel('하나 순서 바꾸기'));
    final ids = node.getSemanticsData().customSemanticsActionIds!;
    final labels = ids.map((id) => CustomSemanticsAction.getAction(id)!.label);
    expect(labels, ['아래로 옮기기']);
    semantics.dispose();
  });

  testWidgets('애니메이션 줄이기: 놓는 즉시 순서가 바뀐다', (tester) async {
    await pumpPhone(
      tester,
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(size: Size(375, 812), disableAnimations: true),
          child: Scaffold(body: body()),
        ),
      ),
    );
    await tester.timedDrag(handle(0), const Offset(0, 60), const Duration(milliseconds: 300));
    await frames(tester, 90);
    expect(rows, ['둘', '하나', '셋']);
  });
}
