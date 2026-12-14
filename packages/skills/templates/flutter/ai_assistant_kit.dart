// Tactile Starter Kit · AI Assistant Workspace
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Container Transform(입력창 → 작성 화면) + Skeleton Shimmer(답변 자리) + 햅틱 액션 칩
//       + Long-Press Context Menu(답변 복사·다시 만들기)
// 페르소나: Crisp & Reliable (320/30) — 빠르고 단단하게, 스피너 대신 답변 모양의 자리.
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const AiAssistantApp());
// 실제 앱에서는 AssistantWorkspace(onAsk: (prompt) => api.complete(prompt)) 만 가져다 쓴다.
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

import 'container_transform.dart';
import 'context_menu.dart';
import 'skeleton_shimmer.dart';

const kAiBrand = Color(0xFF3182F6);

class ChatTurn {
  ChatTurn(this.prompt);
  final String prompt;
  String? answer;
  String? error;
  bool get loading => answer == null && error == null;
}

/// 데모 답변 (실제 앱에서는 모델 API).
Future<String> demoAnswer(String prompt) async {
  await Future<void>.delayed(const Duration(milliseconds: 1400));
  if (prompt.contains('요약')) return '핵심은 세 가지예요.\n1. 출시일은 다음 달 둘째 주로 확정\n2. 디자인 리뷰는 목요일에 한 번 더\n3. QA 인원 두 명 추가 요청';
  if (prompt.contains('메일')) return '안녕하세요, 지난 회의 때 말씀드린 일정 건으로 연락드려요. 다음 주 화요일 오후 2시는 어떠신가요? 편하신 시간을 알려 주시면 맞추겠습니다.';
  if (prompt.contains('아이디어')) return '이런 건 어때요?\n• 동네 산책 스탬프 투어\n• 퇴근길 10분 사진 챌린지\n• 주말 아침 함께 요리하기';
  if (prompt.contains('짧게')) return '다음 주 화요일 2시 괜찮으세요?';
  return '좋은 질문이에요. "$prompt"에 대해 단계별로 정리해 볼게요. 먼저 목표를 한 문장으로 적고, 필요한 자료를 모은 뒤, 30분 단위로 나눠 진행해 보세요.';
}

class AiAssistantApp extends StatelessWidget {
  const AiAssistantApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Assistant',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kAiBrand, primary: kAiBrand)),
      home: const Scaffold(
        backgroundColor: Color(0xFFF7F8FA),
        body: SafeArea(child: AssistantWorkspace(onAsk: demoAnswer)),
      ),
    );
  }
}

const _starters = ['회의록 요약해 줘', '메일 다듬어 줘', '주말 아이디어 3개'];
const _followUps = ['더 짧게', '표로 정리', '다른 톤으로'];

/// 대화 목록 + 추천 칩 + 아래 입력창(누르면 작성 화면으로 커진다).
class AssistantWorkspace extends StatefulWidget {
  const AssistantWorkspace({super.key, required this.onAsk, this.starters = _starters});

  /// 답변을 돌려준다. 예외를 던지면 답변 자리에 다시 시도 안내가 뜬다.
  final Future<String> Function(String prompt) onAsk;
  final List<String> starters;

  @override
  State<AssistantWorkspace> createState() => AssistantWorkspaceState();
}

class AssistantWorkspaceState extends State<AssistantWorkspace> {
  final List<ChatTurn> _turns = [];
  final _scroll = ScrollController();

  List<ChatTurn> get turns => List.unmodifiable(_turns);

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> ask(String prompt) async {
    final text = prompt.trim();
    if (text.isEmpty) return;
    final turn = ChatTurn(text);
    setState(() => _turns.add(turn));
    _toBottom();
    await _run(turn);
  }

  Future<void> _run(ChatTurn turn) async {
    try {
      final a = await widget.onAsk(turn.prompt);
      if (!mounted) return;
      setState(() => turn.answer = a);
    } catch (_) {
      if (!mounted) return;
      HapticFeedback.mediumImpact();
      setState(() => turn.error = '답변을 만들지 못했어요');
    }
    _toBottom();
  }

  void _retry(ChatTurn turn) {
    HapticFeedback.lightImpact();
    setState(() {
      turn.answer = null;
      turn.error = null;
    });
    _run(turn);
  }

  void _toBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      final reduce = MediaQuery.disableAnimationsOf(context);
      final end = _scroll.position.maxScrollExtent;
      if (reduce) {
        _scroll.jumpTo(end);
      } else {
        _scroll.animateTo(end, duration: const Duration(milliseconds: 320), curve: Curves.easeOutCubic);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: _turns.isEmpty
              ? _Welcome(starters: widget.starters, onPick: ask)
              : ListView.builder(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  itemCount: _turns.length,
                  itemBuilder: (context, i) {
                    final t = _turns[i];
                    return _TurnView(
                      key: ObjectKey(t),
                      turn: t,
                      last: i == _turns.length - 1,
                      onRetry: () => _retry(t),
                      onFollowUp: (f) => ask('$f: ${t.prompt}'),
                    );
                  },
                ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: ContainerTransform(
            closedRadius: 28,
            closedElevation: 2,
            semanticLabel: '질문 쓰기',
            closedBuilder: (context, open) => const SizedBox(
              height: 56,
              child: Row(
                children: [
                  SizedBox(width: 20),
                  Icon(Icons.auto_awesome_rounded, color: kAiBrand, size: 20),
                  SizedBox(width: 10),
                  Expanded(child: Text('무엇이든 물어보세요', style: TextStyle(fontSize: 16, color: Color(0xFF8B95A1)))),
                ],
              ),
            ),
            openBuilder: (context, close) => _Composer(
              starters: widget.starters,
              onClose: close,
              onSend: (text) {
                close();
                ask(text);
              },
            ),
          ),
        ),
      ],
    );
  }
}

