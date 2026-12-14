import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:tactile_harness/tactile/ai_assistant_kit.dart';
import 'package:tactile_harness/tactile/skeleton_shimmer.dart';

import 'helpers.dart';

void main() {
  late List<String> asked;
  late bool fail;
  setUp(() {
    asked = [];
    fail = false;
  });

  Widget host() => MaterialApp(
        home: Scaffold(
          body: AssistantWorkspace(
            onAsk: (p) async {
              asked.add(p);
              await Future<void>.delayed(const Duration(milliseconds: 500));
              if (fail) throw Exception('모델 오류');
              return '답: $p';
            },
          ),
        ),
      );

  AssistantWorkspaceState s(WidgetTester t) => t.state(find.byType(AssistantWorkspace));

  testWidgets('추천 칩을 누르면 바로 묻고, 기다리는 동안 답변 모양의 자리가 빛난다', (tester) async {
    await pumpPhone(tester, host());
    expect(find.text('무엇을 도와드릴까요?'), findsOneWidget);
    await tester.tap(find.text('회의록 요약해 줘'));
    await frames(tester, 10);
    expect(asked, ['회의록 요약해 줘']);
    expect(find.byType(Shimmer), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(find.byType(Shimmer), findsNothing);
    expect(find.text('답: 회의록 요약해 줘'), findsOneWidget);
    // 마지막 답 아래 후속 칩
    await tester.tap(find.text('더 짧게'));
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(asked.last, '더 짧게: 회의록 요약해 줘');
    expect(s(tester).turns.length, 2);
  });

  testWidgets('입력창을 누르면 작성 화면으로 커지고, 보내면 닫히며 질문한다', (tester) async {
    await pumpPhone(tester, host());
    await tester.tap(find.text('무엇이든 물어보세요'));
    await frames(tester, 40);
    expect(find.byType(TextField), findsOneWidget);
    await tester.enterText(find.byType(TextField), '  ');
    await tester.pump();
    expect(tester.widget<FilledButton>(find.widgetWithText(FilledButton, '보내기')).onPressed, isNull);
    await tester.enterText(find.byType(TextField), '여행 계획 세워 줘');
    await tester.pump();
    await tester.tap(find.text('보내기'));
    await frames(tester, 40);
    expect(find.byType(TextField), findsNothing);
    expect(asked, ['여행 계획 세워 줘']);
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(find.text('답: 여행 계획 세워 줘'), findsOneWidget);
  });

  testWidgets('실패하면 다시 시도 안내, 누르면 다시 묻는다', (tester) async {
    fail = true;
    await pumpPhone(tester, host());
    await tester.tap(find.text('메일 다듬어 줘'));
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(find.text('답변을 만들지 못했어요'), findsOneWidget);
    fail = false;
    await tester.tap(find.text('다시 시도'));
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    expect(asked, ['메일 다듬어 줘', '메일 다듬어 줘']);
    expect(find.text('답: 메일 다듬어 줘'), findsOneWidget);
  });

  testWidgets('답변을 길게 눌러 복사', (tester) async {
    String? copied;
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method == 'Clipboard.setData') copied = (call.arguments as Map)['text'] as String;
      return null;
    });
    addTearDown(() => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(SystemChannels.platform, null));
    await pumpPhone(tester, host());
    await tester.tap(find.text('주말 아이디어 3개'));
    await tester.pump(const Duration(milliseconds: 500));
    await frames(tester, 30);
    await tester.longPress(find.text('답: 주말 아이디어 3개'));
    await frames(tester, 30);
    await tester.tap(find.text('복사'));
    await frames(tester, 30);
    expect(copied, '답: 주말 아이디어 3개');
    expect(find.text('답변을 복사했어요'), findsOneWidget);
  });
}
