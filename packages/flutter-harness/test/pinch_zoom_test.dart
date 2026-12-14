import 'package:flutter/semantics.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/pinch_zoom.dart';

import 'helpers.dart';

void main() {
  final key = GlobalKey<PinchZoomState>();

  Widget host() => screen(Center(
        child: SizedBox(
          width: 300,
          height: 300,
          child: PinchZoom(key: key, semanticLabel: '상품 사진', child: const ColoredBox(color: Colors.orange)),
        ),
      ));

  Future<void> pinch(WidgetTester tester, double from, double to) async {
    final c = tester.getCenter(find.byType(PinchZoom));
    final a = await tester.startGesture(c - Offset(from, 0));
    final b = await tester.startGesture(c + Offset(from, 0));
    await tester.pump();
    for (var i = 1; i <= 10; i++) {
      final d = from + (to - from) * i / 10;
      await a.moveTo(c - Offset(d, 0));
      await b.moveTo(c + Offset(d, 0));
      await tester.pump(const Duration(milliseconds: 16));
    }
    await a.up();
    await b.up();
  }

  testWidgets('두 손가락으로 벌리면 확대된다', (tester) async {
    await pumpPhone(tester, host());
    await pinch(tester, 40, 100);
    await frames(tester, 60);
    // 제스처 인식(터치 슬롭) 이후의 손가락 간격 비율만큼 확대된다.
    expect(key.currentState!.scale, greaterThan(1.4));
    expect(key.currentState!.scale, lessThan(4));
  });

  testWidgets('최대 배율을 넘기면 저항하다 놓으면 최대 배율로 돌아온다', (tester) async {
    await pumpPhone(tester, host());
    await pinch(tester, 20, 220); // 한계를 한참 넘는 요청
    final released = key.currentState!.scale;
    expect(released, lessThan(7));
    expect(released, greaterThan(4));
    await frames(tester, 90);
    expect(key.currentState!.scale, closeTo(4, 0.01));
  });

  testWidgets('1배 아래로 오므리면 1배로, 가장자리도 다시 맞춘다', (tester) async {
    await pumpPhone(tester, host());
    await pinch(tester, 100, 40);
    await frames(tester, 90);
    expect(key.currentState!.scale, closeTo(1, 0.01));
    expect(key.currentState!.offset.distance, lessThan(0.5));
  });

  testWidgets('두 번 탭: 확대 ↔ 원래대로', (tester) async {
    await pumpPhone(tester, host());
    final c = tester.getCenter(find.byType(PinchZoom));
    await tester.tapAt(c);
    await tester.pump(const Duration(milliseconds: 60));
    await tester.tapAt(c);
    await frames(tester, 90);
    expect(key.currentState!.scale, closeTo(2.5, 0.01));
    await tester.tapAt(c);
    await tester.pump(const Duration(milliseconds: 60));
    await tester.tapAt(c);
    await frames(tester, 90);
    expect(key.currentState!.scale, closeTo(1, 0.01));
  });

  testWidgets('확대 상태에서 가장자리 밖으로 끌면 탄성 복귀', (tester) async {
    await pumpPhone(tester, host());
    key.currentState!.zoomTo(2);
    await frames(tester, 90);
    await tester.drag(find.byType(PinchZoom), const Offset(400, 0));
    await frames(tester, 90);
    expect(key.currentState!.offset.dx, closeTo(0, 0.5), reason: '왼쪽 가장자리가 화면 안으로 들어오면 안 된다');
  });

  testWidgets('스크린리더: 증가 동작으로 확대', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    final node = find.semantics.byPredicate((n) => n.label == '상품 사진');
    expect(node, findsOne);
    tester.semantics.performAction(node, SemanticsAction.increase);
    await frames(tester, 90);
    expect(key.currentState!.scale, closeTo(1.5, 0.01));
    semantics.dispose();
  });
}
