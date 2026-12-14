import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/morphing_action_button.dart';

import 'helpers.dart';

Widget _host(FutureOr<void> Function() onPressed, {Duration? resetAfter}) => screen(Padding(
      padding: const EdgeInsets.all(20),
      child: Center(
        child: MorphingActionButton(label: '결제하기', onPressed: onPressed, resetAfter: resetAfter),
      ),
    ));

double _width(WidgetTester tester) =>
    tester.getSize(find.descendant(of: find.byType(MorphingActionButton), matching: find.byType(Container))).width;

MorphState _state(WidgetTester tester) =>
    tester.state<MorphingActionButtonState>(find.byType(MorphingActionButton)).state;

void main() {
  testWidgets('누르면 원으로 줄어들며 로딩, 끝나면 완료 체크', (tester) async {
    final work = Completer<void>();
    await pumpPhone(tester, _host(() => work.future));
    final full = _width(tester);

    await tester.tap(find.text('결제하기'));
    await frames(tester);
    expect(_state(tester), MorphState.loading);
    expect(_width(tester), lessThan(full / 2), reason: '버튼이 원 모양으로 줄어든다');

    work.complete();
    await frames(tester, 30);
    expect(_state(tester), MorphState.success);
  });

  testWidgets('로딩 중에 다시 눌러도 작업은 한 번만 실행된다', (tester) async {
    var calls = 0;
    final work = Completer<void>();
    await pumpPhone(tester, _host(() {
      calls++;
      return work.future;
    }));
    await tester.tap(find.byType(MorphingActionButton));
    await frames(tester, 5);
    await tester.tap(find.byType(MorphingActionButton));
    await frames(tester, 5);
    expect(calls, 1);
    work.complete();
    await frames(tester, 30);
  });

  testWidgets('실패하면 원래 너비로 돌아오고 안내 후 다시 누를 수 있다', (tester) async {
    await pumpPhone(tester, _host(() async => throw Exception('네트워크')));
    final full = _width(tester);

    await tester.tap(find.text('결제하기'));
    await frames(tester, 40);
    expect(_state(tester), MorphState.failure);
    expect(find.text('다시 시도해 주세요'), findsOneWidget);
    expect(_width(tester), closeTo(full, 1));

    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 5);
    expect(_state(tester), MorphState.idle);
    expect(find.text('결제하기'), findsOneWidget);
  });

  testWidgets('resetAfter 가 있으면 완료 뒤 처음 버튼으로 돌아온다', (tester) async {
    await pumpPhone(tester, _host(() async {}, resetAfter: const Duration(seconds: 1)));
    await tester.tap(find.text('결제하기'));
    await frames(tester, 30);
    expect(_state(tester), MorphState.success);
    await tester.pump(const Duration(seconds: 1));
    await frames(tester);
    expect(_state(tester), MorphState.idle);
  });

  testWidgets('스크린리더: 상태 변화를 라벨로 알린다', (tester) async {
    final semantics = tester.ensureSemantics();
    final work = Completer<void>();
    await pumpPhone(tester, _host(() => work.future));
    tester.semantics.tap(find.semantics.byPredicate((n) => n.label == '결제하기'));
    await frames(tester, 10);
    expect(find.semantics.byPredicate((n) => n.label == '결제하기 진행 중'), findsOne);
    work.complete();
    await frames(tester, 30);
    expect(find.semantics.byPredicate((n) => n.label == '완료'), findsOne);
    semantics.dispose();
  });
}
