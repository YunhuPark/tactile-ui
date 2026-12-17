import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/undo_snackbar.dart';

import 'helpers.dart';

void main() {
  late UndoSnackbarController controller;
  late int undone;

  Widget host({bool reader = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), accessibleNavigation: reader),
          child: Scaffold(body: UndoSnackbarHost(controller: controller, child: const Center(child: Text('목록')))),
        ),
      );
  void show() => controller.show('한 줄을 지웠어요', onUndo: () => undone++);

  setUp(() {
    controller = UndoSnackbarController();
    undone = 0;
  });
  tearDown(() => controller.dispose());

  testWidgets('되돌리기를 누르면 한 번 실행되고 사라진다', (tester) async {
    await pumpPhone(tester, host());
    show();
    await frames(tester, 40);
    await tester.tap(find.text('되돌리기'));
    await frames(tester, 60);
    expect(undone, 1);
    expect(find.text('한 줄을 지웠어요'), findsNothing);
  });

  testWidgets('4초 뒤 저절로 사라지고, 새로 띄우면 시간을 다시 잰다', (tester) async {
    await pumpPhone(tester, host());
    show();
    await tester.pump(const Duration(seconds: 3));
    show();
    await tester.pump(const Duration(seconds: 3));
    await frames(tester, 5);
    expect(find.text('한 줄을 지웠어요'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 60);
    expect(find.text('한 줄을 지웠어요'), findsNothing);
    expect(undone, 0);
  });

  testWidgets('아래로 쓸어내리면 바로 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    show();
    await frames(tester, 40);
    await tester.fling(find.text('한 줄을 지웠어요'), const Offset(0, 60), 800);
    await frames(tester, 60);
    expect(find.text('한 줄을 지웠어요'), findsNothing);
    expect(undone, 0);
  });

  testWidgets('스크린리더를 쓰는 동안에는 세 배 오래 떠 있다', (tester) async {
    await pumpPhone(tester, host(reader: true));
    show();
    await frames(tester, 5);
    await tester.pump(const Duration(seconds: 10));
    await frames(tester, 5);
    expect(find.text('한 줄을 지웠어요'), findsOneWidget);
    await tester.pump(const Duration(seconds: 2));
    await frames(tester, 60);
    expect(find.text('한 줄을 지웠어요'), findsNothing);
  });
}
