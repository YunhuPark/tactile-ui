import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/haptic_slider.dart';

import 'helpers.dart';

void main() {
  late List<double> seen;
  setUp(() => seen = []);

  Widget slider(ValueNotifier<double> v) => screen(Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: ValueListenableBuilder<double>(
            valueListenable: v,
            builder: (_, value, _) => HapticSlider(
              value: value,
              min: 0,
              max: 100,
              step: 10,
              semanticLabel: '음량',
              onChanged: (x) {
                seen.add(x);
                v.value = x;
              },
            ),
          ),
        ),
      ));

  testWidgets('끌면 눈금 단위(10)로만 값이 바뀌고 끝까지 가면 100', (tester) async {
    final v = ValueNotifier(50.0);
    await pumpPhone(tester, slider(v));
    await tester.drag(find.byType(HapticSlider), const Offset(400, 0));
    await frames(tester);
    expect(v.value, 100);
    expect(seen.every((x) => x % 10 == 0), isTrue);
    expect(seen.toSet().length, seen.length, reason: '같은 눈금을 두 번 알리지 않는다');
  });

  testWidgets('탭한 위치의 눈금으로 이동한다', (tester) async {
    final v = ValueNotifier(50.0);
    await pumpPhone(tester, slider(v));
    final r = tester.getRect(find.byType(HapticSlider));
    await tester.tapAt(Offset(r.left + 14 + (r.width - 28) * 0.2, r.center.dy));
    await frames(tester);
    expect(v.value, 20);
  });

  testWidgets('스크린리더: 증가·감소 동작으로 한 눈금씩', (tester) async {
    final semantics = tester.ensureSemantics();
    final v = ValueNotifier(50.0);
    await pumpPhone(tester, slider(v));
    final node = find.semantics.byPredicate((n) => n.label == '음량');
    tester.semantics.performAction(node, SemanticsAction.increase);
    await tester.pump();
    expect(v.value, 60);
    tester.semantics.performAction(node, SemanticsAction.decrease);
    await tester.pump();
    tester.semantics.performAction(node, SemanticsAction.decrease);
    await tester.pump();
    expect(v.value, 40);
    semantics.dispose();
  });

  testWidgets('스테퍼: 범위 안에서만 바뀌고 끝에서는 그대로', (tester) async {
    final v = ValueNotifier(1);
    await pumpPhone(
      tester,
      screen(Center(
        child: ValueListenableBuilder<int>(
          valueListenable: v,
          builder: (_, value, _) => HapticStepper(value: value, min: 1, max: 3, onChanged: (x) => v.value = x),
        ),
      )),
    );
    await tester.tap(find.byIcon(Icons.remove_rounded));
    await frames(tester, 20);
    expect(v.value, 1);
    for (var i = 0; i < 4; i++) {
      await tester.tap(find.byIcon(Icons.add_rounded));
      await frames(tester, 20);
    }
    expect(v.value, 3);
    expect(find.text('3'), findsOneWidget);
  });
}
