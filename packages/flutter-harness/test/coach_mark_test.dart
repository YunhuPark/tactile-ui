import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/coach_mark.dart';

import 'helpers.dart';

void main() {
  late ValueNotifier<bool> show;
  late int pressed;
  final top = GlobalKey();
  final bottom = GlobalKey();
  final missing = GlobalKey();

  Widget host({bool withMissing = false}) => MaterialApp(
        home: ValueListenableBuilder(
          valueListenable: show,
          builder: (_, value, _) => CoachMarkHost(
            visible: value,
            onDone: () => show.value = false,
            steps: [
              CoachStep(target: top, title: '위쪽', text: '여기서 찾아요'),
              if (withMissing) CoachStep(target: missing, title: '없는 곳', text: ''),
              CoachStep(target: bottom, title: '아래쪽', text: '여기서 적어요'),
            ],
            child: Scaffold(
              body: Column(
                children: [
                  const SizedBox(height: 80),
                  TextButton(key: top, onPressed: () => pressed++, child: const Text('찾기')),
                  const Spacer(),
                  SizedBox(key: bottom, height: 60, width: 60),
                ],
              ),
            ),
          ),
        ),
      );

  setUp(() {
    show = ValueNotifier(true);
    pressed = 0;
  });
  tearDown(() => show.dispose());

  testWidgets('한 곳씩 비추고, 말풍선은 비춘 곳 가까이에 놓인다', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('위쪽')).dy, greaterThan(tester.getBottomLeft(find.byKey(top)).dy));
    expect(find.text('1 / 2'), findsOneWidget);
    await tester.tap(find.text('다음'));
    await frames(tester, 60);
    expect(tester.getBottomLeft(find.text('알겠어요')).dy, lessThan(tester.getTopLeft(find.byKey(bottom)).dy));
    expect(find.text('건너뛰기'), findsNothing);
    await tester.tap(find.text('알겠어요'));
    await frames(tester, 30);
    expect(show.value, isFalse);
    expect(find.text('아래쪽'), findsNothing);
    await tester.tap(find.text('찾기'));
    expect(pressed, 1);
  });

  testWidgets('떠 있는 동안 뒤쪽 버튼은 눌리지 않고, 바깥을 누르면 다음으로 간다', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    await tester.tapAt(tester.getCenter(find.byKey(top)));
    await frames(tester, 60);
    expect(pressed, 0);
    expect(find.text('아래쪽'), findsOneWidget);
  });

  testWidgets('건너뛰기를 누르면 바로 끝난다', (tester) async {
    await pumpPhone(tester, host());
    await frames(tester, 60);
    await tester.tap(find.text('건너뛰기'));
    await frames(tester, 30);
    expect(show.value, isFalse);
    expect(find.text('위쪽'), findsNothing);
  });

  testWidgets('화면에 없는 곳은 건너뛴다', (tester) async {
    await pumpPhone(tester, host(withMissing: true));
    await frames(tester, 60);
    await tester.tap(find.text('다음'));
    await frames(tester, 60);
    expect(find.text('아래쪽'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
