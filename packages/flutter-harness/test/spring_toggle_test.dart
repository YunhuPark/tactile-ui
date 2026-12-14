import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/spring_toggle.dart';

import 'helpers.dart';

Widget _host(ValueNotifier<bool> on, {bool enabled = true}) => screen(Center(
      child: ValueListenableBuilder<bool>(
        valueListenable: on,
        builder: (_, v, _) => SpringToggle(
          value: v,
          semanticLabel: '알림',
          onChanged: enabled ? (next) => on.value = next : null,
        ),
      ),
    ));

double _knobLeft(WidgetTester tester) =>
    tester.getTopLeft(find.descendant(of: find.byType(SpringToggle), matching: find.byType(AnimatedContainer))).dx;

void main() {
  testWidgets('탭하면 켜지고, 손잡이가 오른쪽 끝으로 간다', (tester) async {
    final on = ValueNotifier(false);
    await pumpPhone(tester, _host(on));
    final start = _knobLeft(tester);

    await tester.tap(find.byType(SpringToggle));
    await frames(tester);
    expect(on.value, isTrue);
    expect(_knobLeft(tester), greaterThan(start + 15));

    await tester.tap(find.byType(SpringToggle));
    await frames(tester);
    expect(on.value, isFalse);
    expect(_knobLeft(tester), closeTo(start, 1));
  });

  testWidgets('스프링이 목표를 살짝 넘었다가 돌아온다 (overshoot)', (tester) async {
    final on = ValueNotifier(false);
    await pumpPhone(tester, _host(on));
    await tester.tap(find.byType(SpringToggle));
    await frames(tester, 90);
    final rest = _knobLeft(tester);

    on.value = false;
    await frames(tester, 90);
    on.value = true;
    var peak = 0.0;
    for (var i = 0; i < 40; i++) {
      await tester.pump(const Duration(milliseconds: 16));
      peak = peak < _knobLeft(tester) ? _knobLeft(tester) : peak;
    }
    expect(peak, greaterThan(rest + 0.5));
  });

  testWidgets('끌어서 반대쪽으로 넘기면 켜지고, 끌었다 되돌리면 그대로다', (tester) async {
    final on = ValueNotifier(false);
    await pumpPhone(tester, _host(on));
    final toggle = find.byType(SpringToggle);

    // 터치 허용 범위(약 18px)를 넘겨 드래그로 인식시킨 뒤 원래 자리로 되돌린다.
    final g = await tester.startGesture(tester.getCenter(toggle));
    for (var i = 0; i < 6; i++) {
      await g.moveBy(const Offset(6, 0));
      await tester.pump(const Duration(milliseconds: 16));
    }
    for (var i = 0; i < 12; i++) {
      await g.moveBy(const Offset(-6, 0));
      await tester.pump(const Duration(milliseconds: 50));
    }
    await g.up();
    await frames(tester);
    expect(on.value, isFalse);

    await tester.timedDrag(toggle, const Offset(40, 0), const Duration(milliseconds: 300));
    await frames(tester);
    expect(on.value, isTrue);
  });

  testWidgets('onChanged 가 null 이면 비활성: 탭해도 바뀌지 않는다', (tester) async {
    final on = ValueNotifier(false);
    await pumpPhone(tester, _host(on, enabled: false));
    await tester.tap(find.byType(SpringToggle));
    await frames(tester);
    expect(on.value, isFalse);
  });

  testWidgets('스크린리더: 토글 상태와 라벨을 알리고 탭으로 전환된다', (tester) async {
    final semantics = tester.ensureSemantics();
    final on = ValueNotifier(false);
    await pumpPhone(tester, _host(on));
    final node = find.semantics.byPredicate((n) => n.label == '알림');
    expect(tester.getSemantics(find.byType(SpringToggle)), matchesSemantics(label: '알림', hasToggledState: true, isToggled: false, hasEnabledState: true, isEnabled: true, hasTapAction: true));
    tester.semantics.tap(node);
    await frames(tester, 10);
    expect(on.value, isTrue);
    semantics.dispose();
  });
}
