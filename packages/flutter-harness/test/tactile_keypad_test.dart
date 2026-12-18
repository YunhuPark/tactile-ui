import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/tactile_keypad.dart';

import 'helpers.dart';

void main() {
  late List<String> done;
  final pin = GlobalKey<PinInputState>();
  setUp(() => done = []);

  Widget host({bool shuffle = false}) =>
      screen(Center(child: PinInput(key: pin, length: 4, shuffle: shuffle, onCompleted: done.add)));

  Future<void> type(WidgetTester tester, String digits) async {
    for (final d in digits.split('')) {
      await tester.tap(find.text(d));
      await tester.pump(const Duration(milliseconds: 50));
    }
  }

  testWidgets('4자리를 누르면 onCompleted 가 한 번, 코드와 함께 불린다', (tester) async {
    await pumpPhone(tester, host());
    await type(tester, '1234');
    await frames(tester, 20);
    expect(done, ['1234']);
    // 다 찬 뒤 더 눌러도 무시
    await type(tester, '5');
    expect(pin.currentState!.code, '1234');
  });

  testWidgets('지우기는 한 자리씩 지운다', (tester) async {
    await pumpPhone(tester, host());
    await type(tester, '98');
    await tester.tap(find.byIcon(Icons.backspace_outlined));
    await tester.pump();
    expect(pin.currentState!.code, '9');
    expect(done, isEmpty);
  });

  testWidgets('틀렸을 때 shake() 는 흔든 뒤 입력을 비운다', (tester) async {
    await pumpPhone(tester, host());
    await type(tester, '0000');
    pin.currentState!.shake();
    await frames(tester, 40);
    expect(pin.currentState!.code, isEmpty);
  });

  testWidgets('보안 키패드: 섞여도 0 은 맨 아래 가운데, 숫자 10개가 모두 있다', (tester) async {
    await pumpPhone(tester, host(shuffle: true));
    for (var d = 0; d <= 9; d++) {
      expect(find.text('$d'), findsOneWidget);
    }
    final zero = tester.getCenter(find.text('0'));
    expect(zero.dy, greaterThan(tester.getCenter(find.text('5')).dy));
  });

  testWidgets('스크린리더: 진행 상황을 알리고 키는 버튼으로 탭된다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    tester.semantics.tap(find.semantics.byPredicate((n) => n.label == '7'));
    await tester.pump();
    expect(find.semantics.byPredicate((n) => n.label == '4자리 중 1자리 입력됨'), findsOne);
    tester.semantics.tap(find.semantics.byPredicate((n) => n.label == '지우기'));
    await tester.pump();
    expect(find.semantics.byPredicate((n) => n.label == '4자리 중 0자리 입력됨'), findsOne);
    semantics.dispose();
  });

  testWidgets('squash 는 키가 세로로 눌린 만큼 가로로 퍼진다 (부피 보존)', (tester) async {
    await pumpPhone(
      tester,
      screen(Center(child: TactileKeypad(onDigit: (_) {}, onDelete: () {}, squash: true))),
    );
    final gesture = await tester.startGesture(tester.getCenter(find.text('5')));
    await frames(tester, 20);
    final matrices = tester
        .widgetList<AnimatedContainer>(
            find.descendant(of: find.byType(TactileKeypad), matching: find.byType(AnimatedContainer)))
        .map((w) => w.transform!.storage);
    expect(matrices.any((m) => (m[5] - 0.9).abs() < 0.001 && (m[0] * m[5] - 1).abs() < 0.001), isTrue);
    await gesture.up();
  });
}
