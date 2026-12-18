import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/app_shell_every.dart' as every;
import 'package:tactile_harness/tactile/app_shell_more.dart';
import 'package:tactile_harness/tactile/gooey_segmented.dart';
import 'package:tactile_harness/tactile/pinch_zoom.dart';
import 'package:tactile_harness/tactile/scrollytelling_bento.dart';
import 'package:tactile_harness/tactile/skeleton_shimmer.dart';
import 'package:tactile_harness/tactile/sticky_tab_sync.dart';
import 'package:tactile_harness/tactile/tactile_keypad.dart';

import 'helpers.dart';

/// 나머지 기법 9개를 켠 앱 뼈대(test/specs/more_motions.json)와 31개를 모두 켠 앱 뼈대 검사.
void main() {
  Future<void> typePin(WidgetTester tester, String pin) async {
    for (final d in pin.split('')) {
      await tester.tap(find.descendant(of: find.byType(TactileKeypad), matching: find.text(d)));
      await frames(tester, 12);
    }
    await frames(tester, 50);
  }

  Future<void> open(WidgetTester tester, [String? tab]) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 20);
    await typePin(tester, '1234');
    expect(find.byType(PinInput), findsNothing);
    if (tab == null) return;
    await tester.tap(find.descendant(of: find.byType(NavigationBar), matching: find.text(tab)));
    await frames(tester, 40);
  }

  testWidgets('비밀번호가 틀리면 그대로 잠겨 있고, 맞으면 열린다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 1));
    await typePin(tester, '0000');
    expect(find.byType(PinInput), findsOneWidget);
    await typePin(tester, '1234');
    expect(find.byType(PinInput), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('불러오는 동안 빛이 흐르는 자리가 보였다가 사라진다', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.byType(Shimmer), findsWidgets);
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 5);
    expect(find.byType(Shimmer), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('검색창이 화면으로 커지고, 적은 대로 걸러진다', (tester) async {
    await open(tester, '피드');
    await tester.tap(find.text('찾고 싶은 것을 적어 보세요'));
    await frames(tester, 60);
    final field = find.byType(TextField).hitTestable();
    await tester.enterText(field, '둘');
    await frames(tester, 10);
    expect(find.text('글 둘').hitTestable(), findsOneWidget);
    expect(find.text('글 하나').hitTestable(), findsNothing);
    await tester.enterText(field, '없는 말');
    await frames(tester, 10);
    expect(find.text('찾는 것이 없어요'), findsOneWidget);
    await tester.tap(find.byType(BackButton).hitTestable());
    await frames(tester, 60);
    expect(find.byType(TextField).hitTestable(), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('카드를 밀거나 버튼을 눌러 넘기고, 다 보면 처음부터 다시', (tester) async {
    await open(tester, '피드');
    await tester.timedDrag(find.text('추천 · 글 하나').hitTestable(), const Offset(260, 0), const Duration(milliseconds: 300));
    await frames(tester, 60);
    expect(find.text('추천 · 글 하나').hitTestable(), findsNothing);
    await tester.ensureVisible(find.byIcon(Icons.close_rounded));
    await frames(tester, 10);
    await tester.tap(find.byIcon(Icons.close_rounded));
    await frames(tester, 60);
    expect(find.text('모두 봤어요'), findsOneWidget);
    await tester.ensureVisible(find.text('처음부터 다시'));
    await frames(tester, 10);
    await tester.tap(find.text('처음부터 다시'));
    await frames(tester, 10);
    expect(find.text('추천 · 글 하나'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('카드 위에서 위아래로 밀면 화면이 스크롤된다', (tester) async {
    await open(tester, '피드');
    final before = tester.getTopLeft(find.text('추천 · 글 하나').hitTestable()).dy;
    await tester.timedDrag(find.text('추천 · 글 하나').hitTestable(), const Offset(0, -200), const Duration(milliseconds: 300));
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('추천 · 글 하나')).dy, lessThan(before - 100));
    expect(tester.takeException(), isNull);
  });

  testWidgets('줄을 누르면 탭이 있는 상세가 열리고, 탭을 누르면 그 자리로 간다', (tester) async {
    await open(tester);
    await tester.scrollUntilVisible(find.text('첫 번째 항목').hitTestable(), 120, scrollable: find.byType(Scrollable).hitTestable().first);
    await tester.tap(find.text('첫 번째 항목').hitTestable());
    await frames(tester, 60);
    expect(find.byType(StickyTabSync), findsOneWidget);
    expect(find.byType(PinchZoom), findsOneWidget);
    await tester.tap(find.text('문의').hitTestable().first);
    await frames(tester, 60);
    expect(find.text('자주 묻는 질문').hitTestable(), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('상세 사진을 두 번 누르면 커진다', (tester) async {
    await open(tester);
    await tester.scrollUntilVisible(find.text('첫 번째 항목').hitTestable(), 120, scrollable: find.byType(Scrollable).hitTestable().first);
    await tester.tap(find.text('첫 번째 항목').hitTestable());
    await frames(tester, 60);
    final at = tester.getCenter(find.byType(PinchZoom));
    await tester.tapAt(at);
    await tester.pump(const Duration(milliseconds: 100));
    await tester.tapAt(at);
    await frames(tester, 90);
    expect(tester.state<PinchZoomState>(find.byType(PinchZoom)).scale, greaterThan(2));
    expect(tester.takeException(), isNull);
  });

  testWidgets('앱 둘러보기: 스크롤하면 단계가 넘어가고, 시작하기로 돌아온다', (tester) async {
    await open(tester);
    await tester.ensureVisible(find.text('앱 둘러보기'));
    await frames(tester, 10);
    await tester.tap(find.text('앱 둘러보기'));
    await frames(tester, 60);
    expect(find.byType(ScrollytellingBento), findsOneWidget);
    expect(find.textContaining('중요한 숫자'), findsOneWidget);
    await tester.drag(find.byType(ScrollytellingBento), const Offset(0, -420));
    await frames(tester, 60);
    expect(find.textContaining('목록을 둘러보고'), findsOneWidget);
    for (var i = 0; i < 6; i++) {
      await tester.drag(find.byType(ScrollytellingBento), const Offset(0, -500));
      await frames(tester, 20);
    }
    await tester.tap(find.text('시작하기').hitTestable());
    await frames(tester, 60);
    expect(find.byType(ScrollytellingBento), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('내 정보 수정: 카드형 창에서 이름을 바꾼다', (tester) async {
    await open(tester, '나');
    await tester.tap(find.text('수정'));
    await frames(tester, 60);
    expect(find.text('내 정보 수정'), findsOneWidget);
    await tester.enterText(find.byType(TextField).hitTestable(), '바다');
    await tester.tap(find.text('저장'));
    await frames(tester, 90);
    expect(find.text('내 정보 수정'), findsNothing);
    expect(find.text('바다'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('31개를 모두 켜도 모든 탭이 넘침 없이 그려진다', (tester) async {
    await pumpPhone(tester, const every.TactileAppShell());
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 60);
    await tester.tap(find.text('건너뛰기').hitTestable()); // 소개 → 잠금 → 안내 차례
    await frames(tester, 90);
    await typePin(tester, '1234');
    await tester.tap(find.text('건너뛰기').hitTestable());
    await frames(tester, 90);
    for (final tab in ['피드', '실행', '나', '홈']) {
      // 모두 켜면 탭바가 끈적한 선택 탭이다.
      await tester.tap(find.descendant(of: find.byType(GooeySegmentedControl), matching: find.text(tab)));
      await frames(tester, 40);
      await tester.drag(find.byType(CustomScrollView).hitTestable().first, const Offset(0, -500));
      await frames(tester, 60);
      expect(tester.takeException(), isNull, reason: tab);
    }
  });
}
