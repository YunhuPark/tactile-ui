import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/collapsing_sliver_header.dart';

import 'helpers.dart';

void main() {
  testWidgets('스크롤하면 헤더가 접혀 큰 제목이 작아진다', (tester) async {
    await pumpPhone(
      tester,
      screen(CustomScrollView(
        slivers: [
          const CollapsingSliverHeader(title: '내 자산', subtitle: 'Tactile 뱅크'),
          SliverList.builder(itemCount: 40, itemBuilder: (_, i) => SizedBox(height: 60, child: Text('항목 $i'))),
        ],
      )),
    );
    double extent() => tester.renderObject<RenderSliver>(find.byType(SliverPersistentHeader)).geometry!.paintExtent;
    final before = extent();

    await tester.drag(find.byType(CustomScrollView), const Offset(0, -300));
    await frames(tester, 20);

    expect(extent(), lessThan(before), reason: '헤더 높이가 줄어야 함');
    expect(find.text('내 자산'), findsWidgets, reason: '접힌 뒤에도 제목은 남아 있음');
  });

  testWidgets('Skeleton 은 로딩 자리만 차지하고 오류 없이 그려진다', (tester) async {
    await pumpPhone(tester, screen(const Center(child: Skeleton(width: 120, height: 14))));
    await frames(tester, 10);
    expect(tester.getSize(find.byType(Skeleton)), const Size(120, 14));
  });
}
