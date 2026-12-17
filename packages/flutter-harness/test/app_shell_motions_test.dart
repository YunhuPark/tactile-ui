import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/app_shell_motions.dart';
import 'package:tactile_harness/tactile/double_tap_like.dart';
import 'package:tactile_harness/tactile/expandable_tile.dart';
import 'package:tactile_harness/tactile/fan_card_stack.dart';
import 'package:tactile_harness/tactile/gooey_segmented.dart';
import 'package:tactile_harness/tactile/morphing_action_button.dart';
import 'package:tactile_harness/tactile/onboarding_intro.dart';
import 'package:tactile_harness/tactile/spring_toggle.dart';
import 'package:tactile_harness/tactile/wheel_picker.dart';

import 'helpers.dart';

/// 골라 넣는 기법 22개를 모두 켠 앱 뼈대(test/specs/all_motions.json) 검사.
void main() {
  Future<void> open(WidgetTester tester, [String? tab]) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 60);
    // 첫 소개 화면과 안내 말풍선을 차례로 건너뛴다.
    for (var i = 0; i < 2; i++) {
      await tester.tap(find.text('건너뛰기').hitTestable());
      await frames(tester, 90);
    }
    expect(find.byType(OnboardingIntro), findsNothing);
    if (tab == null) return;
    await tester.tap(find.descendant(of: find.byType(GooeySegmentedControl), matching: find.text(tab)));
    await frames(tester, 40);
  }

  testWidgets('탭바가 끈적한 선택 탭이고, 눌러서 탭이 바뀐다', (tester) async {
    await open(tester, '피드');
    expect(find.byType(GooeySegmentedControl), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    expect(tester.widget<GooeySegmentedControl>(find.byType(GooeySegmentedControl)).selected, 1);
    expect(find.text('글 하나'), findsOneWidget);
  });

  testWidgets('끝까지 밀면 지워지고, 당겨서 새로고침하면 돌아온다', (tester) async {
    await open(tester, '피드');
    await tester.timedDrag(find.text('글 하나'), const Offset(-330, 0), const Duration(milliseconds: 300));
    await frames(tester, 40);
    expect(find.text('글 하나'), findsNothing);

    await tester.timedDragFrom(const Offset(187, 400), const Offset(0, 320), const Duration(milliseconds: 500));
    await frames(tester, 120);
    expect(find.text('글 하나'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('길게 누르면 메뉴, 맨 위로 옮기기', (tester) async {
    await open(tester, '피드');
    await tester.longPress(find.text('글 둘'));
    await frames(tester, 40);
    expect(find.text('상세 정보'), findsNothing);
    await tester.tap(find.text('맨 위로'));
    await frames(tester, 40);
    expect(tester.getTopLeft(find.text('글 둘')).dy, lessThan(tester.getTopLeft(find.text('글 하나')).dy));
    expect(tester.takeException(), isNull);
  });

  testWidgets('카드를 누르면 여전히 상세가 열린다', (tester) async {
    await open(tester, '피드');
    await tester.tap(find.text('글 하나'));
    await frames(tester, 60);
    expect(find.text('상세 정보'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('떠 있는 버튼을 누르면 새 줄이 생긴다', (tester) async {
    await open(tester, '피드');
    await tester.tap(find.byIcon(Icons.add_rounded));
    await frames(tester, 10);
    expect(find.text('새 항목 1'), findsOneWidget);
  });

  testWidgets('홈: 버튼 → 시트가 닫히고 완료 알약', (tester) async {
    await open(tester);
    await tester.ensureVisible(find.text('적립'));
    await tester.tap(find.text('적립'));
    await frames(tester, 60);
    expect(find.text('수량 3개'), findsOneWidget);
    await tester.tap(find.byType(MorphingActionButton).hitTestable()); // 이름을 비운 채로는 넘어가지 않는다
    await frames(tester, 200);
    expect(find.text('이름을 적어 주세요'), findsOneWidget);
    expect(find.text('포인트에 반영됩니다'), findsOneWidget);
    await tester.enterText(find.byType(TextField).hitTestable(), '바다');
    await frames(tester, 20);
    await tester.tap(find.byType(MorphingActionButton).hitTestable());
    await frames(tester, 180);
    expect(find.text('포인트에 반영됩니다'), findsNothing);
    expect(find.text('포인트에 반영됐어요'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pump(const Duration(seconds: 4)); // 알약 자동 숨김 타이머
    await frames(tester, 60);
  });

  testWidgets('실행: 모양이 바뀌는 버튼 → 완료 알약', (tester) async {
    await open(tester, '실행');
    await tester.enterText(find.byType(TextField).hitTestable(), '바다');
    await frames(tester, 20);
    // 부채꼴 카드가 길어져 버튼이 화면 아래로 밀리므로 스크롤해서 찾는다.
    await tester.scrollUntilVisible(find.text('시작'), 200,
        scrollable: find.byType(Scrollable).hitTestable().first);
    await frames(tester, 30);
    await tester.tap(find.text('시작').hitTestable());
    await frames(tester, 100);
    expect(find.text('잘 처리됐어요'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.pump(const Duration(seconds: 4));
    await frames(tester, 60);
  });

  testWidgets('내 정보: 알림·자동 항목만 스위치가 된다', (tester) async {
    await open(tester, '나');
    expect(find.byType(SpringToggle), findsNWidgets(2));
    expect(tester.widgetList<SpringToggle>(find.byType(SpringToggle)).map((t) => t.value), [true, false]);
    await tester.tap(find.byType(SpringToggle).last);
    await frames(tester, 40);
    expect(tester.widgetList<SpringToggle>(find.byType(SpringToggle)).map((t) => t.value), [true, true]);
    expect(find.byType(ExpandableTile), findsOneWidget);
    await tester.tap(find.text('계정')); // 스위치가 아닌 줄은 펼쳐진다
    await frames(tester, 40);
    expect(find.textContaining('에 대한 설명'), findsOneWidget);
  });

  testWidgets('지운 줄은 되돌리기로 제자리에 돌아온다', (tester) async {
    await open(tester, '피드');
    await tester.timedDrag(find.text('글 하나'), const Offset(-330, 0), const Duration(milliseconds: 300));
    await frames(tester, 40);
    expect(find.text('글 하나'), findsNothing);
    await tester.tap(find.text('되돌리기'));
    await frames(tester, 60);
    expect(tester.getTopLeft(find.text('글 하나')).dy, lessThan(tester.getTopLeft(find.text('글 둘')).dy));
    expect(find.text('되돌리기'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('손잡이를 끌어 순서를 바꾼다', (tester) async {
    await open(tester, '피드');
    await tester.timedDrag(find.byIcon(Icons.drag_handle_rounded).first, const Offset(0, 100), const Duration(milliseconds: 400));
    await frames(tester, 90);
    expect(tester.getTopLeft(find.text('글 둘')).dy, lessThan(tester.getTopLeft(find.text('글 하나')).dy));
    expect(tester.takeException(), isNull);
  });

  testWidgets('피드 맨 위 사진을 옆으로 넘긴다', (tester) async {
    await open(tester, '피드');
    final first = tester.getTopLeft(find.text('추천 · 글 하나')).dx;
    await tester.fling(find.text('추천 · 글 하나'), const Offset(-200, 0), 800);
    await frames(tester, 90);
    expect(tester.getTopLeft(find.text('추천 · 글 둘')).dx, closeTo(first, 4));
    expect(tester.takeException(), isNull);
  });

  testWidgets('필터를 켜면 목록이 줄고, 새 줄을 더하면 필터가 풀린다', (tester) async {
    await open(tester, '피드');
    await tester.tap(find.text('자주 찾는').hitTestable());
    await frames(tester, 60);
    expect(find.text('글 하나'), findsNothing);
    expect(find.text('글 둘'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.add_rounded));
    await frames(tester, 60);
    expect(find.text('새 항목 1'), findsOneWidget);
    expect(find.text('글 하나'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('피드 사진을 두 번 누르면 좋아요가 켜진다', (tester) async {
    await open(tester, '피드');
    await tester.tap(find.text('추천 · 글 하나'));
    await tester.pump(const Duration(milliseconds: 100));
    await tester.tap(find.text('추천 · 글 하나'));
    await frames(tester, 120);
    expect(tester.widgetList<DoubleTapLike>(find.byType(DoubleTapLike)).first.liked, isTrue);
    expect(tester.takeException(), isNull);
  });

  testWidgets('실행: 돌려서 고른 날짜가 글로 보인다', (tester) async {
    await open(tester, '실행');
    expect(find.text('오늘 오전 9시'), findsOneWidget);
    await tester.ensureVisible(find.byType(WheelPicker).hitTestable());
    await tester.tap(find.text('내일').hitTestable());
    await frames(tester, 90);
    expect(find.text('내일 오전 9시'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('실행: 부채꼴 카드를 펼쳐 다른 항목을 고른다', (tester) async {
    await open(tester, '실행');
    // 카드가 화면 아래쪽이라 스크롤해야 만들어진다.
    for (var i = 0; i < 5 && find.byWidgetPredicate((w) => w is FanCardStack).evaluate().isEmpty; i++) {
      await tester.drag(find.byType(CustomScrollView).hitTestable(), const Offset(0, -400));
      await frames(tester, 30);
    }
    expect(find.byWidgetPredicate((w) => w is FanCardStack), findsOneWidget);
    expect(find.byType(ChoiceChip), findsNothing);
    await tester.ensureVisible(find.byWidgetPredicate((w) => w is FanCardStack).hitTestable());
    await frames(tester, 30);
    await tester.tap(find.byWidgetPredicate((w) => w is FanCardStack).hitTestable());
    await frames(tester, 120);
    await tester.tap(find.text('옵션 B').hitTestable());
    await frames(tester, 120);
    expect(tester.widget<FanCardStack>(find.byWidgetPredicate((w) => w is FanCardStack)).selected, 1);
    expect(tester.takeException(), isNull);
  });

  testWidgets('첫 소개 → 탭 안내 말풍선 → 앱', (tester) async {
    await pumpPhone(tester, const TactileAppShell());
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 60);
    for (var i = 0; i < 2; i++) {
      await tester.tap(find.text('다음').hitTestable());
      await frames(tester, 90);
    }
    await tester.tap(find.text('시작하기').hitTestable());
    await frames(tester, 120);
    for (final line in ['중요한 숫자', '목록을 둘러보고', '[시작] 버튼']) {
      expect(find.textContaining(line).hitTestable(), findsOneWidget);
      await tester.tap(find.text('다음').hitTestable());
      await frames(tester, 60);
    }
    expect(find.textContaining('내 정보를 보고').hitTestable(), findsOneWidget);
    await tester.tap(find.text('알겠어요').hitTestable());
    await frames(tester, 60);
    expect(find.textContaining('내 정보를 보고'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