/// 누를 때 selectionClick + 살짝 눌리는 칩.
class ActionChipButton extends StatefulWidget {
  const ActionChipButton({super.key, required this.label, required this.onTap, this.icon});
  final String label;
  final IconData? icon;
  final VoidCallback onTap;

  @override
  State<ActionChipButton> createState() => _ActionChipButtonState();
}

class _ActionChipButtonState extends State<ActionChipButton> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      onTap: widget.onTap,
      child: GestureDetector(
        onTapDown: (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: (_) => setState(() => _down = false),
        onTap: () {
          HapticFeedback.selectionClick();
          widget.onTap();
        },
        child: AnimatedScale(
          scale: _down && !reduce ? 0.95 : 1,
          duration: const Duration(milliseconds: 120),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: const Color(0xFFE5E8EB)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (widget.icon != null) ...[Icon(widget.icon, size: 16, color: kAiBrand), const SizedBox(width: 6)],
                Text(widget.label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Welcome extends StatelessWidget {
  const _Welcome({required this.starters, required this.onPick});
  final List<String> starters;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.auto_awesome_rounded, color: kAiBrand, size: 36),
          const SizedBox(height: 12),
          const Text('무엇을 도와드릴까요?', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [for (final s in starters) ActionChipButton(label: s, icon: Icons.bolt_rounded, onTap: () => onPick(s))],
          ),
        ],
      ),
    );
  }
}

class _TurnView extends StatelessWidget {
  const _TurnView({super.key, required this.turn, required this.last, required this.onRetry, required this.onFollowUp});
  final ChatTurn turn;
  final bool last;
  final VoidCallback onRetry;
  final ValueChanged<String> onFollowUp;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Align(
            alignment: Alignment.centerRight,
            child: Container(
              constraints: const BoxConstraints(maxWidth: 280),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(color: kAiBrand, borderRadius: BorderRadius.circular(18)),
              child: Text(turn.prompt, style: const TextStyle(color: Colors.white, fontSize: 15)),
            ),
          ),
          const SizedBox(height: 10),
          SkeletonSwitcher(
            loading: turn.loading,
            skeleton: const Shimmer(
              semanticLabel: '답변을 만드는 중',
              child: Padding(
                padding: EdgeInsets.all(16),
                child: SkeletonText(lines: 3),
              ),
            ),
            child: turn.error != null
                ? Container(
                    key: const ValueKey('error'),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
                    child: Row(
                      children: [
                        Expanded(
                          child: Semantics(liveRegion: true, child: Text(turn.error!, style: const TextStyle(color: Color(0xFFF04452), fontSize: 15))),
                        ),
                        TextButton(onPressed: onRetry, child: const Text('다시 시도')),
                      ],
                    ),
                  )
                : Column(
                    key: const ValueKey('answer'),
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TactileContextMenu(
                        borderRadius: 18,
                        actions: [
                          TactileMenuAction(
                            label: '복사',
                            icon: Icons.copy_rounded,
                            onTap: () {
                              Clipboard.setData(ClipboardData(text: turn.answer ?? ''));
                              ScaffoldMessenger.maybeOf(context)?.showSnackBar(
                                const SnackBar(content: Text('답변을 복사했어요'), duration: Duration(seconds: 2)),
                              );
                            },
                          ),
                          TactileMenuAction(label: '다시 만들기', icon: Icons.refresh_rounded, onTap: onRetry),
                        ],
                        child: Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
                          child: Semantics(liveRegion: last, child: Text(turn.answer ?? '', style: const TextStyle(fontSize: 15, height: 1.55))),
                        ),
                      ),
                      if (last) ...[
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [for (final f in _followUps) ActionChipButton(label: f, onTap: () => onFollowUp(f))],
                        ),
                      ],
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _Composer extends StatefulWidget {
  const _Composer({required this.starters, required this.onClose, required this.onSend});
  final List<String> starters;
  final VoidCallback onClose;
  final ValueChanged<String> onSend;

  @override
  State<_Composer> createState() => _ComposerState();
}

class _ComposerState extends State<_Composer> {
  final _text = TextEditingController();

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _send() {
    if (_text.text.trim().isEmpty) return;
    HapticFeedback.lightImpact();
    widget.onSend(_text.text);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 4, 16, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  IconButton(tooltip: '닫기', onPressed: widget.onClose, icon: const Icon(Icons.close_rounded)),
                  const Spacer(),
                  ListenableBuilder(
                    listenable: _text,
                    builder: (context, _) => FilledButton(
                      onPressed: _text.text.trim().isEmpty ? null : _send,
                      style: FilledButton.styleFrom(backgroundColor: kAiBrand, shape: const StadiumBorder()),
                      child: const Text('보내기'),
                    ),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.only(left: 12),
                child: TextField(
                  controller: _text,
                  autofocus: true,
                  minLines: 3,
                  maxLines: 8,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => _send(),
                  style: const TextStyle(fontSize: 18, height: 1.5),
                  decoration: const InputDecoration(border: InputBorder.none, hintText: '무엇이든 물어보세요'),
                ),
              ),
              const Spacer(),
              Padding(
                padding: const EdgeInsets.only(left: 8),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final s in widget.starters)
                      ActionChipButton(
                        label: s,
                        icon: Icons.bolt_rounded,
                        onTap: () => _text.text = s,
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
