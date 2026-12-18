import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/step_wizard.dart';

import 'helpers.dart';

void main() {
  late List<String> haptics;
  late int done;

  Widget host({bool reduce = false}) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: const Size(375, 812), disableAnimations: reduce),
          child: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(20),
              child: StatefulBuilder(
                builder: (context, setState) {
                  return _Form(onDone: () => done++);
                },
              ),
            ),
          ),
        ),
      );

  setUp(() {
    haptics = [];
    done = 0;
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'HapticFeedback.vibrate') haptics.add(call.arguments as String);
        return null;
      },
    );
  });
  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null);
  });

  int selections() => haptics.where((h) => h == 'HapticFeedbackType.selectionClick').length;

  testWidgets('고르기 전에는 다음이 눌리지 않고, 고르면 다음 질문으로 밀려 바뀐다', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpPhone(tester, host());
    expect(find.text('어떤 걸 받으세요?'), findsOneWidget);
    expect(find.text('이전'), findsNothing);
    expect(tester.getSemantics(find.bySemanticsLabel('진행')), matchesSemantics(label: '진행', value: '1/3'));

    await tester.tap(find.text('다음'));
    await frames(tester, 30);
    expect(find.text('어떤 걸 받으세요?'), findsOneWidget); // 아직 안 골랐다

    await tester.tap(find.text('염색'));
    await tester.pump();
    await tester.tap(find.text('다음'));
    await tester.pump(const Duration(milliseconds: 16));
    // 넘어가는 중에는 두 질문이 함께 보인다
    expect(find.text('어떤 걸 받으세요?'), findsOneWidget);
    expect(find.text('언제 갈까요?'), findsOneWidget);
    await frames(tester, 90);
    expect(find.text('어떤 걸 받으세요?'), findsNothing);
    expect(find.text('언제 갈까요?'), findsOneWidget);
    expect(selections(), 1);
    expect(tester.getSemantics(find.bySemanticsLabel('진행')), matchesSemantics(label: '진행', value: '2/3'));
    handle.dispose();
  });

  testWidgets('이전으로 돌아갈 수 있고, 마지막 단계에서만 확정 버튼이 나온다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('염색'));
    await tester.pump();
    await tester.tap(find.text('다음'));
    await frames(tester, 90);
    await tester.tap(find.text('이전'));
    await frames(tester, 90);
    expect(find.text('어떤 걸 받으세요?'), findsOneWidget);
    expect(selections(), 2);

    await tester.tap(find.text('다음'));
    await frames(tester, 90);
    await tester.tap(find.text('오후 4시'));
    await tester.pump();
    await tester.tap(find.text('다음'));
    await frames(tester, 90);
    expect(find.text('다음'), findsNothing);
    expect(find.text('예약하기'), findsOneWidget);
    await tester.tap(find.text('예약하기'));
    expect(done, 1);
  });

  testWidgets('동작 줄이기면 질문이 바로 바뀐다', (tester) async {
    await pumpPhone(tester, host(reduce: true));
    await tester.tap(find.text('염색'));
    await tester.pump();
    await tester.tap(find.text('다음'));
    await tester.pump();
    expect(find.text('어떤 걸 받으세요?'), findsNothing);
    expect(find.text('언제 갈까요?'), findsOneWidget);
  });
}

class _Form extends StatefulWidget {
  const _Form({required this.onDone});
  final VoidCallback onDone;

  @override
  State<_Form> createState() => _FormState();
}

class _FormState extends State<_Form> {
  String? kind;
  String? time;

  Widget chips(List<String> list, String? value, ValueChanged<String> set) => Wrap(
        spacing: 8,
        children: [
          for (final x in list) ChoiceChip(label: Text(x), selected: value == x, onSelected: (_) => setState(() => set(x))),
        ],
      );

  @override
  Widget build(BuildContext context) {
    return StepWizard(
      steps: [
        WizardStep(title: '어떤 걸 받으세요?', ready: kind != null, child: chips(['커트', '염색'], kind, (v) => kind = v)),
        WizardStep(title: '언제 갈까요?', ready: time != null, child: chips(['오후 2시', '오후 4시'], time, (v) => time = v)),
        WizardStep(title: '이대로 예약할까요?', child: Text('$kind · $time')),
      ],
      finish: FilledButton(onPressed: widget.onDone, child: const Text('예약하기')),
    );
  }
}
