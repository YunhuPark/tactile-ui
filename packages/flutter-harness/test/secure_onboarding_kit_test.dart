import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/secure_onboarding_kit.dart';
import 'package:tactile_harness/tactile/spring_toggle.dart';
import 'package:tactile_harness/tactile/tactile_keypad.dart';

import 'helpers.dart';

void main() {
  late List<String> submitted;
  late bool fail;
  setUp(() {
    submitted = [];
    fail = false;
  });

  Widget host() => MaterialApp(
        home: Scaffold(
          body: SecureOnboardingFlow(
            pinLength: 4,
            onSubmit: (pin) async {
              await Future<void>.delayed(const Duration(milliseconds: 300));
              if (fail) throw Exception('서버 오류');
              submitted.add(pin);
            },
          ),
        ),
      );

  int step(WidgetTester tester) => tester.state<SecureOnboardingFlowState>(find.byType(SecureOnboardingFlow)).step;

  Future<void> agreeRequired(WidgetTester tester) async {
    await tester.tap(find.byType(SpringToggle).at(1)); // 서비스 이용약관
    await tester.tap(find.byType(SpringToggle).at(2)); // 개인정보
    await frames(tester, 20);
  }

  Future<void> typePin(WidgetTester tester, String code) async {
    for (final d in code.split('')) {
      await tester.tap(find.descendant(of: find.byType(TactileKeypad), matching: find.text(d)));
      await tester.pump(const Duration(milliseconds: 50));
    }
    await tester.pump(const Duration(milliseconds: 300)); // 다음 단계로 넘어가는 지연
    await frames(tester, 30);
  }

  testWidgets('필수 약관에 모두 동의해야 다음으로 갈 수 있다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('다음'));
    await tester.pump();
    expect(step(tester), 0);

    await tester.tap(find.byType(SpringToggle).at(1));
    await frames(tester, 20);
    await tester.tap(find.text('다음'));
    await tester.pump();
    expect(step(tester), 0, reason: '필수 하나만 동의');

    await tester.tap(find.byType(SpringToggle).at(2));
    await frames(tester, 20);
    await tester.tap(find.text('다음'));
    await frames(tester, 30);
    expect(step(tester), 1);
  });

  testWidgets('모두 동의는 선택 항목까지 켠다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.byType(SpringToggle).first);
    await frames(tester, 20);
    final values = tester.widgetList<SpringToggle>(find.byType(SpringToggle)).map((t) => t.value);
    expect(values, everyElement(isTrue));
  });

  testWidgets('PIN 확인이 틀리면 확인 단계에 머물고, 맞으면 가입 → 완료 화면', (tester) async {
    await pumpPhone(tester, host());
    await agreeRequired(tester);
    await tester.tap(find.text('다음'));
    await frames(tester, 30);

    await typePin(tester, '1357');
    expect(step(tester), 2);

    await typePin(tester, '1111');
    await frames(tester, 40);
    expect(step(tester), 2, reason: '틀리면 그대로');
    expect(tester.state<PinInputState>(find.byType(PinInput)).code, isEmpty, reason: '흔든 뒤 비운다');

    await typePin(tester, '1357');
    expect(step(tester), 3);

    await tester.tap(find.text('가입 완료하기'));
    await tester.pump(const Duration(milliseconds: 400));
    await frames(tester, 10);
    expect(submitted, ['1357']);
    await tester.pump(const Duration(milliseconds: 700));
    await frames(tester, 140);
    expect(step(tester), SecureOnboardingFlowState.steps);
    expect(find.text('가입이 끝났어요'), findsOneWidget);
  });

  testWidgets('가입 요청이 실패하면 제출 단계에 머문다', (tester) async {
    fail = true;
    await pumpPhone(tester, host());
    await agreeRequired(tester);
    await tester.tap(find.text('다음'));
    await frames(tester, 30);
    await typePin(tester, '2468');
    await typePin(tester, '2468');
    await tester.tap(find.text('가입 완료하기'));
    await tester.pump(const Duration(milliseconds: 400));
    await frames(tester, 40);
    expect(step(tester), 3);
    expect(find.text('다시 시도해 주세요'), findsOneWidget);
    await tester.pump(const Duration(seconds: 1));
    await frames(tester, 20);
  });

  testWidgets('이전 단계 버튼: PIN 확인에서 누르면 PIN 만들기로', (tester) async {
    await pumpPhone(tester, host());
    await agreeRequired(tester);
    await tester.tap(find.text('다음'));
    await frames(tester, 30);
    await typePin(tester, '1357');
    expect(step(tester), 2);
    await tester.tap(find.byTooltip('이전 단계'));
    await frames(tester, 30);
    expect(step(tester), 1);
  });

  testWidgets('스크린리더: 진행 단계를 읽는다', (tester) async {
    final semantics = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(find.semantics.byPredicate((n) => n.label == '4단계 중 1단계'), findsOne);
    semantics.dispose();
  });
}
