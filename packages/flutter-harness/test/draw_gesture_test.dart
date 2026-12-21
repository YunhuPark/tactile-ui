import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/frame_51.dart';

import 'helpers.dart';

/// 그림·글쓰기 분야 화면의 손짓: 한 손가락 = 그리기, 두 손가락 톡 = 되돌리기, 벌리기 = 확대
void main() {
  final canvas = find.byWidgetPredicate((w) => w is CustomPaint && w.painter.runtimeType.toString() == '_FInk');

  int strokes(WidgetTester tester) {
    final dynamic painter = tester.widget<CustomPaint>(canvas).painter;
    return ((painter as dynamic).lines as List<Object?>).length;
  }

  double zoom(WidgetTester tester) {
    final dynamic painter = tester.widget<CustomPaint>(canvas).painter;
    return (painter as dynamic).scale as double;
  }

  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 5));
  }

  testWidgets('한 손가락으로 그으면 한 획이 는다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.timedDrag(canvas, const Offset(80, 60), const Duration(milliseconds: 300));
    await frames(tester, 5);
    expect(strokes(tester), 3);
    await close(tester);
  });

  testWidgets('두 손가락으로 톡 치면 마지막 획이 사라지고 점이 남지 않는다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    final c = tester.getCenter(canvas);
    final a = await tester.startGesture(c, pointer: 7);
    await tester.pump(const Duration(milliseconds: 25));
    final b = await tester.startGesture(c + const Offset(80, 0), pointer: 8);
    await tester.pump(const Duration(milliseconds: 60));
    await a.up(timeStamp: const Duration(milliseconds: 85));
    await b.up(timeStamp: const Duration(milliseconds: 95));
    await frames(tester, 10);
    expect(strokes(tester), 1);
    expect(find.text('한 획 되돌렸어요'), findsOneWidget);
    await close(tester);
  });

  testWidgets('두 손가락으로 벌리면 확대만 되고, 한 손가락을 먼저 떼도 그려지지 않는다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    final c = tester.getCenter(canvas);
    final a = await tester.startGesture(c - const Offset(40, 0), pointer: 7);
    await tester.pump(const Duration(milliseconds: 16));
    final b = await tester.startGesture(c + const Offset(40, 0), pointer: 8);
    for (var i = 0; i < 10; i++) {
      await a.moveBy(const Offset(-8, 0));
      await b.moveBy(const Offset(8, 0));
      await tester.pump(const Duration(milliseconds: 16));
    }
    await a.up();
    for (var i = 0; i < 10; i++) {
      await b.moveBy(const Offset(0, 8));
      await tester.pump(const Duration(milliseconds: 16));
    }
    await b.up();
    await frames(tester, 10);
    expect(zoom(tester), greaterThan(1.5));
    expect(strokes(tester), 2);
    await close(tester);
  });
}
