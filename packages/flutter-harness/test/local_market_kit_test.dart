import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/local_market_kit.dart';
import 'package:tactile_harness/tactile/pinch_zoom.dart';
import 'package:tactile_harness/tactile/swipe_action_row.dart';

import 'helpers.dart';

void main() {
  late List<String> bought, chats;
  late bool fail;
  setUp(() {
    bought = [];
    chats = [];
    fail = false;
  });

  Widget host() => MaterialApp(
        home: Scaffold(
          body: MarketHomeScreen(
            products: demoProducts.take(3).toList(),
            onChat: (p) => chats.add(p.id),
            onBuy: (p, option) async {
              await Future<void>.delayed(const Duration(milliseconds: 200));
              if (fail) throw Exception('결제 실패');
              bought.add('${p.id}:$option');
            },
          ),
        ),
      );

  MarketHomeScreenState home(WidgetTester t) => t.state(find.byType(MarketHomeScreen));
  ProductDetailPageState detail(WidgetTester t) => t.state(find.byType(ProductDetailPage));

  Future<void> openDetail(WidgetTester tester) async {
    await tester.tap(find.text('원목 의자 2개'));
    await frames(tester, 40);
  }

  Future<void> openSheet(WidgetTester tester) async {
    await tester.tap(find.text('옵션 선택'));
    await frames(tester, 60);
  }

  testWidgets('목록 행을 끝까지 밀면 찜, 조금 밀어 [채팅]', (tester) async {
    await pumpPhone(tester, host());
    await tester.timedDrag(find.text('원목 의자 2개'), const Offset(-300, 0), const Duration(milliseconds: 500));
    await frames(tester);
    expect(home(tester).liked, {'chair'});

    await tester.timedDrag(find.text('몬스테라 화분 (중)'), const Offset(-140, 0), const Duration(milliseconds: 400));
    await frames(tester);
    expect(tester.state<SwipeActionRowState>(find.byType(SwipeActionRow).at(1)).isOpen, isTrue);
    await tester.tap(find.descendant(of: find.byType(SwipeActionRow).at(1), matching: find.text('채팅')));
    await frames(tester, 30);
    expect(chats, ['plant']);
  });

  testWidgets('상세: 옵션 시트에서 옵션을 고르고 구매하면 시트가 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    await openDetail(tester);
    await openSheet(tester);
    expect(detail(tester).sheetOpen, isTrue);
    await tester.tap(find.text('2개 모두'));
    await frames(tester, 20);
    expect(detail(tester).option, '2개 모두');
    await tester.tap(find.text('35,000원 구매하기'));
    await tester.pump(const Duration(milliseconds: 200));
    await frames(tester, 60);
    expect(bought, ['chair:2개 모두']);
    expect(detail(tester).sheetOpen, isFalse);
    expect(find.text('원목 의자 2개 · 2개 모두 구매를 요청했어요'), findsOneWidget);
  });

  testWidgets('구매 실패: 시트는 열린 채 안내를 띄운다', (tester) async {
    fail = true;
    await pumpPhone(tester, host());
    await openDetail(tester);
    await openSheet(tester);
    await tester.tap(find.text('35,000원 구매하기'));
    await tester.pump(const Duration(milliseconds: 200));
    await frames(tester, 20);
    expect(detail(tester).sheetOpen, isTrue);
    expect(find.text('구매 요청에 실패했어요. 다시 시도해 주세요'), findsOneWidget);
  });

  testWidgets('어두운 바깥을 누르면 시트가 닫힌다', (tester) async {
    await pumpPhone(tester, host());
    await openDetail(tester);
    await openSheet(tester);
    await tester.tapAt(const Offset(187, 120));
    await frames(tester, 60);
    expect(detail(tester).sheetOpen, isFalse);
  });

  testWidgets('상세에서 찜하면 목록에도 반영, 사진은 두 번 탭해 확대', (tester) async {
    await pumpPhone(tester, host());
    await openDetail(tester);
    await tester.tap(find.byTooltip('찜하기'));
    await frames(tester, 20);
    expect(find.byTooltip('찜 해제'), findsOneWidget);

    final c = tester.getCenter(find.byType(PinchZoom));
    await tester.tapAt(c);
    await tester.pump(const Duration(milliseconds: 80));
    await tester.tapAt(c);
    await frames(tester, 60);
    expect(tester.state<PinchZoomState>(find.byType(PinchZoom)).scale, greaterThan(1.5));

    await tester.pageBack();
    await frames(tester, 40);
    expect(home(tester).liked, {'chair'});
  });
}
