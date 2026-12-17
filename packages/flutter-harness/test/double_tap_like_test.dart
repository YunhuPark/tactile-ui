import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/double_tap_like.dart';

import 'helpers.dart';

void main() {
  late ValueNotifier<bool> liked;

  Widget host() => screen(Align(
        alignment: Alignment.topCenter,
        child: SizedBox(
          height: 300,
          width: 375,
          child: ValueListenableBuilder(
            valueListenable: liked,
            builder: (_, value, _) => DoubleTapLike(
              liked: value,
              onChanged: (v) => liked.value = v,
              child: const ColoredBox(color: Colors.orange),
            ),
          ),
        ),
      ));

  Future<void> doubleTap(WidgetTester tester, Offset at) async {
    await tester.tapAt(at);
    await tester.pump(const Duration(milliseconds: 80));
    await tester.tapAt(at);
    await frames(tester, 20);
  }

  final big = find.byWidgetPredicate((w) => w is Icon && w.size == 104);

  setUp(() => liked = ValueNotifier(false));
  tearDown(() => liked.dispose());

  testWidgets('두 번 누른 자리에서 하트가 튀었다가 사라지고 좋아요가 켜진다', (tester) async {
    await pumpPhone(tester, host());
    await doubleTap(tester, const Offset(120, 140));
    expect(liked.value, isTrue);
    expect(tester.getCenter(big), within(distance: 2, from: const Offset(120, 140)));
    await frames(tester, 80);
    expect(big, findsNothing);
  });

  testWidgets('이미 켜져 있을 때 두 번 눌러도 꺼지지 않는다', (tester) async {
    liked.value = true;
    await pumpPhone(tester, host());
    await doubleTap(tester, const Offset(120, 140));
    expect(liked.value, isTrue);
    await frames(tester, 80);
  });

  testWidgets('한 번만 누르면 아무 일도 없다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tapAt(const Offset(120, 140));
    await frames(tester, 40);
    expect(liked.value, isFalse);
    expect(big, findsNothing);
  });

  testWidgets('하트 버튼으로 켜고 끈다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await tester.tap(find.byIcon(Icons.favorite_border_rounded));
    await frames(tester, 40);
    expect(liked.value, isTrue);
    expect(
      tester.getSemantics(find.bySemanticsLabel('좋아요')),
      matchesSemantics(label: '좋아요', isButton: true, hasToggledState: true, isToggled: true, hasTapAction: true),
    );
    await tester.tap(find.byIcon(Icons.favorite_rounded));
    await frames(tester, 40);
    expect(liked.value, isFalse);
    semantics.dispose();
  });
}
