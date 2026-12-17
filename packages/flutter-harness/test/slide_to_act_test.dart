import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/slide_to_act.dart';

import 'helpers.dart';

Future<void> _drag(WidgetTester tester, double fraction) async {
  final slider = find.byType(SlideToAct);
  final thumb = find.descendant(of: slider, matching: find.byType(GestureDetector)).first;
  await tester.timedDrag(thumb, Offset(tester.getSize(slider).width * fraction, 0), const Duration(milliseconds: 400));
}

void main() {
  late int calls;
  Widget app() => screen(Padding(
        padding: const EdgeInsets.all(20),
        child: Center(
          child: SlideToAct(label: '밀어서 결제', completedLabel: '완료', onCompleted: () => calls++),
        ),
      ));

  setUp(() => calls = 0);

  testWidgets('끝까지 밀면 한 번만 완료된다', (tester) async {
    await pumpPhone(tester, app());
    await _drag(tester, 1);
    await frames(tester, 30);
    expect(calls, 1);
    expect(find.text('완료'), findsOneWidget);

    await _drag(tester, 1); // 완료 뒤 다시 밀어도 중복 실행되지 않는다
    await frames(tester, 30);
    expect(calls, 1);
  });

  testWidgets('임계값(90%) 전에 놓으면 제자리로 돌아가고 실행되지 않는다', (tester) async {
    await pumpPhone(tester, app());
    await _drag(tester, 0.5);
    await frames(tester, 60);
    expect(calls, 0);
    expect(find.text('완료'), findsNothing);
  });

  testWidgets('처리하다 실패하면 손잡이가 돌아와 다시 밀 수 있다', (tester) async {
    await pumpPhone(
      tester,
      screen(Center(
        child: SlideToAct(
          label: '밀어서 결제',
          completedLabel: '완료',
          onCompleted: () {
            calls++;
            if (calls == 1) throw const FormatException('빈칸');
          },
        ),
      )),
    );
    await _drag(tester, 1);
    await frames(tester, 60);
    expect(find.text('완료'), findsNothing);
    await _drag(tester, 1);
    await frames(tester, 30);
    expect(calls, 2);
    expect(find.text('완료'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('스크린리더 사용자는 탭으로 실행할 수 있다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, app());
    // 슬라이더 컨테이너(버튼 역할) 노드에 탭 액션이 있다.
    final node = find.semantics.byPredicate((n) => n.label == "밀어서 결제");
    tester.semantics.tap(node);
    await frames(tester, 30);
    expect(calls, 1);
    semantics.dispose();
  });
}
