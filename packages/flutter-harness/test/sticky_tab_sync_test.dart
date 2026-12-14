import 'dart:ui' show Tristate;

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/sticky_tab_sync.dart';

import 'helpers.dart';

void main() {
  final key = GlobalKey<StickyTabSyncState>();
  const labels = ['추천', '면류', '밥류', '음료'];

  Widget section(String l) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('$l 섹션', style: const TextStyle(fontSize: 20)),
          for (var i = 0; i < 5; i++) SizedBox(height: 80, child: Text('$l 메뉴 $i')),
        ],
      );

  Widget host() => screen(StickyTabSync(
        key: key,
        header: const SliverToBoxAdapter(child: SizedBox(height: 200, child: Text('가게 정보'))),
        sections: [for (final l in labels) TabSection(label: l, child: section(l))],
      ));

  testWidgets('스크롤하면 탭 바는 위에 붙고, 보이는 섹션 탭이 선택된다', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    expect(key.currentState!.active, 0);
    await tester.drag(find.byType(CustomScrollView), const Offset(0, -800));
    await frames(tester, 30);
    expect(key.currentState!.active, 1);
    // 탭 바는 화면 맨 위에 고정
    expect(tester.getTopLeft(find.text('추천')).dy, lessThan(48));
  });

  testWidgets('탭을 누르면 그 섹션 머리가 탭 바 바로 아래로 온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    await tester.tap(find.text('밥류'));
    await frames(tester, 40);
    expect(key.currentState!.active, 2);
    expect(tester.getTopLeft(find.text('밥류 섹션')).dy, closeTo(48, 1));
  });

  testWidgets('밑줄이 선택된 탭 아래로 미끄러진다', (tester) async {
    await pumpPhone(tester, host());
    await tester.pump();
    double underlineX() => tester.getTopLeft(find.byWidgetPredicate((w) => w is Container && w.constraints?.maxHeight == 3)).dx;
    final before = underlineX();
    await tester.tap(find.text('음료'));
    await frames(tester, 60);
    final after = underlineX();
    expect(after, greaterThan(before));
    expect(after, closeTo(tester.getTopLeft(find.text('음료')).dx - 4, 6));
  });

  testWidgets('스크린리더: 선택된 탭이 selected', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    await tester.pump();
    expect(find.semantics.byPredicate((n) => n.label == '추천' && n.getSemanticsData().flagsCollection.isSelected == Tristate.isTrue), findsOne);
    expect(find.semantics.byPredicate((n) => n.label == '면류' && n.getSemanticsData().flagsCollection.isSelected == Tristate.isTrue), findsNothing);
    semantics.dispose();
  });
}
