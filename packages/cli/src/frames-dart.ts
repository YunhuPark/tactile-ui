// 분야별 첫 화면 — Flutter. 각 화면은 _Frame 위젯 하나와 _F 로 시작하는 보조 위젯으로 이뤄진다.
// 앱 뼈대(app_shell.dart) 끝에 붙고, 뼈대의 kBrand · kSpring · kBackground 를 그대로 쓴다.
// 기법은 같은 폴더의 Tactile 템플릿을 불러 쓰고(motions 에 적은 것), 템플릿이 없는 손맛은 여기서 직접 그린다.

import { bookFrame, type FrameKind } from "./frames.js";

export type FrameCode = { imports: string[]; motions: string[]; code: string };

const SERVICES = "import 'package:flutter/services.dart';";
const ASYNC = "import 'dart:async';";
const MATH = "import 'dart:math' as math;";
const tpl = (...ids: string[]) => ids.map((id) => `import '${id.replace(/-/g, "_")}.dart';`);

/** 화면 하나: 쓰는 템플릿, dart: import, 코드 */
const frame = (motions: string[], extra: string[], code: string): FrameCode => ({
  motions,
  imports: [SERVICES, ...extra, ...tpl(...motions)],
  code,
});

const stateful = (state: string, mixin = "") => `
/// 분야 화면 — 첫 탭
class _Frame extends StatefulWidget {
  const _Frame();

  @override
  State<_Frame> createState() => _FrameState();
}

class _FrameState extends State<_Frame>${mixin ? ` with ${mixin}` : ""} {
${state}`;

/* ───────────── 공통 조각 ───────────── */

/** 눌렸다가 통통 튀어 오르는 버튼 */
const BOUNCY = `
class _FBouncy extends StatefulWidget {
  const _FBouncy({required this.label, required this.onTap, required this.color, required this.ink, required this.shadow, this.height = 56});
  final String label;
  final VoidCallback onTap;
  final Color color;
  final Color ink;
  final Color shadow;
  final double height;

  @override
  State<_FBouncy> createState() => _FBouncyState();
}

class _FBouncyState extends State<_FBouncy> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      onTap: widget.onTap,
      child: GestureDetector(
        onTapDown: (_) => setState(() => _down = true),
        onTapCancel: () => setState(() => _down = false),
        onTapUp: (_) {
          setState(() => _down = false);
          HapticFeedback.lightImpact();
          widget.onTap();
        },
        child: AnimatedScale(
          scale: _down ? 0.92 : 1,
          duration: Duration(milliseconds: _down ? 80 : 520),
          curve: _down ? Curves.easeOut : Curves.elasticOut,
          child: Container(
            height: widget.height,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: widget.color,
              borderRadius: BorderRadius.circular(18),
              boxShadow: [BoxShadow(color: widget.shadow, offset: Offset(0, _down ? 1 : 5))],
            ),
            child: Text(widget.label, style: TextStyle(color: widget.ink, fontSize: 17, fontWeight: FontWeight.w800)),
          ),
        ),
      ),
    );
  }
}
`;

/** 눌리면 쏙 들어갔다가 통통 튀는 납작한 버튼 */
const BTN = BOUNCY.replaceAll("_FBouncy", "_FBtn")
  .replace(", required this.shadow", "")
  .replace("  final Color shadow;\n", "")
  .replace("              boxShadow: [BoxShadow(color: widget.shadow, offset: Offset(0, _down ? 1 : 5))],\n", "")
  .replace("circular(18)", "circular(16)")
  .replace("_down ? 0.92 : 1", "_down ? 0.96 : 1")
  .replace("FontWeight.w800", "FontWeight.w700");

/* ───────────── 게임: 보상 상자를 흔들어 열면 코인이 튄다 ───────────── */

const game = () =>
  frame(
    ["confetti-burst", "rolling-counter"],
    [MATH],
    stateful(
      `  final _confetti = GlobalKey<ConfettiBurstState>();
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 340));
  static const _peeks = {'모험': '🗺️ 별숲으로 출발! 도착하면 알려 드려요', '상점': '🛒 오늘의 특가 3개 · 자정에 바뀌어요', '가방': '🧪 물약 2 · 🗝️ 열쇠 1 · 🪙 코인', '친구': '🟢 지금 접속 중 2명 · 함께 모험 가능'};
  int _coins = 1240;
  bool _busy = false;
  bool _open = false;
  String? _peek;

  @override
  void dispose() {
    _shake.dispose();
    super.dispose();
  }

  Future<void> _openBox() async {
    if (_busy || _open) return;
    _busy = true;
    final reduce = MediaQuery.disableAnimationsOf(context);
    for (var k = 0; k < 3; k++) {
      HapticFeedback.selectionClick();
      if (!reduce) await _shake.forward(from: 0);
    }
    if (!mounted) return;
    setState(() {
      _busy = false;
      _open = true;
      _coins += 120;
    });
    _confetti.currentState?.burst(); // 터질 때 heavyImpact 가 함께 울린다
  }

  @override
  Widget build(BuildContext context) {
    const white = TextStyle(color: Colors.white, fontWeight: FontWeight.w800);
    return ConfettiBurst(
      key: _confetti,
      child: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF312E81), Color(0xFF1E1B4B)]),
        ),
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
            child: Column(
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.3), borderRadius: BorderRadius.circular(99)),
                      child: Row(
                        children: [
                          const Text('🪙', style: TextStyle(fontSize: 15)),
                          const SizedBox(width: 6),
                          RollingCounter(value: _coins, style: white.copyWith(fontSize: 16), semanticsLabel: '코인 $_coins개'),
                        ],
                      ),
                    ),
                    const Spacer(),
                    const Text('레벨 12', style: TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
                    const SizedBox(width: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: const SizedBox(width: 80, child: LinearProgressIndicator(value: 0.66, minHeight: 8, color: Color(0xFFFCD34D), backgroundColor: Colors.black26)),
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                Text(_open ? '+120 코인!' : '오늘의 보상 상자', style: white.copyWith(fontSize: 22)),
                const SizedBox(height: 4),
                Text(_open ? '내일 또 열 수 있어요' : '눌러서 열어 보세요', style: TextStyle(color: Colors.white.withValues(alpha: 0.6))),
                const SizedBox(height: 16),
                Expanded(
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: Semantics(
                      button: true,
                      label: '보상 상자 열기',
                      excludeSemantics: true,
                      onTap: _openBox,
                      child: GestureDetector(
                        onTap: _openBox,
                        child: AnimatedBuilder(
                          animation: _shake,
                          builder: (context, child) => Transform.rotate(
                            angle: math.sin(_shake.value * math.pi * 4) * 0.18 * (1 - _shake.value),
                            child: child,
                          ),
                          child: _FBox(open: _open),
                        ),
                      ),
                    ),
                  ),
                ),
                _FBouncy(
                  label: '모험 떠나기',
                  height: 62,
                  color: const Color(0xFFFCD34D),
                  ink: const Color(0xFF1E1B4B),
                  shadow: const Color(0xFFB45309),
                  onTap: () => setState(() {
                    _open = false;
                    _peek = _peek == '모험' ? null : '모험'; // 실제 앱: 모험 화면으로 넘어간다
                  }),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    for (final t in ['상점', '가방', '친구']) ...[
                      if (t != '상점') const SizedBox(width: 10),
                      Expanded(
                        child: _FBouncy(
                          label: t,
                          color: Colors.white.withValues(alpha: _peek == t ? 0.35 : 0.16),
                          ink: Colors.white,
                          shadow: Colors.black.withValues(alpha: 0.35),
                          height: 56,
                          onTap: () => setState(() => _peek = _peek == t ? null : t),
                        ),
                      ),
                    ],
                  ],
                ),
                if (_peek != null) ...[
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.25), borderRadius: BorderRadius.circular(14)),
                    child: Text(_peeks[_peek]!, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w600)),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 보상 상자. 열리면 뚜껑이 젖혀지고 코인이 튀어 오른다.
class _FBox extends StatelessWidget {
  const _FBox({required this.open});
  final bool open;

  @override
  Widget build(BuildContext context) {
    const band = ColoredBox(color: Color(0xFFFCD34D), child: SizedBox(width: 24, height: double.infinity));
    return SizedBox(
      width: 220,
      height: 210,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned(
            left: 16,
            right: 16,
            bottom: 0,
            height: 120,
            child: Container(
              decoration: BoxDecoration(
                color: const Color(0xFFD97706),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFF92400E), width: 4),
              ),
              child: const Center(child: band),
            ),
          ),
          Positioned(
            left: 4,
            right: 4,
            top: 40,
            height: 56,
            child: AnimatedRotation(
              turns: open ? -0.1 : 0,
              alignment: Alignment.bottomLeft,
              duration: const Duration(milliseconds: 600),
              curve: Curves.elasticOut,
              child: AnimatedSlide(
                offset: open ? const Offset(-0.04, -0.4) : Offset.zero,
                duration: const Duration(milliseconds: 500),
                curve: Curves.easeOutBack,
                child: Container(
                  decoration: BoxDecoration(
                    color: const Color(0xFFF59E0B),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFF92400E), width: 4),
                  ),
                  child: const Center(child: band),
                ),
              ),
            ),
          ),
          if (open)
            for (var j = 0; j < 5; j++)
              TweenAnimationBuilder<double>(
                key: ValueKey(j),
                tween: Tween(begin: 0, end: 1),
                duration: Duration(milliseconds: 600 + j * 60),
                curve: Curves.easeOutBack,
                builder: (context, t, child) => Positioned(
                  left: 96 + (j - 2) * 44 * t,
                  top: 90 - (90 + (j % 2) * 30) * t,
                  child: Opacity(opacity: t.clamp(0.0, 1.0), child: child),
                ),
                child: Text(const ['🪙', '💎', '⭐', '🪙', '🪙'][j], style: const TextStyle(fontSize: 28)),
              ),
        ],
      ),
    );
  }
}
${BOUNCY}`,
      "SingleTickerProviderStateMixin",
    ),
  );

/* ───────────── 근태: 밀어서 출근, 상태와 링이 그 자리에서 바뀐다 ───────────── */

const clock = () =>
  frame(
    ["slide-to-act", "progress-ring"],
    [ASYNC],
    stateful(`  Timer? _tick;
  DateTime _now = DateTime(2026, 12, 18, 8, 57, 12);
  String _state = 'before'; // before · working · done
  int _worked = 0; // 초

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      setState(() {
        _now = _now.add(const Duration(seconds: 1));
        if (_state == 'working') _worked += 12; // 미리보기라 12배 빠르게 흐른다
      });
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Color get _color => switch (_state) { 'working' => const Color(0xFF12B886), 'done' => const Color(0xFF4263EB), _ => const Color(0xFF868E96) };

  String get _status => switch (_state) {
        'working' => '근무 중 · \${_worked ~/ 3600}시간 \${_worked % 3600 ~/ 60}분',
        'done' => '퇴근했어요',
        _ => '출근 전',
      };

  String _two(int n) => n.toString().padLeft(2, '0');

  @override
  Widget build(BuildContext context) {
    const week = [8.2, 9.1, 7.8, 8.5];
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('12월 18일 목요일 · 본사', style: TextStyle(color: Colors.black.withValues(alpha: 0.45), fontWeight: FontWeight.w600)),
              const SizedBox(height: 24),
              Center(
                child: ProgressRing(
                  progress: (_worked / (8 * 3600)).clamp(0, 1).toDouble(),
                  semanticLabel: '오늘 근무 시간',
                  size: 230,
                  strokeWidth: 14,
                  color: _color,
                  spring: kSpring,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text.rich(
                        TextSpan(
                          text: '\${_two(_now.hour)}:\${_two(_now.minute)}',
                          children: [TextSpan(text: ':\${_two(_now.second)}', style: const TextStyle(fontSize: 20, color: Colors.black38))],
                        ),
                        style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()]),
                      ),
                      const SizedBox(height: 4),
                      AnimatedSwitcher(
                        duration: const Duration(milliseconds: 300),
                        transitionBuilder: (child, a) => ScaleTransition(scale: CurvedAnimation(parent: a, curve: Curves.easeOutBack), child: child),
                        child: Container(
                          key: ValueKey(_state),
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                          decoration: BoxDecoration(color: _color, borderRadius: BorderRadius.circular(99)),
                          child: Text(_status, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 28),
              SizedBox(
                height: 110,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    for (var j = 0; j < 5; j++)
                      Expanded(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 500),
                              curve: Curves.easeOutBack,
                              width: 24,
                              height: j < 4 ? week[j] * 9 : (_worked / 3600 * 9).clamp(4, 90).toDouble(),
                              decoration: BoxDecoration(
                                color: j < 4 ? const Color(0xFFDEE2E6) : _color,
                                borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(const ['월', '화', '수', '목', '오늘'][j], style: TextStyle(fontSize: 11, color: Colors.black.withValues(alpha: 0.45))),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              const Spacer(),
              if (_state == 'done')
                TextButton(onPressed: () => setState(() => _state = 'before'), child: const Text('내일 또 만나요'))
              else
                SlideToAct(
                  key: ValueKey(_state),
                  label: _state == 'before' ? '밀어서 출근하기' : '밀어서 퇴근하기',
                  completedLabel: _state == 'before' ? '출근 완료' : '퇴근 완료',
                  spring: kSpring,
                  onCompleted: () async {
                    await Future<void>.delayed(const Duration(milliseconds: 500));
                    if (!mounted) return;
                    setState(() {
                      if (_state == 'before') _worked = 2 * 3600 + 13 * 60;
                      _state = _state == 'before' ? 'working' : 'done';
                    });
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 승부 예측: 점수가 바뀌면 번쩍, 맞히면 축하 ───────────── */

const match = () =>
  frame(
    ["value-flash", "confetti-burst"],
    [ASYNC],
    stateful(`  final _confetti = GlobalKey<ConfettiBurstState>();
  static const _goals = {23: 0, 61: 1, 84: 0};
  static const _teams = ['푸른 늑대', '붉은 매'];
  Timer? _tick;
  int _min = 0;
  List<int> _score = [0, 0];
  int? _pick;
  String? _goal;

  @override
  void initState() {
    super.initState();
    _start();
  }

  void _start() {
    _tick?.cancel();
    _tick = Timer.periodic(const Duration(milliseconds: 180), (t) {
      if (_min >= 90) {
        t.cancel();
        if (_pick == _result) _confetti.currentState?.burst();
        return;
      }
      setState(() => _min++);
      final team = _goals[_min];
      if (team == null) return;
      HapticFeedback.heavyImpact();
      setState(() {
        _score = [for (var j = 0; j < 2; j++) _score[j] + (j == team ? 1 : 0)];
        _goal = _teams[team];
      });
      Future<void>.delayed(const Duration(milliseconds: 1400), () {
        if (mounted) setState(() => _goal = null);
      });
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  int get _result => _score[0] > _score[1] ? 0 : (_score[0] == _score[1] ? 1 : 2);

  Widget _team(int j) => SizedBox(
        width: 72,
        child: Column(
          children: [
            CircleAvatar(radius: 24, backgroundColor: j == 0 ? const Color(0xFF3B82F6) : const Color(0xFFEF4444)),
            const SizedBox(height: 8),
            Text(_teams[j], style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    final done = _min >= 90;
    const big = TextStyle(color: Colors.white, fontSize: 52, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()]);
    return ConfettiBurst(
      key: _confetti,
      child: DecoratedBox(
        decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF0B1F14), Colors.black])),
        child: SafeArea(
          bottom: false,
          child: Stack(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(done ? '동네 리그 · 경기 끝' : "동네 리그 · 후반 $_min'", textAlign: TextAlign.center, style: TextStyle(color: Colors.white.withValues(alpha: 0.55))),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 24),
                      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.06), borderRadius: BorderRadius.circular(22)),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          _team(0),
                          Expanded(
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              child: Row(
                                children: [
                                  ValueFlash(value: _score[0], semanticLabel: '\${_teams[0]} 점수', up: const Color(0xFF22C55E), style: big),
                                  const Text(' : ', style: TextStyle(color: Colors.white30, fontSize: 52, fontWeight: FontWeight.w800)),
                                  ValueFlash(value: _score[1], semanticLabel: '\${_teams[1]} 점수', up: const Color(0xFF22C55E), style: big),
                                ],
                              ),
                            ),
                          ),
                          _team(1),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(2),
                      child: LinearProgressIndicator(value: _min / 90, minHeight: 4, color: const Color(0xFF22C55E), backgroundColor: Colors.white12),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      done ? (_pick == null ? '다음 경기에 맞혀 봐요' : (_pick == _result ? '맞혔어요! +500P' : '아쉽게 틀렸어요')) : '누가 이길까요?',
                      style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        for (var j = 0; j < 3; j++) ...[
                          if (j > 0) const SizedBox(width: 8),
                          Expanded(
                            child: Semantics(
                              button: true,
                              selected: _pick == j,
                              child: GestureDetector(
                                onTap: done
                                    ? null
                                    : () {
                                        HapticFeedback.selectionClick();
                                        setState(() => _pick = j);
                                      },
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 200),
                                  height: 58,
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(
                                    color: _pick == j ? const Color(0xFF22C55E) : Colors.white.withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(14),
                                    border: done && _result == j ? Border.all(color: const Color(0xFFFACC15), width: 2) : null,
                                  ),
                                  child: Text(
                                    '\${const ['푸른 늑대 승', '무승부', '붉은 매 승'][j]}\\n\${const [42, 23, 35][j]}%',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(color: _pick == j ? Colors.black : Colors.white, fontWeight: FontWeight.w700, fontSize: 13),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const Spacer(),
                    Center(
                      child: TextButton(
                        onPressed: () {
                          setState(() {
                            _min = 0;
                            _score = [0, 0];
                            _pick = null;
                          });
                          _start();
                        },
                        child: Text('경기 다시 보기', style: TextStyle(color: Colors.white.withValues(alpha: 0.55))),
                      ),
                    ),
                  ],
                ),
              ),
              IgnorePointer(
                child: Center(
                  child: AnimatedScale(
                    scale: _goal == null ? 0.3 : 1,
                    duration: const Duration(milliseconds: 380),
                    curve: Curves.elasticOut,
                    child: AnimatedOpacity(
                      opacity: _goal == null ? 0 : 1,
                      duration: const Duration(milliseconds: 160),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Text('골!', style: TextStyle(color: Color(0xFFFACC15), fontSize: 60, fontWeight: FontWeight.w900, fontStyle: FontStyle.italic)),
                          Text(_goal ?? '', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 악기: 건반을 맞게 누르면 음표가 초록, 틀리면 빨강 ───────────── */

const piano = () =>
  frame(
    ["progress-ring"],
    [MATH],
    stateful(`  static const _song = ['도', '도', '솔', '솔', '라', '라', '솔', '파', '파', '미', '미', '레', '레', '도'];
  static const _keys = ['도', '레', '미', '파', '솔', '라', '시'];
  final _lane = ScrollController();
  int _at = 0;
  int _wrong = 0;
  int? _miss; // 방금 틀린 자리

  @override
  void dispose() {
    _lane.dispose();
    super.dispose();
  }

  void _press(String key) {
    if (_at >= _song.length) return;
    final ok = _song[_at] == key;
    ok ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    setState(() {
      if (ok) {
        _at++;
        _miss = null;
      } else {
        _wrong++;
        _miss = _at;
      }
    });
    if (ok && _lane.hasClients) {
      _lane.animateTo(math.max(0, _at * 56.0 - 140), duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    }
  }

  @override
  Widget build(BuildContext context) {
    final acc = _at == 0 ? 1.0 : _at / (_at + _wrong);
    return ColoredBox(
      color: const Color(0xFF111827),
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Row(
                children: [
                  ProgressRing(
                    progress: _at / _song.length,
                    semanticLabel: '진도 $_at/\${_song.length}',
                    size: 60,
                    strokeWidth: 6,
                    color: const Color(0xFF34D399),
                    trackColor: Colors.white12,
                    spring: kSpring,
                    child: Text('$_at/\${_song.length}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                  const SizedBox(width: 14),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('작은 별', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800)),
                      Text('정확도 \${(acc * 100).round()}%', style: TextStyle(color: Colors.white.withValues(alpha: 0.55))),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              height: 80,
              child: ListView.separated(
                controller: _lane,
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 140),
                itemCount: _song.length,
                separatorBuilder: (context, i) => const SizedBox(width: 8),
                itemBuilder: (context, j) {
                  final now = j == _at;
                  final color = j < _at
                      ? const Color(0xFF10B981)
                      : now && _miss == j
                          ? const Color(0xFFEF4444)
                          : now
                              ? const Color(0xFFFBBF24)
                              : Colors.white.withValues(alpha: 0.1);
                  return Center(
                    child: TweenAnimationBuilder<double>(
                      key: ValueKey('$j-$_wrong'),
                      tween: Tween(begin: now && _miss == j ? 1 : 0, end: 0),
                      duration: const Duration(milliseconds: 350),
                      builder: (context, t, child) => Transform.translate(offset: Offset(math.sin(t * math.pi * 6) * 6 * t, 0), child: child),
                      child: AnimatedScale(
                        scale: now ? 1.25 : 1,
                        duration: const Duration(milliseconds: 200),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          width: 46,
                          height: 46,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
                          child: Text(_song[j], style: TextStyle(color: now ? Colors.black : Colors.white, fontWeight: FontWeight.w700)),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            Text(_at >= _song.length ? '다 쳤어요!' : '다음 음: \${_song[_at]}', style: TextStyle(color: Colors.white.withValues(alpha: 0.55))),
            const Spacer(),
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 0, 8, 12),
              child: SizedBox(
                height: 200,
                child: Stack(
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (final k in _keys)
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 1),
                              child: _FKey(label: k, onDown: () => _press(k)),
                            ),
                          ),
                      ],
                    ),
                    // 검은 건반은 자리만 보여 준다
                    for (final j in const [0, 1, 3, 4, 5])
                      Align(
                        alignment: Alignment(-1 + (j + 1) * 2 / 7, -1),
                        child: const IgnorePointer(
                          child: SizedBox(
                            width: 30,
                            height: 110,
                            child: DecoratedBox(decoration: BoxDecoration(color: Colors.black, borderRadius: BorderRadius.vertical(bottom: Radius.circular(6)))),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 흰 건반: 누르는 순간 아래로 살짝 눌린다
class _FKey extends StatefulWidget {
  const _FKey({required this.label, required this.onDown});
  final String label;
  final VoidCallback onDown;

  @override
  State<_FKey> createState() => _FKeyState();
}

class _FKeyState extends State<_FKey> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      onTap: widget.onDown,
      child: GestureDetector(
        onTapDown: (_) {
          setState(() => _down = true);
          widget.onDown();
        },
        onTapUp: (_) => setState(() => _down = false),
        onTapCancel: () => setState(() => _down = false),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 80),
          transform: Matrix4.translationValues(0, _down ? 4 : 0, 0),
          alignment: Alignment.bottomCenter,
          padding: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(
            color: _down ? const Color(0xFFE5E7EB) : Colors.white,
            borderRadius: const BorderRadius.vertical(bottom: Radius.circular(10)),
          ),
          child: Text(widget.label, style: const TextStyle(color: Colors.black54, fontWeight: FontWeight.w700)),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 운세: 부채꼴에서 한 장 고르고 뒤집으면 풀이가 한 글자씩 ───────────── */

const tarot = () =>
  frame(
    ["fan-card-stack", "flip-card", "streaming-text"],
    [],
    stateful(`  static const _cards = [
    ('별', Icons.star_rounded, '오랫동안 바라던 일에 작은 빛이 보여요. 서두르지 말고 오늘은 한 걸음만 내디뎌 보세요.'),
    ('태양', Icons.wb_sunny_rounded, '기운이 넘치는 날이에요. 미뤄 둔 연락을 오늘 해 보면 반가운 답이 올 거예요.'),
    ('달', Icons.nightlight_round, '마음이 조금 흔들릴 수 있어요. 큰 결정은 내일로 미루고 푹 쉬어요.'),
    ('바퀴', Icons.donut_large_rounded, '흐름이 바뀌는 때예요. 새로운 제안이 오면 가볍게 들어 보세요.'),
    ('연인', Icons.favorite_rounded, '가까운 사람과 마음이 통하는 날이에요. 고맙다는 말을 먼저 건네 보세요.'),
    ('탑', Icons.location_city_rounded, '익숙한 방식을 바꿔 볼 때예요. 작은 변화가 큰 숨통이 돼요.'),
    ('세계', Icons.public_rounded, '하나가 마무리되고 다음이 열려요. 스스로를 칭찬해 주세요.'),
  ];
  int _sel = 3;
  int? _drawn;
  bool _flipped = false;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF1A1033), Color(0xFF0B0616)])),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 350),
            child: _drawn == null ? _pick() : _read(_drawn!),
          ),
        ),
      ),
    );
  }

  Widget _pick() {
    return Column(
      key: const ValueKey('pick'),
      children: [
        const Text('카드 더미를 눌러 펼쳐 보세요', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
        Expanded(
          child: Center(
            child: FanCardStack<int>(
              items: const [0, 1, 2, 3, 4],
              selected: _sel,
              cardWidth: 150,
              cardHeight: 230,
              spring: kSpring,
              labelOf: (i) => '\${i + 1}번째 카드',
              onSelect: (i) => setState(() => _sel = i),
              builder: (context, i) => const _FCardBack(),
            ),
          ),
        ),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: const Color(0xFF7C3AED), minimumSize: const Size.fromHeight(56)),
          onPressed: () {
            HapticFeedback.mediumImpact();
            setState(() {
              _drawn = _sel;
              _flipped = false;
            });
          },
          child: const Text('이 카드 뽑기', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
        ),
      ],
    );
  }

  Widget _read(int drawn) {
    final c = _cards[drawn];
    return Column(
      key: const ValueKey('read'),
      children: [
        const Text('오늘의 카드', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 20),
        SizedBox(
          width: 190,
          child: FlipCard(
            semanticLabel: '뽑은 카드',
            height: 290,
            spring: kSpring,
            flipped: _flipped,
            onFlip: (v) {
              HapticFeedback.heavyImpact();
              setState(() => _flipped = v);
            },
            front: const _FCardBack(),
            back: DecoratedBox(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                gradient: const LinearGradient(colors: [Color(0xFFFDE68A), Color(0xFFF59E0B)], begin: Alignment.topLeft, end: Alignment.bottomRight),
              ),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(c.$2, size: 64, color: const Color(0xFF451A03)),
                    const SizedBox(height: 8),
                    Text(c.$1, style: const TextStyle(color: Color(0xFF451A03), fontSize: 22, fontWeight: FontWeight.w800)),
                  ],
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 20),
        Container(
          width: double.infinity,
          constraints: const BoxConstraints(minHeight: 96),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.07), borderRadius: BorderRadius.circular(18)),
          child: _flipped
              ? StreamingText(text: c.$3, charsPerSecond: 22, style: const TextStyle(color: Colors.white, fontSize: 15, height: 1.6))
              : Text('카드를 눌러 뒤집어 보세요', style: TextStyle(color: Colors.white.withValues(alpha: 0.5))),
        ),
        const Spacer(),
        TextButton(
          onPressed: () => setState(() => _drawn = null),
          child: Text('다시 고르기', style: TextStyle(color: Colors.white.withValues(alpha: 0.55))),
        ),
      ],
    );
  }
}

class _FCardBack extends StatelessWidget {
  const _FCardBack();

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x99C4B5FD), width: 2),
        gradient: const LinearGradient(colors: [Color(0xFF4C1D95), Color(0xFF1E1B4B)], begin: Alignment.topLeft, end: Alignment.bottomRight),
      ),
      child: Container(
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), border: Border.all(color: const Color(0x66C4B5FD))),
        child: const Center(child: Icon(Icons.auto_awesome, color: Color(0xFFC4B5FD), size: 28)),
      ),
    );
  }
}
`),
  );

/* ───────────── 공부: 연속 학습 불꽃, 틀리면 흔들림, 연속 정답 진동 ───────────── */

const lesson = () =>
  frame(
    ["rolling-counter"],
    [MATH],
    stateful(
      `  static const _quiz = [
    ("'사과'를 영어로?", ['apple', 'orange', 'grape'], 0),
    ("'고양이'를 영어로?", ['dog', 'cat', 'bird'], 1),
    ("'물'을 영어로?", ['fire', 'tree', 'water'], 2),
    ("'책'을 영어로?", ['book', 'desk', 'pen'], 0),
    ("'하늘'을 영어로?", ['sea', 'sky', 'sun'], 1),
  ];
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  int _k = 0;
  int _combo = 0;
  int? _miss;
  int? _hit;

  @override
  void dispose() {
    _shake.dispose();
    super.dispose();
  }

  void _answer(int j) {
    if (_hit != null) return;
    if (j == _quiz[_k].$3) {
      // 연속으로 맞힐수록 진동이 세진다
      if (_combo >= 4) {
        HapticFeedback.heavyImpact();
      } else if (_combo >= 2) {
        HapticFeedback.mediumImpact();
      } else {
        HapticFeedback.lightImpact();
      }
      setState(() {
        _hit = j;
        _combo++;
      });
      Future<void>.delayed(const Duration(milliseconds: 550), () {
        if (!mounted) return;
        setState(() {
          _hit = null;
          _miss = null;
          _k++;
        });
      });
    } else {
      HapticFeedback.heavyImpact();
      setState(() {
        _miss = j;
        _combo = 0;
      });
      if (!MediaQuery.disableAnimationsOf(context)) _shake.forward(from: 0);
    }
  }

  @override
  Widget build(BuildContext context) {
    final done = _k >= _quiz.length;
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(color: const Color(0xFFFFF4E6), borderRadius: BorderRadius.circular(99)),
                    child: Row(
                      children: [
                        AnimatedScale(
                          scale: done ? 1.3 : 1,
                          duration: const Duration(milliseconds: 500),
                          curve: Curves.elasticOut,
                          child: Icon(Icons.local_fire_department_rounded, color: done ? const Color(0xFFFF6B00) : const Color(0xFFADB5BD)),
                        ),
                        const SizedBox(width: 4),
                        RollingCounter(value: done ? 13 : 12, suffix: '일', style: const TextStyle(color: Color(0xFFE8590C), fontSize: 16, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: TweenAnimationBuilder<double>(
                        tween: Tween(end: _k / _quiz.length),
                        duration: const Duration(milliseconds: 400),
                        curve: Curves.easeOutBack,
                        builder: (context, v, _) => LinearProgressIndicator(value: v.clamp(0.0, 1.0), minHeight: 12, color: const Color(0xFF58CC02), backgroundColor: const Color(0xFFF1F3F5)),
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(
                height: 52,
                child: Center(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 260),
                    transitionBuilder: (child, a) => ScaleTransition(scale: CurvedAnimation(parent: a, curve: Curves.elasticOut), child: child),
                    child: _combo >= 2 && !done
                        ? Container(
                            key: ValueKey(_combo),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                            decoration: BoxDecoration(color: const Color(0xFF58CC02), borderRadius: BorderRadius.circular(99)),
                            child: Text('$_combo 콤보!', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                          )
                        : const SizedBox.shrink(),
                  ),
                ),
              ),
              if (!done)
                AnimatedBuilder(
                  animation: _shake,
                  builder: (context, child) => Transform.translate(
                    offset: Offset(math.sin(_shake.value * math.pi * 6) * 14 * (1 - _shake.value), 0),
                    child: child,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('알맞은 말을 고르세요', style: TextStyle(color: Colors.black.withValues(alpha: 0.4), fontWeight: FontWeight.w700)),
                      const SizedBox(height: 4),
                      Text(_quiz[_k].$1, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 24),
                      for (var j = 0; j < 3; j++)
                        Semantics(
                          button: true,
                          child: GestureDetector(
                            onTap: () => _answer(j),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 180),
                              height: 56,
                              margin: const EdgeInsets.only(bottom: 10),
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                color: _hit == j ? const Color(0xFFD7FFB8) : (_miss == j ? const Color(0xFFFFDFE0) : Colors.white),
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(color: _hit == j ? const Color(0xFF58CC02) : (_miss == j ? const Color(0xFFFF4B4B) : const Color(0xFFE5E5E5)), width: 2),
                              ),
                              child: Text(_quiz[_k].$2[j], style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                            ),
                          ),
                        ),
                    ],
                  ),
                )
              else ...[
                const SizedBox(height: 12),
                const Icon(Icons.local_fire_department_rounded, size: 96, color: Color(0xFFFF6B00)),
                const Text('13일 연속 학습!', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('오늘 공부를 마쳤어요', textAlign: TextAlign.center, style: TextStyle(color: Colors.black.withValues(alpha: 0.5))),
                const SizedBox(height: 24),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: const Color(0xFF58CC02), minimumSize: const Size.fromHeight(52)),
                  onPressed: () => setState(() {
                    _k = 0;
                    _combo = 0;
                  }),
                  child: const Text('한 번 더', style: TextStyle(fontWeight: FontWeight.w800)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
`,
      "SingleTickerProviderStateMixin",
    ),
  );

/* ───────────── 기부: 누를 때마다 게이지가 차고, 다 차면 축하 ───────────── */

const donate = () =>
  frame(
    ["progress-ring", "rolling-counter", "confetti-burst"],
    [],
    stateful(`  final _confetti = GlobalKey<ConfettiBurstState>();
  static const _goal = 10;
  int _mine = 0;
  int _all = 8412300;

  void _tap() {
    if (_mine >= _goal) return;
    setState(() {
      _mine++;
      _all += 100;
    });
    if (_mine >= _goal) {
      _confetti.currentState?.burst(); // 터질 때 heavyImpact 가 함께 울린다
    } else {
      HapticFeedback.lightImpact();
    }
  }

  @override
  Widget build(BuildContext context) {
    final full = _mine >= _goal;
    final muted = TextStyle(color: Colors.black.withValues(alpha: 0.5));
    return ConfettiBurst(
      key: _confetti,
      child: ColoredBox(
        color: const Color(0xFFF3FBF5),
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
            child: Column(
              children: [
                Container(
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(
                        height: 130,
                        width: double.infinity,
                        child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF8CE99A), Color(0xFF2B8A3E)], begin: Alignment(-0.25, -1.66), end: Alignment(0.25, 1.66)))),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('산불 난 숲에 나무 심기', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 4),
                            Wrap(
                              crossAxisAlignment: WrapCrossAlignment.center,
                              children: [
                                Text('모인 돈 ', style: muted),
                                RollingCounter(value: _all, suffix: '원', style: muted),
                                Text(' · 목표 1,000만 원', style: muted),
                              ],
                            ),
                            const SizedBox(height: 8),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(4),
                              child: LinearProgressIndicator(value: _all / 10000000, minHeight: 8, color: const Color(0xFF2B8A3E), backgroundColor: Colors.black12),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 28),
                Semantics(
                  button: true,
                  label: '눌러서 100원 기부, $_mine/$_goal',
                  excludeSemantics: true,
                  onTap: _tap,
                  child: GestureDetector(
                    onTap: _tap,
                    child: ProgressRing(
                      progress: _mine / _goal,
                      semanticLabel: '$_mine/$_goal',
                      size: 200,
                      strokeWidth: 16,
                      color: const Color(0xFF40C057),
                      spring: kSpring,
                      child: TweenAnimationBuilder<double>(
                        key: ValueKey(_mine),
                        tween: Tween(begin: 0.85, end: 1),
                        duration: const Duration(milliseconds: 400),
                        curve: Curves.elasticOut,
                        builder: (context, s, child) => Transform.scale(scale: s, child: child),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(full ? '🌳' : '🌱', style: const TextStyle(fontSize: 44, height: 1.3)),
                            Text(full ? '한 그루 심었어요!' : '눌러서 100원', style: const TextStyle(fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(full ? '내일 또 와서 심어 주세요' : '\${_goal - _mine}번 더 누르면 나무 한 그루', style: muted),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 그림·글쓰기: 두 손가락으로 톡 치면 되돌리기, 벌리면 확대 ───────────── */

const draw = () =>
  frame(
    ["undo-snackbar"],
    [],
    stateful(`  static final _round = IconButton.styleFrom(backgroundColor: Colors.white, elevation: 2, shadowColor: Colors.black38);
  static const _inks = [Color(0xFF191F28), Color(0xFFE03131), Color(0xFF1C7ED6), Color(0xFF2F9E44), Color(0xFFF59F00)];
  final _undo = UndoSnackbarController();
  final List<_FStroke> _lines = [
    _FStroke(const Color(0xFF1C7ED6), 6, const [Offset(60, 120), Offset(71, 111), Offset(83, 105), Offset(96, 103), Offset(108, 103), Offset(121, 105), Offset(135, 109), Offset(149, 114), Offset(162, 119), Offset(177, 124), Offset(191, 128), Offset(206, 131), Offset(220, 133), Offset(235, 132), Offset(250, 128), Offset(265, 121), Offset(280, 110)]),
    _FStroke(const Color(0xFFF59F00), 10, const [Offset(90, 260), Offset(103, 251), Offset(117, 244), Offset(130, 238), Offset(143, 234), Offset(157, 233), Offset(170, 232), Offset(183, 234), Offset(197, 238), Offset(210, 243), Offset(223, 250), Offset(237, 259), Offset(250, 270)]),
  ];
  final List<_FStroke> _gone = [];
  int _ink = 0;
  double _width = 6;
  double _scale = 1;
  double _startScale = 1;
  int _fingers = 0;
  bool _moved = false;
  bool _multi = false; // 이번 손짓에 두 손가락이 닿았다: 다 뗄 때까지 그리지 않는다
  _FStroke? _live; // 지금 그리는 획
  Duration _downAt = Duration.zero;

  @override
  void dispose() {
    _undo.dispose();
    super.dispose();
  }

  void _back() {
    if (_lines.isEmpty) return;
    HapticFeedback.mediumImpact();
    final last = _lines.removeLast();
    setState(() => _gone.add(last));
    _undo.show('한 획 되돌렸어요', onUndo: () {
      setState(() {
        _gone.remove(last);
        _lines.add(last);
      });
    });
  }

  void _redo() {
    if (_gone.isEmpty) return;
    HapticFeedback.lightImpact();
    setState(() => _lines.add(_gone.removeLast()));
  }

  @override
  Widget build(BuildContext context) {
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: const Color(0xFFF8F9FA),
        child: SafeArea(
          bottom: false,
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
                child: Row(
                  children: [
                    for (var j = 0; j < _inks.length; j++)
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: Semantics(
                          button: true,
                          selected: _ink == j,
                          label: '색 \${j + 1}',
                          child: GestureDetector(
                            onTap: () {
                              HapticFeedback.selectionClick();
                              setState(() => _ink = j);
                            },
                            child: AnimatedScale(
                              scale: _ink == j ? 1.15 : 1,
                              duration: const Duration(milliseconds: 200),
                              child: Container(
                                width: 30,
                                height: 30,
                                decoration: BoxDecoration(
                                  color: _inks[j],
                                  shape: BoxShape.circle,
                                  border: Border.all(color: _ink == j ? Colors.white : Colors.transparent, width: 3),
                                  boxShadow: _ink == j ? [BoxShadow(color: _inks[j], spreadRadius: 2)] : null,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    const Spacer(),
                    for (final w in const [3.0, 6.0, 12.0])
                      IconButton(
                        tooltip: '굵기 \${w.round()}',
                        isSelected: _width == w,
                        onPressed: () => setState(() => _width = w),
                        icon: Container(width: w + 2, height: w + 2, decoration: const BoxDecoration(color: Colors.black87, shape: BoxShape.circle)),
                      ),
                  ],
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Semantics(
                    label: '그림판. 두 손가락으로 톡 치면 되돌리기',
                    child: Container(
                      clipBehavior: Clip.antiAlias,
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
                      child: Listener(
                        onPointerDown: (e) {
                          _fingers++;
                          if (_fingers == 1) {
                            _moved = false;
                            _multi = false;
                            _live = null;
                            _downAt = e.timeStamp;
                            return;
                          }
                          // 두 번째 손가락: 그리던 점을 지운다
                          _multi = true;
                          if (_live != null) setState(() => _lines.remove(_live));
                          _live = null;
                        },
                        onPointerUp: (e) {
                          // 두 손가락으로 짧게 톡: 되돌리기
                          if (_fingers == 2 && !_moved && e.timeStamp - _downAt < const Duration(milliseconds: 300)) _back();
                          _fingers = (_fingers - 1).clamp(0, 10);
                        },
                        onPointerCancel: (_) => _fingers = (_fingers - 1).clamp(0, 10),
                        child: GestureDetector(
                          onScaleStart: (d) {
                            _startScale = _scale;
                            if (d.pointerCount == 1 && !_multi) {
                              final s = _FStroke(_inks[_ink], _width, [d.localFocalPoint / _scale]);
                              _live = s;
                              setState(() => _lines.add(s));
                            }
                          },
                          onScaleUpdate: (d) {
                            if (d.focalPointDelta.distance > 1 || (d.scale - 1).abs() > 0.05) _moved = true;
                            if (d.pointerCount >= 2) {
                              setState(() => _scale = (_startScale * d.scale).clamp(1.0, 3.0));
                            } else if (_live != null) {
                              setState(() => _live!.points.add(d.localFocalPoint / _scale));
                            }
                          },
                          child: Stack(
                            children: [
                              Positioned.fill(child: CustomPaint(painter: _FInk(_lines, _scale))),
                              if (_scale > 1)
                                Positioned(
                                  right: 8,
                                  top: 8,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(99)),
                                    child: Text('\${_scale.toStringAsFixed(1)}×', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 8, 8),
                child: Row(
                  children: [
                    Expanded(child: Text('두 손가락으로 톡 → 되돌리기 · 벌리면 확대', style: TextStyle(fontSize: 12, color: Colors.black.withValues(alpha: 0.4)))),
                    IconButton(tooltip: '되돌리기', onPressed: _back, style: _round, icon: const Text('↶', style: TextStyle(fontSize: 18))),
                    IconButton(tooltip: '다시 하기', onPressed: _redo, style: _round, icon: const Text('↷', style: TextStyle(fontSize: 18))),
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

class _FStroke {
  _FStroke(this.color, this.width, List<Offset> points) : points = [...points];
  final Color color;
  final double width;
  final List<Offset> points;
}

class _FInk extends CustomPainter {
  _FInk(this.lines, this.scale);
  final List<_FStroke> lines;
  final double scale;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(scale);
    for (final l in lines) {
      final paint = Paint()
        ..color = l.color
        ..strokeWidth = l.width
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
      final path = Path()..moveTo(l.points[0].dx, l.points[0].dy);
      for (final p in l.points.skip(1)) {
        path.lineTo(p.dx, p.dy);
      }
      if (l.points.length == 1) path.lineTo(l.points[0].dx + 0.1, l.points[0].dy);
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(_FInk oldDelegate) => true;
}
`),
  );

/* ───────────── 날씨: 시간 곡선을 훑으면 하늘이 그 시간으로 바뀐다 ───────────── */

const weather = () =>
  frame(
    ["scrubbing-chart", "rubber-band-refresh"],
    [],
    stateful(`  static const _temps = <double>[2, 1, 0, 1, 4, 7, 9, 10, 8, 6, 4, 3, 2];
  int _at = 6;
  String _upd = '10분 전';

  int get _h => _at * 2;

  List<Color> get _sky {
    final h = _h;
    if (h < 5) return const [Color(0xFF0B1026), Color(0xFF1B2A4E)];
    if (h < 7) return const [Color(0xFFF59F00), Color(0xFF5C7CFA)];
    if (h < 17) return const [Color(0xFF4A90D9), Color(0xFFA5D8FF)];
    if (h < 19) return const [Color(0xFFF76707), Color(0xFF7048E8)];
    return const [Color(0xFF141B3D), Color(0xFF2C2F6B)];
  }

  IconData get _icon {
    final h = _h;
    if (h < 6 || h >= 19) return Icons.nightlight_round;
    if (h < 9) return Icons.wb_twilight_rounded;
    if (h < 15) return Icons.wb_sunny_rounded;
    return Icons.cloud_rounded;
  }

  @override
  Widget build(BuildContext context) {
    final t = _temps[_at].round();
    const white = TextStyle(color: Colors.white);
    final glass = BoxDecoration(color: Colors.white.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(20));
    return AnimatedContainer(
      duration: const Duration(milliseconds: 500),
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: _sky)),
      child: SafeArea(
        bottom: false,
        child: RubberBandRefresh(
          color: Colors.white,
          onRefresh: () async {
            await Future<void>.delayed(const Duration(milliseconds: 800));
            if (mounted) setState(() => _upd = '방금');
          },
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
            children: [
              const Text('우리 동네', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w600)),
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 220),
                transitionBuilder: (child, a) => ScaleTransition(scale: Tween(begin: 0.8, end: 1.0).animate(a), child: FadeTransition(opacity: a, child: child)),
                child: Text('$t°', key: ValueKey(_at), textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 88, fontWeight: FontWeight.w200, height: 1.1)),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(_icon, color: Colors.white, size: 18),
                  const SizedBox(width: 6),
                  Text('$_h시 · 최고 10° 최저 0°', style: white.copyWith(fontSize: 16)),
                ],
              ),
              Text('업데이트 $_upd · 아래로 당기면 새로 받아요', textAlign: TextAlign.center, style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 12)),
              const SizedBox(height: 28),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: glass,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('시간별 · 곡선을 훑어 보세요', style: TextStyle(color: Colors.white.withValues(alpha: 0.85), fontSize: 13, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 8),
                    ScrubbingChart(
                      semanticLabel: '시간별 기온',
                      height: 110,
                      color: Colors.white,
                      format: (v) => '\${v.round()}°',
                      points: [for (var j = 0; j < _temps.length; j++) ChartPoint('\${j * 2}시', _temps[j])],
                      // 점마다 울리는 진동은 차트가 낸다. 여기서는 하늘만 바꾼다
                      onScrub: (i) {
                        if (i != null && i != _at) setState(() => _at = i);
                      },
                    ),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        for (var x = 0; x <= 24; x += 4) Text('\$x시', style: const TextStyle(color: Colors.white70, fontSize: 11)),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 1.9,
                children: [
                  for (final kv in [('체감', '\${t - 3}°'), ('습도', '48%'), ('바람', '3m/s'), ('미세먼지', '좋음')])
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: glass,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(kv.$1, style: TextStyle(color: Colors.white.withValues(alpha: 0.75), fontSize: 12)),
                          Text(kv.$2, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w600)),
                        ],
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 예약·집안일: 고르기 → 날짜 칩·시간 칩 → 확정 → 진행 ───────────── */

const dList = (xs: readonly string[]) => `[${xs.map((x) => `'${x}'`).join(", ")}]`;

const booking = (name: string) => {
  const c = bookFrame(name);
  return frame(
    ["wheel-picker", "live-tracker"],
    [ASYNC],
    stateful(`  static const _color = Color(0xFF${c.color.slice(1)});
  static const _services = [${c.services.map(([n, d]) => `('${n}', '${d}')`).join(", ")}];
  static const _wheel = ${dList(c.wheelItems)};
  static const _steps = ${dList(c.steps)};
  static const _times = ['10:00', '11:00', '13:00', '14:30', '16:00', '17:30'];
  static const _week = ['목', '금', '토', '일', '월', '화', '수'];
  final List<Timer> _timers = [];
  int? _svc;
  int? _date;
  String? _time;
  int _pick = 0;
  int _step = -1;

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    super.dispose();
  }

  bool _open(String t) => _date != null && (_date! + t.length + int.parse(t.substring(0, 2))) % 3 != 0;

  void _confirm() {
    HapticFeedback.heavyImpact();
    setState(() => _step = 0);
    for (final s in [1, 2]) {
      _timers.add(Timer(Duration(milliseconds: 1800 * s), () {
        HapticFeedback.lightImpact();
        if (mounted) setState(() => _step = s);
      }));
    }
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: AnimatedSwitcher(duration: const Duration(milliseconds: 300), child: _step >= 0 ? _done() : _form()),
      ),
    );
  }

  Widget _done() {
    return Padding(
      key: const ValueKey('done'),
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(milliseconds: 600),
              curve: Curves.elasticOut,
              builder: (context, s, child) => Transform.scale(scale: s, child: child),
              child: const CircleAvatar(radius: 40, backgroundColor: _color, child: Icon(Icons.check_rounded, color: Colors.white, size: 40)),
            ),
          ),
          const SizedBox(height: 16),
          const Text('예약했어요', textAlign: TextAlign.center, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('12월 $_date일 $_time · \${_services[_svc!].\$1} · \${_wheel[_pick]}', textAlign: TextAlign.center, style: TextStyle(color: Colors.black.withValues(alpha: 0.55))),
          const SizedBox(height: 32),
          LiveTracker(steps: _steps, current: _step, color: _color, spring: kSpring),
          const Spacer(),
          TextButton(
            style: TextButton.styleFrom(backgroundColor: const Color(0xFFF2F4F6), minimumSize: const Size.fromHeight(48)),
            onPressed: () => setState(() {
              _step = -1;
              _svc = null;
              _date = null;
              _time = null;
            }),
            child: const Text('새로 예약하기', style: TextStyle(color: Colors.black54, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }

  Widget _form() {
    final stage = _svc == null ? 0 : (_time == null ? 1 : 2);
    const h = TextStyle(fontSize: 15, fontWeight: FontWeight.w700);
    return Column(
      key: const ValueKey('form'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('${c.title}', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Row(
                children: [
                  for (var j = 0; j < 3; j++)
                    Expanded(
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 250),
                        height: 6,
                        margin: EdgeInsets.only(right: j < 2 ? 4 : 0),
                        decoration: BoxDecoration(color: j <= stage ? _color : const Color(0xFFE9ECEF), borderRadius: BorderRadius.circular(3)),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
            children: [
              const Text('무엇을 할까요?', style: h),
              const SizedBox(height: 8),
              for (var j = 0; j < _services.length; j++)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Semantics(
                    button: true,
                    selected: _svc == j,
                    child: GestureDetector(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        setState(() => _svc = j);
                      },
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: _svc == j ? _color : Colors.black12, width: 2)),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(_services[j].\$1, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                                  Text(_services[j].\$2, style: TextStyle(fontSize: 13, color: Colors.black.withValues(alpha: 0.5))),
                                ],
                              ),
                            ),
                            AnimatedScale(
                              scale: _svc == j ? 1.15 : 1,
                              duration: const Duration(milliseconds: 300),
                              curve: Curves.elasticOut,
                              child: CircleAvatar(radius: 12, backgroundColor: _svc == j ? _color : const Color(0xFFE9ECEF), child: const Icon(Icons.check, size: 14, color: Colors.white)),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              if (_svc != null) ...[
                const SizedBox(height: 16),
                const Text('${c.wheelLabel}', style: h),
                WheelPicker(columns: const [_wheel], labels: const ['${c.wheelLabel}'], visible: 3, spring: kSpring, onChanged: (v) => setState(() => _pick = v.first)),
                const SizedBox(height: 16),
                const Text('날짜', style: h),
                const SizedBox(height: 8),
                SizedBox(
                  height: 64,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: 10,
                    separatorBuilder: (context, i) => const SizedBox(width: 8),
                    itemBuilder: (context, j) {
                      final d = 18 + j;
                      final full = j == 2;
                      final on = _date == d;
                      return Opacity(
                        opacity: full ? 0.3 : 1,
                        child: GestureDetector(
                          onTap: full
                              ? null
                              : () {
                                  HapticFeedback.selectionClick();
                                  setState(() {
                                    _date = d;
                                    _time = null;
                                  });
                                },
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            width: 52,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: on ? _color : const Color(0xFFF1F3F5), borderRadius: BorderRadius.circular(14)),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(_week[j % 7], style: TextStyle(fontSize: 11, color: on ? Colors.white70 : Colors.black45)),
                                Text('$d', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: on ? Colors.white : Colors.black87)),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
                if (_date != null) ...[
                  const SizedBox(height: 16),
                  const Text('시간', style: h),
                  const SizedBox(height: 8),
                  GridView.count(
                    crossAxisCount: 3,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 8,
                    crossAxisSpacing: 8,
                    childAspectRatio: 2.4,
                    children: [
                      for (final t in _times)
                        OutlinedButton(
                          onPressed: _open(t)
                              ? () {
                                  HapticFeedback.lightImpact();
                                  setState(() => _time = t);
                                }
                              : null,
                          style: OutlinedButton.styleFrom(
                            foregroundColor: _time == t ? _color : Colors.black87,
                            backgroundColor: _time == t ? _color.withValues(alpha: 0.08) : Colors.white,
                            side: BorderSide(color: _time == t ? _color : Colors.black12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          child: Text(t, style: TextStyle(fontWeight: FontWeight.w600, decoration: _open(t) ? null : TextDecoration.lineThrough)),
                        ),
                    ],
                  ),
                ],
              ],
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: FilledButton(
            style: FilledButton.styleFrom(backgroundColor: _color, disabledBackgroundColor: const Color(0xFFD1D6DB), minimumSize: const Size.fromHeight(56), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
            onPressed: _time == null ? null : _confirm,
            child: Text(_time == null ? '날짜와 시간을 골라 주세요' : '12월 $_date일 $_time 예약하기', style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
          ),
        ),
      ],
    );
  }
}
`),
  );
};

/* ───────────── 일정: 블록을 끌어 시간 옮기기(15분씩), 길게 누르면 메뉴, 달 ↔ 주 ───────────── */

const calendar = () =>
  frame(
    ["undo-snackbar"],
    [],
    stateful(`  static const _hour = 52.0;
  static const _from = 8 * 60;
  final _undo = UndoSnackbarController();
  final List<_FEv> _evs = [
    _FEv(1, '팀 회의', 9 * 60 + 30, 60, const Color(0xFF4263EB)),
    _FEv(2, '점심 약속', 12 * 60, 90, const Color(0xFFF76707)),
    _FEv(3, '치과', 15 * 60 + 15, 45, const Color(0xFF0CA678)),
  ];
  bool _month = true;
  int _day = 18;
  int? _drag; // 끌고 있는 블록
  double _dy = 0;
  int? _menu;

  @override
  void dispose() {
    _undo.dispose();
    super.dispose();
  }

  int _snap(double px) => (px / _hour * 60 / 15).round() * 15 + _from;
  String _hm(int m) => '\${m ~/ 60}:\${(m % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    const first = 2; // 이달 1일의 요일
    final days = [for (var j = 0; j < 35; j++) j - first + 1];
    final week = (_day + first - 1) ~/ 7;
    final shown = _month ? days : days.sublist(week * 7, week * 7 + 7);
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: Colors.white,
        child: SafeArea(
          bottom: false,
          child: Stack(
            children: [
              Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
                    child: Row(
                      children: [
                        const Text('12월', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                        const Spacer(),
                        Container(
                          padding: const EdgeInsets.all(4),
                          decoration: BoxDecoration(color: const Color(0xFFF1F3F5), borderRadius: BorderRadius.circular(99)),
                          child: Row(
                            children: [
                              for (final m in const [true, false])
                                Semantics(
                                  button: true,
                                  selected: _month == m,
                                  child: GestureDetector(
                                    onTap: () {
                                      HapticFeedback.selectionClick();
                                      setState(() => _month = m);
                                    },
                                    child: AnimatedContainer(
                                      duration: const Duration(milliseconds: 200),
                                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                                      decoration: BoxDecoration(color: _month == m ? const Color(0xFF191F28) : const Color(0x00F1F3F5), borderRadius: BorderRadius.circular(99)),
                                      child: Text(m ? '달' : '주', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: _month == m ? Colors.white : Colors.black54)),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      for (final d in const ['일', '월', '화', '수', '목', '금', '토'])
                        Expanded(child: Text(d, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.black38))),
                    ],
                  ),
                  AnimatedSize(
                    duration: const Duration(milliseconds: 320),
                    curve: Curves.easeOutCubic,
                    child: GridView.count(
                      crossAxisCount: 7,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                      childAspectRatio: 1.25,
                      children: [
                        for (final d in shown)
                          d < 1 || d > 31
                              ? const SizedBox.shrink()
                              : GestureDetector(
                                  onTap: () {
                                    HapticFeedback.selectionClick();
                                    setState(() => _day = d);
                                  },
                                  child: Center(
                                    child: AnimatedContainer(
                                      duration: const Duration(milliseconds: 200),
                                      width: 34,
                                      height: 34,
                                      alignment: Alignment.center,
                                      decoration: BoxDecoration(color: d == _day ? const Color(0xFF191F28) : Colors.transparent, shape: BoxShape.circle),
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text('$d', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: d == _day ? Colors.white : Colors.black87)),
                                          if (const [5, 12, 18, 24].contains(d) && d != _day)
                                            Container(width: 4, height: 4, decoration: const BoxDecoration(color: Color(0xFF4263EB), shape: BoxShape.circle)),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                      ],
                    ),
                  ),
                  const Divider(height: 1),
                  Expanded(
                    child: SingleChildScrollView(
                      physics: _drag == null ? null : const NeverScrollableScrollPhysics(),
                      child: SizedBox(
                        height: 12 * _hour + 12,
                        child: Stack(
                          children: [
                            for (var j = 0; j < 13; j++)
                              Positioned(
                                top: j * _hour,
                                left: 8,
                                right: 8,
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    SizedBox(width: 36, child: Transform.translate(offset: const Offset(0, -7), child: Text('\${j + 8}시', textAlign: TextAlign.right, style: const TextStyle(fontSize: 11, color: Colors.black38)))),
                                    const SizedBox(width: 8),
                                    const Expanded(child: Divider(height: 1, color: Color(0x0F000000))),
                                  ],
                                ),
                              ),
                            for (final ev in _evs) _block(ev),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              if (_menu != null) _menuSheet(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _block(_FEv ev) {
    final dragging = _drag == ev.id;
    final top = dragging ? _dy : (ev.start - _from) / 60 * _hour;
    final shown = dragging ? _snap(_dy) : ev.start;
    return AnimatedPositioned(
      key: ValueKey(ev.id),
      duration: dragging ? Duration.zero : const Duration(milliseconds: 260),
      curve: Curves.easeOutBack,
      top: top,
      left: 52,
      right: 8,
      height: ev.len / 60 * _hour - 3,
      child: Semantics(
        label: '\${ev.title} \${_hm(ev.start)}부터, 길게 눌러 끌면 시간 옮기기',
        child: GestureDetector(
          onLongPress: () {
            HapticFeedback.mediumImpact();
            setState(() => _menu = ev.id);
          },
          onVerticalDragStart: (_) {
            HapticFeedback.lightImpact();
            setState(() {
              _drag = ev.id;
              _dy = (ev.start - _from) / 60 * _hour;
            });
          },
          onVerticalDragUpdate: (d) {
            final before = _snap(_dy);
            setState(() => _dy = (_dy + d.delta.dy).clamp(0.0, 12 * _hour - ev.len / 60 * _hour));
            if (_snap(_dy) != before) HapticFeedback.selectionClick(); // 15분 눈금마다 딸깍
          },
          onVerticalDragEnd: (_) => setState(() {
            ev.start = _snap(_dy);
            _drag = null;
          }),
          child: AnimatedScale(
            scale: dragging ? 1.03 : 1,
            duration: const Duration(milliseconds: 150),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              clipBehavior: Clip.hardEdge,
              decoration: BoxDecoration(
                color: ev.color,
                borderRadius: BorderRadius.circular(10),
                boxShadow: dragging ? const [BoxShadow(color: Color(0x40000000), blurRadius: 24, offset: Offset(0, 10))] : null,
              ),
              // 짧은 일정은 둘째 줄이 잘린다(넘쳐 그려지지 않게)
              child: OverflowBox(
                alignment: Alignment.topLeft,
                maxHeight: double.infinity,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(ev.title, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
                    Text('\${_hm(shown)} – \${_hm(shown + ev.len)}', style: const TextStyle(color: Colors.white70, fontSize: 11)),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _menuSheet() {
    final ev = _evs.firstWhere((x) => x.id == _menu);
    void close() => setState(() => _menu = null);
    return Positioned.fill(
      child: GestureDetector(
        onTap: close,
        child: ColoredBox(
          color: Colors.black26,
          child: Center(
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0.85, end: 1),
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOutBack,
              builder: (context, s, child) => Transform.scale(scale: s, child: child),
              child: Container(
                width: 260,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final a in ['하루 뒤로', '복제', '삭제'])
                      ListTile(
                        title: Text(a, style: TextStyle(fontWeight: FontWeight.w600, color: a == '삭제' ? const Color(0xFFE03131) : null)),
                        onTap: () {
                          HapticFeedback.lightImpact();
                          if (a == '복제') {
                            setState(() => _evs.add(_FEv(_evs.map((x) => x.id).reduce((p, q) => p > q ? p : q) + 1, ev.title, ev.start + 120, ev.len, ev.color)));
                          } else if (a == '삭제') {
                            setState(() => _evs.remove(ev));
                            _undo.show('\${ev.title} 지웠어요', onUndo: () => setState(() => _evs.add(ev)));
                          }
                          close();
                        },
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _FEv {
  _FEv(this.id, this.title, this.start, this.len, this.color);
  final int id;
  final String title;
  int start;
  final int len;
  final Color color;
}
`),
  );

/* ───────────── 할 일: 통통 튀는 체크와 취소선, 밀어서 내일·삭제, 되돌리기 ───────────── */

const todo = () =>
  frame(
    ["swipe-action-row", "undo-snackbar"],
    [],
    stateful(`  final _undo = UndoSnackbarController();
  final _text = TextEditingController();
  final List<_FTodo> _list = [
    _FTodo(1, '장보기 목록 정리', '집'),
    _FTodo(2, '보고서 초안 보내기', '일'),
    _FTodo(3, '운동 30분', '나', done: true),
    _FTodo(4, '엄마한테 전화', '나'),
    _FTodo(5, '택배 반품 접수', '집'),
  ];
  int _next = 10;

  @override
  void dispose() {
    _undo.dispose();
    _text.dispose();
    super.dispose();
  }

  void _remove(_FTodo x, String why) {
    final at = _list.indexOf(x);
    setState(() => _list.remove(x));
    _undo.show('\${x.title} $why', onUndo: () => setState(() => _list.insert(at.clamp(0, _list.length), x)));
  }

  @override
  Widget build(BuildContext context) {
    final left = _list.where((x) => !x.done).length;
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: Colors.white,
        child: SafeArea(
          bottom: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('오늘', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                    Text(left > 0 ? '$left개 남았어요' : '다 끝냈어요', style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.45))),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _text,
                      textInputAction: TextInputAction.done,
                      decoration: InputDecoration(
                        hintText: '할 일 추가',
                        hintStyle: const TextStyle(color: Colors.black38),
                        filled: true,
                        fillColor: const Color(0xFFF1F3F5),
                        isDense: true,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                      ),
                      onSubmitted: (v) {
                        if (v.trim().isEmpty) return;
                        HapticFeedback.lightImpact();
                        setState(() => _list.insert(0, _FTodo(_next++, v.trim(), '나')));
                        _text.clear();
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.only(bottom: 80),
                  children: [
                    for (final x in _list)
                      SwipeActionRow(
                        key: ValueKey(x.id),
                        backgroundColor: Colors.white,
                        actions: [
                          SwipeAction(label: '내일', icon: Icons.arrow_forward_rounded, color: const Color(0xFFF59F00), onTap: () => _remove(x, '내일로 미뤘어요')),
                          SwipeAction(label: '삭제', icon: Icons.close_rounded, color: const Color(0xFFF03E3E), onTap: () => _remove(x, '지웠어요')),
                        ],
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                          child: Row(
                            children: [
                              _FCheck(
                                done: x.done,
                                label: x.title,
                                onTap: () {
                                  x.done ? HapticFeedback.selectionClick() : HapticFeedback.mediumImpact();
                                  setState(() => x.done = !x.done);
                                },
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: Stack(
                                    children: [
                                      Text(x.title, style: TextStyle(fontSize: 16, color: x.done ? Colors.black38 : Colors.black87)),
                                      // 취소선이 글자 폭만큼 왼쪽에서 오른쪽으로 그어진다
                                      Positioned.fill(
                                        child: Align(
                                          alignment: Alignment.centerLeft,
                                          child: TweenAnimationBuilder<double>(
                                            tween: Tween(end: x.done ? 1 : 0),
                                            duration: const Duration(milliseconds: 250),
                                            builder: (context, w, _) => FractionallySizedBox(widthFactor: w, child: Container(height: 2, color: Colors.black26)),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(color: const Color(0xFFF1F3F5), borderRadius: BorderRadius.circular(99)),
                                child: Text(x.tag, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.black45)),
                              ),
                            ],
                          ),
                        ),
                      ),
                    const SizedBox(height: 12),
                    const Text('왼쪽으로 밀면 내일로 미루거나 지워요', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black26)),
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

class _FTodo {
  _FTodo(this.id, this.title, this.tag, {this.done = false});
  final int id;
  final String title;
  final String tag;
  bool done;
}

/// 누르면 쏙 들어갔다가 통통 튀며 채워지는 체크
class _FCheck extends StatelessWidget {
  const _FCheck({required this.done, required this.label, required this.onTap});
  final bool done;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      checked: done,
      label: label,
      excludeSemantics: true,
      onTap: onTap,
      child: GestureDetector(
        onTap: onTap,
        child: TweenAnimationBuilder<double>(
          key: ValueKey(done),
          tween: Tween(begin: done ? 0.7 : 1, end: 1),
          duration: const Duration(milliseconds: 450),
          curve: Curves.elasticOut,
          builder: (context, s, child) => Transform.scale(scale: s, child: child),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: done ? const Color(0xFF4263EB) : Colors.white,
              shape: BoxShape.circle,
              border: Border.all(color: done ? const Color(0xFF4263EB) : const Color(0xFFCED4DA), width: 2),
            ),
            child: done ? const Icon(Icons.check_rounded, size: 16, color: Colors.white) : null,
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 일기: 기분을 고르면 배경이 그 색으로, 달력에 기분 색이 남는다 ───────────── */

const diary = () =>
  frame(
    ["streaming-text"],
    [],
    stateful(`  static const _moods = [
    ('😄', '아주 좋음', Color(0xFFFFE066)),
    ('🙂', '좋음', Color(0xFFB2F2BB)),
    ('😐', '보통', Color(0xFFDEE2E6)),
    ('😢', '슬픔', Color(0xFFA5D8FF)),
    ('😠', '화남', Color(0xFFFFA8A8)),
  ];
  static const _past = {2: 1, 3: 0, 5: 2, 6: 1, 8: 3, 9: 1, 11: 0, 12: 0, 14: 4, 15: 2, 16: 1, 17: 0};
  final _text = TextEditingController();
  int? _mood;
  bool _saved = false;

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bg = _mood == null ? Colors.white : _moods[_mood!].\$3;
    final card = BoxDecoration(color: Colors.white.withValues(alpha: 0.8), borderRadius: BorderRadius.circular(16));
    return AnimatedContainer(
      duration: const Duration(milliseconds: 600),
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: const [0, 0.7], colors: [bg, Colors.white])),
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
          children: [
            Text('12월 18일 목요일', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: Colors.black.withValues(alpha: 0.45))),
            const Text('오늘 기분은 어땠어요?', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                for (var j = 0; j < _moods.length; j++)
                  Semantics(
                    button: true,
                    selected: _mood == j,
                    label: _moods[j].\$2,
                    excludeSemantics: true,
                    child: GestureDetector(
                      onTap: () {
                        HapticFeedback.selectionClick();
                        setState(() => _mood = j);
                      },
                      child: AnimatedScale(
                        scale: _mood == j ? 1.18 : (_mood == null ? 1 : 0.9),
                        duration: const Duration(milliseconds: 350),
                        curve: Curves.easeOutBack,
                        child: AnimatedOpacity(
                          opacity: _mood == null || _mood == j ? 1 : 0.45,
                          duration: const Duration(milliseconds: 200),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            width: 56,
                            height: 56,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: _mood == j ? Colors.white : Colors.transparent, shape: BoxShape.circle),
                            child: Text(_moods[j].\$1, style: const TextStyle(fontSize: 30)),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 20),
            TextField(
              controller: _text,
              maxLines: 4,
              decoration: InputDecoration(
                hintText: '오늘 있었던 일을 한 줄만 적어 봐요',
                hintStyle: const TextStyle(color: Colors.black45),
                filled: true,
                fillColor: Colors.white.withValues(alpha: 0.8),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF191F28),
                disabledBackgroundColor: const Color(0x4D191F28),
                disabledForegroundColor: Colors.white,
                minimumSize: const Size.fromHeight(48),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              onPressed: _mood == null
                  ? null
                  : () {
                      HapticFeedback.mediumImpact();
                      setState(() => _saved = true);
                    },
              child: const Text('저장하기', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            ),
            if (_saved && _mood != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: card,
                child: StreamingText(
                  text: '\${_moods[_mood!].\$2} 하루를 기록했어요. 이번 주는 좋은 날이 4일이었어요. 내일도 오늘처럼 한 줄 남겨 봐요.',
                  charsPerSecond: 30,
                  style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.65)),
                ),
              ),
            ],
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: card,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('12월 기분', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.black45)),
                  const SizedBox(height: 8),
                  GridView.count(
                    crossAxisCount: 7,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 6,
                    crossAxisSpacing: 6,
                    children: [
                      for (var d = 1; d <= 21; d++)
                        Builder(builder: (context) {
                          final m = d == 18 && _saved ? _mood : _past[d];
                          return AnimatedContainer(
                            duration: const Duration(milliseconds: 400),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: m == null ? const Color(0xFFF1F3F5) : _moods[m].\$3, borderRadius: BorderRadius.circular(8)),
                            child: Text('$d', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                          );
                        }),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 카메라 찾기(식물·자동차·번역): 틀에 맞추고 찍으면 찾은 자리에서 결과가 올라온다 ───────────── */

const SCAN: Record<string, { title: string; hint: string; found: string; color: string }> = {
  식물: { title: "식물 찾기", hint: "잎이 틀 안에 들어오게 맞춰 주세요", found: "몬스테라 같아요", color: "40C057" },
  자동차: { title: "번호판 찾기", hint: "번호판을 틀에 맞춰 주세요", found: "번호판을 찾았어요", color: "4DABF7" },
  번역: { title: "카메라 번역 · 영어 → 한국어", hint: "글자를 틀 안에 맞춰 주세요", found: "4줄을 찾았어요", color: "FCC419" },
};

/** 찍는 대상(그림으로 그린 장면) */
const SCAN_SCENE: Record<string, string> = {
  식물: `DecoratedBox(
      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF3F4A3C), Color(0xFF1B2119)])),
      child: LayoutBuilder(
        builder: (context, c) => Stack(
          children: [
            for (final l in const [(0.30, 0.28, 70.0, -0.5), (0.52, 0.22, 80.0, 0.35), (0.40, 0.44, 90.0, -1.0), (0.58, 0.42, 70.0, 0.9)])
              Positioned(
                left: c.maxWidth * l.$1,
                top: c.maxHeight * l.$2,
                child: Transform.rotate(
                  angle: l.$4,
                  child: Container(
                    width: l.$3,
                    height: l.$3 * 1.1,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.only(topLeft: Radius.circular(l.$3), topRight: Radius.circular(l.$3), bottomRight: Radius.circular(l.$3)),
                      gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF4ADE80), Color(0xFF166534)]),
                    ),
                  ),
                ),
              ),
            Positioned(
              left: c.maxWidth * 0.35,
              width: c.maxWidth * 0.3,
              bottom: c.maxHeight * 0.12,
              height: c.maxHeight * 0.18,
              child: const DecoratedBox(decoration: BoxDecoration(color: Color(0xFF9A3412), borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)))),
            ),
          ],
        ),
      ),
    )`,
  자동차: `DecoratedBox(
      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF334155), Color(0xFF0F172A)])),
      child: LayoutBuilder(
        builder: (context, c) => Stack(
          alignment: Alignment.center,
          children: [
            Positioned(
              left: c.maxWidth * 0.1,
              right: c.maxWidth * 0.1,
              top: c.maxHeight * 0.3,
              height: c.maxHeight * 0.4,
              child: const DecoratedBox(decoration: BoxDecoration(color: Color(0xFFE2E8F0), borderRadius: BorderRadius.all(Radius.circular(28)))),
            ),
            for (final x in [0.16, 0.84])
              Positioned(
                left: c.maxWidth * x - 20,
                top: c.maxHeight * 0.36,
                child: const CircleAvatar(radius: 20, backgroundColor: Color(0xFFFDE68A)),
              ),
            Positioned(
              top: c.maxHeight * 0.52,
              child: Container(
                width: c.maxWidth * 0.48,
                height: c.maxHeight * 0.11,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(6), border: Border.all(width: 2)),
                child: const FittedBox(child: Text('12가 3456', style: TextStyle(color: Colors.black, fontSize: 20, fontWeight: FontWeight.w900, letterSpacing: 1.5))),
              ),
            ),
          ],
        ),
      ),
    )`,
  번역: `DecoratedBox(
      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF57534E), Color(0xFF1C1917)])),
      child: LayoutBuilder(
        builder: (context, c) => Transform.rotate(
          angle: -0.035,
          child: Stack(
            children: [
              Positioned(
                left: c.maxWidth * 0.16,
                right: c.maxWidth * 0.16,
                top: c.maxHeight * 0.22,
                height: c.maxHeight * 0.56,
                child: const DecoratedBox(decoration: BoxDecoration(color: Color(0xFFFAF7F0), borderRadius: BorderRadius.all(Radius.circular(8)), boxShadow: [BoxShadow(color: Colors.black45, blurRadius: 20)])),
              ),
              for (var j = 0; j < _lines.length; j++)
                Positioned(
                  left: c.maxWidth * 0.2,
                  right: c.maxWidth * 0.2,
                  top: c.maxHeight * _lines[j].$3,
                  child: Center(
                    child: AnimatedSwitcher(
                      duration: Duration(milliseconds: 250 + j * 120),
                      transitionBuilder: (child, a) => ScaleTransition(scale: Tween(begin: 0.8, end: 1.0).animate(a), child: FadeTransition(opacity: a, child: child)),
                      child: _phase == 2
                          ? Container(
                              key: const ValueKey('ko'),
                              padding: const EdgeInsets.symmetric(horizontal: 6),
                              decoration: BoxDecoration(color: const Color(0xFFFFF3BF), borderRadius: BorderRadius.circular(4)),
                              child: Text(_lines[j].$2, style: TextStyle(color: const Color(0xFF1C1917), fontSize: _lines[j].$4, fontWeight: FontWeight.w700)),
                            )
                          : Text(_lines[j].$1, key: const ValueKey('en'), style: TextStyle(color: const Color(0xFF292524), fontSize: _lines[j].$4, fontFamily: 'serif')),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    )`,
};

/** 찾은 뒤 올라오는 결과 카드 */
const SCAN_RESULT: Record<string, string> = {
  식물: `GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        setState(() => _open = !_open);
      },
      child: AnimatedSize(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Container(width: 56, height: 56, decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF4ADE80), Color(0xFF166534)]))),
                  const SizedBox(width: 12),
                  const Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('도감 카드 · 일치율 94%', style: TextStyle(fontSize: 12, color: Colors.black45)),
                        Text('몬스테라', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFF191F28))),
                      ],
                    ),
                  ),
                  Text(_open ? '접기' : '자세히', style: const TextStyle(color: Colors.black38)),
                ],
              ),
              if (_open) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    for (final c in const [(Icons.water_drop_rounded, '물', '주 1번'), (Icons.wb_sunny_rounded, '빛', '밝은 그늘'), (Icons.thermostat_rounded, '온도', '18~27°')])
                      Expanded(
                        child: Container(
                          margin: const EdgeInsets.symmetric(horizontal: 4),
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(color: const Color(0xFFF1F8F1), borderRadius: BorderRadius.circular(12)),
                          child: Column(
                            children: [
                              Icon(c.$1, color: const Color(0xFF2F9E44)),
                              Text(c.$2, style: const TextStyle(fontSize: 13, color: Colors.black45)),
                              Text(c.$3, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF191F28))),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    )`,
  자동차: `Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(8), border: Border.all(width: 2)),
                child: const Text('12가 3456', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: Colors.black)),
              ),
              const SizedBox(width: 12),
              const Expanded(child: Text('흰색 소형 SUV · 2021년식', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF191F28)))),
            ],
          ),
          const SizedBox(height: 8),
          ExpandableTile(
            spring: kSpring,
            title: const Text('정비 기록 3건 · 보험 만기 D-42', style: TextStyle(fontWeight: FontWeight.w700)),
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('2026.10 엔진오일 교체', style: TextStyle(fontSize: 13, color: Colors.black54)),
                Text('2026.06 타이어 앞 2개', style: TextStyle(fontSize: 13, color: Colors.black54)),
                Text('2025.12 정기 점검', style: TextStyle(fontSize: 13, color: Colors.black54)),
              ],
            ),
          ),
        ],
      ),
    )`,
  번역: `Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
      child: const Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('번역', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Colors.black38)),
          SizedBox(height: 4),
          StreamingText(
            text: '오늘의 추천 — 버섯 리소토, 연어 구이, 레몬 타르트. 리소토는 채식 메뉴예요.',
            charsPerSecond: 28,
            style: TextStyle(fontSize: 15, height: 1.6, color: Color(0xFF191F28)),
          ),
        ],
      ),
    )`,
};

const LINES_DART = `  static const _lines = [
    ("Today's Special", '오늘의 추천', 0.30, 22.0),
    ('Mushroom Risotto', '버섯 리소토', 0.44, 16.0),
    ('Grilled Salmon', '연어 구이', 0.54, 16.0),
    ('Lemon Tart', '레몬 타르트', 0.64, 16.0),
  ];
`;

const scan = (name: string) => {
  const k = name in SCAN ? name : "식물";
  const c = SCAN[k];
  const motions = ["scan-frame", ...(k === "자동차" ? ["expandable-tile"] : k === "번역" ? ["streaming-text"] : [])];
  return frame(
    motions,
    [ASYNC],
    stateful(`  static const _color = Color(0xFF${c.color});
${k === "번역" ? LINES_DART : ""}  Timer? _timer;
  int _phase = 0; // 0 맞추기 · 1 찾는 중 · 2 찾음
${k === "식물" ? "  bool _open = false;\n" : ""}
  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _shoot() {
    if (_phase == 2) {
      setState(() {
        _phase = 0;${k === "식물" ? "\n        _open = false;" : ""}
      });
      return;
    }
    if (_phase != 0) return;
    HapticFeedback.lightImpact();
    setState(() => _phase = 1);
    _timer = Timer(const Duration(milliseconds: 1300), () {
      HapticFeedback.mediumImpact();
      if (mounted) setState(() => _phase = 2);
    });
  }

  Widget _scene() => ${SCAN_SCENE[k]};

  Widget _result() => ${SCAN_RESULT[k]};

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.black,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Column(
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(16, 8, 16, 8),
                  child: Row(
                    children: [
                      Expanded(child: Text('${c.title}', style: TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w600))),
                      Text('⚡ 자동', style: TextStyle(color: Colors.white60, fontSize: 14)),
                    ],
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: LayoutBuilder(
                      builder: (context, box) => ScanFrame(
                        found: _phase == 2,
                        hint: _phase == 1 ? '찾는 중…' : '${c.hint}',
                        foundLabel: '${c.found}',
                        height: box.maxHeight,
                        color: _color,
                        spring: kSpring,
                        child: _scene(),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(0, 16, 0, 20),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(width: 44, height: 44, decoration: BoxDecoration(color: const Color(0xFF343A40), borderRadius: BorderRadius.circular(10))),
                      const SizedBox(width: 40),
                      Semantics(
                        button: true,
                        label: _phase == 2 ? '다시 찍기' : '찍기',
                        excludeSemantics: true,
                        onTap: _shoot,
                        child: GestureDetector(
                          onTap: _shoot,
                          child: Container(
                            width: 74,
                            height: 74,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 4)),
                            child: AnimatedScale(
                              scale: _phase == 1 ? 0.7 : 1,
                              duration: const Duration(milliseconds: 200),
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 250),
                                width: 58,
                                height: 58,
                                decoration: BoxDecoration(shape: BoxShape.circle, color: _phase == 2 ? _color : Colors.white),
                              ),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 40),
                      Container(
                        width: 44,
                        height: 44,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.15), shape: BoxShape.circle),
                        child: const Text('↻', style: TextStyle(color: Colors.white, fontSize: 18)),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            AnimatedPositioned(
              duration: const Duration(milliseconds: 380),
              curve: Curves.easeOutBack,
              left: 12,
              right: 12,
              bottom: _phase == 2 ? 120 : 40,
              child: IgnorePointer(
                ignoring: _phase != 2,
                child: AnimatedOpacity(
                  opacity: _phase == 2 ? 1 : 0,
                  duration: const Duration(milliseconds: 200),
                  child: _result(),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );
};

/* ───────────── 몸 분야 공통 ───────────── */

/** 초 → 분:초 */
const CLOCK = `
String _fClock(int s) => '\${s ~/ 60}:\${(s % 60).toString().padLeft(2, '0')}';
`;

/** 무엇이든 감싸서, 누르면 쏙 들어갔다가 통통 튀어 오르게 */
const PRESS = `
class _FPress extends StatefulWidget {
  const _FPress({required this.label, required this.onTap, required this.child});
  final String label;
  final VoidCallback onTap;
  final Widget child;

  @override
  State<_FPress> createState() => _FPressState();
}

class _FPressState extends State<_FPress> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      onTap: widget.onTap,
      child: GestureDetector(
        onTapDown: (_) => setState(() => _down = true),
        onTapUp: (_) => setState(() => _down = false),
        onTapCancel: () => setState(() => _down = false),
        onTap: widget.onTap,
        child: AnimatedScale(
          scale: _down ? 0.92 : 1,
          duration: Duration(milliseconds: _down ? 80 : 420),
          curve: _down ? Curves.easeOut : Curves.elasticOut,
          child: widget.child,
        ),
      ),
    );
  }
}
`;

/* ───────────── 건강: 세 겹 링이 차오르고, 주간 걸음을 훑는다 ───────────── */

const health = () =>
  frame(
    ["progress-ring", "rolling-counter", "scrubbing-chart"],
    [],
    stateful(`  static const _week = <double>[6200, 8100, 4300, 9800, 7600, 11200, 8432];
  static const _days = ['월', '화', '수', '목', '금', '토', '일'];
  static const _rings = [
    (Color(0xFFFA114F), 0.84, 210.0, '움직이기', '420 / 500kcal'),
    (Color(0xFF92E82A), 0.6, 162.0, '운동', '18 / 30분'),
    (Color(0xFF1EEAEF), 0.75, 114.0, '일어서기', '9 / 12시간'),
  ];
  bool _go = false;
  int? _day;

  @override
  void initState() {
    super.initState();
    // 처음 열 때 링이 0에서 차오른다
    Future<void>.delayed(const Duration(milliseconds: 300), () {
      if (mounted) setState(() => _go = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final steps = (_day == null ? 8432 : _week[_day!]).round();
    return ColoredBox(
      color: Colors.black,
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            const Text('오늘 활동', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            SizedBox(
              height: 210,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  for (final r in _rings)
                    ProgressRing(
                      progress: _go ? r.$2 : 0,
                      size: r.$3,
                      strokeWidth: 20,
                      color: r.$1,
                      trackColor: r.$1.withValues(alpha: 0.2),
                      semanticLabel: '\${r.$4} \${(r.$2 * 100).round()}%',
                      spring: kSpring,
                      child: const SizedBox.shrink(), // 겹친 링 가운데에 숫자를 쓰지 않는다
                    ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                for (final r in _rings)
                  Expanded(
                    child: Column(
                      children: [
                        Text(r.$4, style: TextStyle(color: r.$1, fontSize: 13, fontWeight: FontWeight.w600)),
                        FittedBox(child: Text(r.$5, style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 13))),
                      ],
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: const Color(0xFF1C1C1E), borderRadius: BorderRadius.circular(20)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(_day == null ? '오늘 걸음' : '\${_days[_day!]}요일 걸음', style: TextStyle(color: Colors.white.withValues(alpha: 0.55), fontSize: 14)),
                  RollingCounter(value: steps, suffix: '보', style: const TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  ScrubbingChart(
                    semanticLabel: '이번 주 걸음',
                    height: 190,
                    format: (v) => '\${v.round()}보',
                    points: [for (var j = 0; j < 7; j++) ChartPoint(_days[j], _week[j])],
                    onScrub: (i) => setState(() => _day = i),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 식단: 음식을 누르면 링이 차오르고, 실수는 되돌린다 ───────────── */

const diet = () =>
  frame(
    ["progress-ring", "rolling-counter", "undo-snackbar"],
    [],
    stateful(`  static const _foods = [
    ('현미밥', 300, '🍚', [60, 6, 2]),
    ('닭가슴살', 165, '🍗', [0, 31, 4]),
    ('샐러드', 90, '🥗', [12, 3, 4]),
    ('바나나', 105, '🍌', [27, 1, 0]),
    ('라떼', 190, '☕', [18, 10, 8]),
    ('달걀 2개', 155, '🥚', [1, 13, 11]),
  ];
  static const _goal = 1800;
  final _undo = UndoSnackbarController();
  final List<int> _eaten = [0, 2];

  @override
  void dispose() {
    _undo.dispose();
    super.dispose();
  }

  void _add(int j) {
    HapticFeedback.lightImpact();
    setState(() => _eaten.add(j));
    _undo.show('\${_foods[j].\$1}를 기록했어요', onUndo: () => setState(() => _eaten.removeLast()));
  }

  @override
  Widget build(BuildContext context) {
    final kcal = _eaten.fold<int>(0, (s, j) => s + _foods[j].\$2);
    final mac = [for (var k = 0; k < 3; k++) _eaten.fold<int>(0, (s, j) => s + _foods[j].\$4[k])];
    const names = ['탄수화물', '단백질', '지방'];
    const colors = [Color(0xFFFAB005), Color(0xFFFA5252), Color(0xFF4C6EF5)];
    const goals = [250, 90, 60];
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: const Color(0xFFF6FBF4),
        child: SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 80),
            children: [
              const Text('오늘 먹은 것', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22)),
                child: Row(
                  children: [
                    ProgressRing(
                      progress: (kcal / _goal).clamp(0.0, 1.0),
                      size: 120,
                      strokeWidth: 12,
                      color: const Color(0xFF40C057),
                      semanticLabel: '\${kcal}kcal',
                      spring: kSpring,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          RollingCounter(value: kcal, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                          const Text('/ $_goal kcal', style: TextStyle(fontSize: 10, color: Colors.black45)),
                        ],
                      ),
                    ),
                    const SizedBox(width: 18),
                    Expanded(
                      child: Column(
                        children: [
                          for (var k = 0; k < 3; k++)
                            Padding(
                              padding: const EdgeInsets.symmetric(vertical: 5),
                              child: Column(
                                children: [
                                  Row(
                                    children: [
                                      Expanded(child: Text(names[k], style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600))),
                                      Text('\${mac[k]}g', style: const TextStyle(fontSize: 12, color: Colors.black45)),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(4),
                                    child: TweenAnimationBuilder<double>(
                                      tween: Tween(end: (mac[k] / goals[k]).clamp(0.0, 1.0)),
                                      duration: const Duration(milliseconds: 500),
                                      curve: Curves.easeOutBack,
                                      builder: (context, v, _) => LinearProgressIndicator(value: v.clamp(0.0, 1.0), minHeight: 8, color: colors[k], backgroundColor: Colors.black12),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              const Text('눌러서 바로 기록', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              GridView.count(
                crossAxisCount: 3,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                childAspectRatio: 0.95,
                children: [
                  for (var j = 0; j < _foods.length; j++)
                    _FPress(
                      onTap: () => _add(j),
                      label: _foods[j].\$1,
                      child: Container(
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                        alignment: Alignment.center,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(_foods[j].\$3, style: const TextStyle(fontSize: 28)),
                            FittedBox(child: Text(_foods[j].\$1, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600))),
                            Text('\${_foods[j].\$2}kcal', style: const TextStyle(fontSize: 11, color: Colors.black45)),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
${PRESS}`),
  );

/* ───────────── 약 챙기기: 눌러서 먹었어요, 체크가 튀어 오른다 ───────────── */

const pills = () =>
  frame(
    ["progress-ring", "undo-snackbar"],
    [],
    stateful(`  static const _doses = [
    ('아침', '08:00', ['혈압약', '비타민 D']),
    ('점심', '13:00', ['유산균']),
    ('저녁', '19:00', ['혈압약', '오메가3']),
  ];
  final _undo = UndoSnackbarController();
  final Set<String> _done = {'아침-혈압약'};

  @override
  void dispose() {
    _undo.dispose();
    super.dispose();
  }

  void _toggle(String k, String name) {
    if (_done.contains(k)) {
      HapticFeedback.selectionClick();
      setState(() => _done.remove(k));
      return;
    }
    HapticFeedback.mediumImpact();
    setState(() => _done.add(k));
    _undo.show('$name 먹었어요', onUndo: () => setState(() => _done.remove(k)));
  }

  @override
  Widget build(BuildContext context) {
    final total = _doses.fold<int>(0, (s, d) => s + d.\$3.length);
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: const Color(0xFFF5F7FF),
        child: SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 80),
            children: [
              Row(
                children: [
                  ProgressRing(
                    progress: _done.length / total,
                    size: 72,
                    strokeWidth: 8,
                    color: const Color(0xFF4C6EF5),
                    semanticLabel: '오늘 \${_done.length}/$total',
                    spring: kSpring,
                    child: Text('\${_done.length}/$total', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_done.length == total ? '오늘 약을 다 챙겼어요' : '오늘 챙길 약', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                        const Text('다음: 저녁 7시 · 알림 켜짐', style: TextStyle(fontSize: 13, color: Colors.black45)),
                      ],
                    ),
                  ),
                ],
              ),
              for (final d in _doses) ...[
                const SizedBox(height: 20),
                Text.rich(TextSpan(children: [
                  TextSpan(text: '\${d.\$1}  ', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  TextSpan(text: d.\$2, style: const TextStyle(fontSize: 13, color: Colors.black45)),
                ])),
                const SizedBox(height: 8),
                for (final it in d.\$3)
                  Builder(builder: (context) {
                    final k = '\${d.\$1}-$it';
                    final on = _done.contains(k);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Material(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _toggle(k, it),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            child: Row(
                              children: [
                                const Text('💊', style: TextStyle(fontSize: 22)),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Text(it, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: on ? Colors.black38 : Colors.black87, decoration: on ? TextDecoration.lineThrough : null)),
                                ),
                                TweenAnimationBuilder<double>(
                                  key: ValueKey(on),
                                  tween: Tween(begin: on ? 0.6 : 1, end: 1),
                                  duration: const Duration(milliseconds: 450),
                                  curve: Curves.elasticOut,
                                  builder: (context, s, child) => Transform.scale(scale: s, child: child),
                                  child: CircleAvatar(
                                    radius: 16,
                                    backgroundColor: on ? const Color(0xFF4C6EF5) : const Color(0xFFE9ECEF),
                                    child: on ? const Icon(Icons.check_rounded, size: 18, color: Colors.white) : null,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 운동: 세트를 밀어서 끝내면 큰 쉬는 시간 타이머 ───────────── */

const workout = () =>
  frame(
    ["progress-ring", "haptic-slider"],
    [ASYNC],
    stateful(`  static const _rest = 60;
  Timer? _tick;
  double _kg = 40;
  final List<bool> _sets = [true, false, false, false];
  int _left = 0;

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  void _startRest(int s) {
    _tick?.cancel();
    setState(() => _left = s);
    _tick = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_left <= 1) {
        HapticFeedback.heavyImpact(); // 쉬는 시간 끝
        t.cancel();
      } else if (_left <= 4) {
        HapticFeedback.selectionClick(); // 마지막 3초는 똑딱
      }
      if (mounted) setState(() => _left--);
    });
  }

  @override
  Widget build(BuildContext context) {
    final resting = _left > 0;
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            const Text('하체 · 2/5 종목', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black45)),
            const Text('바벨 스쿼트', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            Center(
              child: ProgressRing(
                progress: _left / _rest,
                size: 220,
                strokeWidth: 14,
                color: resting ? const Color(0xFFFF6B00) : const Color(0xFFE9ECEF),
                semanticLabel: '쉬는 시간 $_left초',
                spring: kSpring,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(resting ? _fClock(_left) : '준비', style: const TextStyle(fontSize: 52, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
                    Text(resting ? '쉬는 시간' : '세트를 밀면 시작', style: const TextStyle(fontSize: 13, color: Colors.black45)),
                    if (resting)
                      TextButton(
                        onPressed: () => setState(() => _left += 15),
                        child: const Text('+15초', style: TextStyle(color: Color(0xFFE8590C), fontWeight: FontWeight.w700)),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            HapticSlider(value: _kg, min: 20, max: 100, step: 5, format: (v) => '\${v.round()}kg', semanticLabel: '무게', spring: kSpring, onChanged: (v) => setState(() => _kg = v)),
            const SizedBox(height: 16),
            for (var j = 0; j < _sets.length; j++)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: _FSwipeSet(
                  label: '\${j + 1}세트 · \${_kg.round()}kg × 10회',
                  done: _sets[j],
                  onDone: () {
                    setState(() => _sets[j] = true);
                    _startRest(_rest);
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// 오른쪽으로 밀어 끝내는 세트 줄. 끝까지 밀면 mediumImpact
class _FSwipeSet extends StatefulWidget {
  const _FSwipeSet({required this.label, required this.done, required this.onDone});
  final String label;
  final bool done;
  final VoidCallback onDone;

  @override
  State<_FSwipeSet> createState() => _FSwipeSetState();
}

class _FSwipeSetState extends State<_FSwipeSet> {
  double _x = 0;

  @override
  Widget build(BuildContext context) {
    final done = widget.done;
    return Semantics(
      button: !done,
      label: done ? '\${widget.label} 끝남' : '\${widget.label}, 오른쪽으로 밀어 끝내기',
      excludeSemantics: true,
      onTap: done ? null : widget.onDone,
      child: GestureDetector(
        onHorizontalDragUpdate: done ? null : (d) => setState(() => _x = (_x + d.delta.dx).clamp(0.0, 200.0)),
        onHorizontalDragEnd: done
            ? null
            : (_) {
                if (_x > 120) {
                  HapticFeedback.mediumImpact();
                  widget.onDone();
                }
                setState(() => _x = 0);
              },
        child: Container(
          height: 56,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(color: done ? const Color(0xFFD3F9D8) : const Color(0xFFF1F3F5), borderRadius: BorderRadius.circular(14)),
          child: Stack(
            alignment: Alignment.centerLeft,
            children: [
              if (!done) AnimatedContainer(duration: Duration(milliseconds: _x == 0 ? 250 : 0), width: _x * 1.6, color: const Color(0xFF69DB7C).withValues(alpha: (_x / 160).clamp(0.0, 1.0))),
              AnimatedContainer(
                duration: Duration(milliseconds: _x == 0 ? 300 : 0),
                curve: Curves.easeOutBack,
                transform: Matrix4.translationValues(done ? 0 : _x, 0, 0),
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 14,
                      backgroundColor: done ? const Color(0xFF2F9E44) : Colors.white,
                      child: Icon(done ? Icons.check_rounded : Icons.chevron_right_rounded, size: 16, color: done ? Colors.white : Colors.black38),
                    ),
                    const SizedBox(width: 12),
                    Expanded(child: Text(widget.label, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: done ? const Color(0xFF2B8A3E) : Colors.black87))),
                    if (!done) const Text('밀어서 끝', style: TextStyle(fontSize: 12, color: Colors.black38)),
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
${CLOCK}`),
  );

/* ───────────── 골프: 한 손으로 돌리는 큰 다이얼로 타수 ───────────── */

const golf = () =>
  frame(
    ["rolling-counter"],
    [MATH],
    stateful(`  static const _pars = [4, 3, 5, 4, 4, 3, 4, 5, 4];
  static const _names = ['앨버트로스', '이글', '버디', '파', '보기', '더블 보기', '트리플'];
  final Map<int, int> _score = {0: 4, 1: 3, 2: 6};
  int _hole = 0;
  double _turn = 0; // 이번에 돌린 각도(도)
  double? _lastAngle;
  int _from = 0;

  int get _cur => _score[_hole] ?? _pars[_hole];

  void _set(int v) {
    final nv = v.clamp(1, 10);
    if (nv != _cur) HapticFeedback.selectionClick(); // 한 칸마다 딸깍
    setState(() => _score[_hole] = nv);
  }

  double _angle(Offset p, Size s) => math.atan2(p.dy - s.height / 2, p.dx - s.width / 2) * 180 / math.pi;

  @override
  Widget build(BuildContext context) {
    var total = 0;
    var parSum = 0;
    _score.forEach((h, v) {
      total += v;
      parSum += _pars[h];
    });
    final diff = _cur - _pars[_hole];
    return ColoredBox(
      color: const Color(0xFFF1F8F1),
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Row(
                children: [
                  Expanded(child: Text('\${_hole + 1}번 홀 · 파\${_pars[_hole]}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
                  const Text('합계 ', style: TextStyle(color: Colors.black45)),
                  RollingCounter(value: total, style: const TextStyle(color: Colors.black54, fontWeight: FontWeight.w700)),
                  Text(' (\${total - parSum >= 0 ? '+' : ''}\${total - parSum})', style: const TextStyle(color: Colors.black45)),
                ],
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 58,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _pars.length,
                separatorBuilder: (context, i) => const SizedBox(width: 8),
                itemBuilder: (context, j) => GestureDetector(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _hole = j);
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    width: 48,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: j == _hole ? const Color(0xFF2B8A3E) : Colors.white, borderRadius: BorderRadius.circular(12)),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text('\${j + 1}H', style: TextStyle(fontSize: 11, color: j == _hole ? Colors.white70 : Colors.black45)),
                        Text('\${_score[j] ?? '–'}', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: j == _hole ? Colors.white : Colors.black87)),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            Expanded(
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Semantics(
                      slider: true,
                      label: '타수, 돌려서 바꾸기',
                      value: '$_cur',
                      increasedValue: '\${(_cur + 1).clamp(1, 10)}',
                      decreasedValue: '\${(_cur - 1).clamp(1, 10)}',
                      onIncrease: () => _set(_cur + 1),
                      onDecrease: () => _set(_cur - 1),
                      child: LayoutBuilder(
                        builder: (context, c) {
                          final side = math.min(260.0, c.maxWidth - 40);
                          return GestureDetector(
                            onPanStart: (d) {
                              _lastAngle = _angle(d.localPosition, Size(side, side));
                              _from = _cur;
                              _turn = 0;
                            },
                            onPanUpdate: (d) {
                              final a = _angle(d.localPosition, Size(side, side));
                              var da = a - (_lastAngle ?? a);
                              if (da > 180) da -= 360;
                              if (da < -180) da += 360;
                              _lastAngle = a;
                              _turn += da;
                              _set(_from + (_turn / 36).round()); // 36도 = 한 타
                            },
                            onPanEnd: (_) => setState(() => _turn = 0),
                            child: Container(
                              width: side,
                              height: side,
                              decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle, boxShadow: [BoxShadow(color: Color(0x1A000000), blurRadius: 30, offset: Offset(0, 10))]),
                              child: Stack(
                                alignment: Alignment.center,
                                children: [
                                  Transform.rotate(angle: _turn * math.pi / 180, child: CustomPaint(size: Size(side - 24, side - 24), painter: _FTicks())),
                                  Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      AnimatedSwitcher(
                                        duration: const Duration(milliseconds: 180),
                                        transitionBuilder: (child, a) => SlideTransition(position: Tween(begin: const Offset(0, -0.2), end: Offset.zero).animate(a), child: FadeTransition(opacity: a, child: child)),
                                        child: Text('$_cur', key: ValueKey(_cur), style: const TextStyle(fontSize: 80, fontWeight: FontWeight.w800, height: 1)),
                                      ),
                                      Text(
                                        _names[(diff + 3).clamp(0, 6)],
                                        style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: diff < 0 ? const Color(0xFF2B8A3E) : (diff > 0 ? const Color(0xFFE03131) : Colors.black45)),
                                      ),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text('다이얼을 돌려서 타수를 적어요', style: TextStyle(fontSize: 12, color: Colors.black38)),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 다이얼 눈금
class _FTicks extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.width / 2;
    for (var j = 0; j < 30; j++) {
      final a = j * 12 * math.pi / 180;
      final long = j % 3 == 0;
      final p = Paint()
        ..color = long ? Colors.black38 : Colors.black12
        ..strokeWidth = 2
        ..strokeCap = StrokeCap.round;
      final d = Offset(math.sin(a), -math.cos(a));
      canvas.drawLine(c + d * r, c + d * (r - (long ? 16 : 10)), p);
    }
  }

  @override
  bool shouldRepaint(_FTicks oldDelegate) => false;
}
`),
  );

/* ───────────── 명상·수면: 숨쉬기 원, 하늘이 아주 천천히 바뀐다 ───────────── */

const sleep = () =>
  frame(
    ["breathing-circle", "haptic-slider"],
    [],
    stateful(`  static const _sky = [Color(0xFF0B1026), Color(0xFF1B1446), Color(0xFF2A1B5C), Color(0xFF102A4C)];
  bool _run = false;
  int _n = 0;
  double _min = 10;

  @override
  Widget build(BuildContext context) {
    // 숨 네 번마다 하늘색이 한 칸씩 천천히 바뀐다
    final sky = _run ? _sky[(_n ~/ 4) % _sky.length] : _sky[0];
    return AnimatedContainer(
      duration: const Duration(seconds: 6),
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [sky, Colors.black])),
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            for (var j = 0; j < 14; j++)
              Align(
                alignment: Alignment(((j * 37) % 100) / 50 - 1, ((j * 23) % 45) / 50 - 1),
                child: _FStar(delay: j * 300, period: 3000 + (j % 4) * 1000),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 20),
              child: Column(
                children: [
                  Text('잠들기 전 숨쉬기', style: TextStyle(color: Colors.white.withValues(alpha: 0.6), fontSize: 14)),
                  const SizedBox(height: 4),
                  Text(_run ? '\${_n + 1}번째 숨' : '편하게 앉아 볼까요', style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 32),
                  BreathingCircle(
                    running: _run,
                    size: 220,
                    color: const Color(0xFF8EA2FF),
                    inhale: const Duration(seconds: 4),
                    exhale: const Duration(seconds: 6),
                    onCycle: (n) => setState(() => _n = n),
                  ),
                  const SizedBox(height: 20),
                  Text(_run ? '들이쉬기 4초 · 내쉬기 6초' : '', style: TextStyle(color: Colors.white.withValues(alpha: 0.7), fontSize: 15)),
                  const Spacer(),
                  if (!_run)
                    Theme(
                      data: ThemeData.dark(),
                      child: HapticSlider(value: _min, min: 5, max: 30, step: 5, color: const Color(0xFF8EA2FF), format: (v) => '\${v.round()}분', semanticLabel: '시간', spring: kSpring, onChanged: (v) => setState(() => _min = v)),
                    ),
                  const SizedBox(height: 16),
                  FilledButton(
                    style: FilledButton.styleFrom(backgroundColor: Colors.white.withValues(alpha: 0.15), minimumSize: const Size.fromHeight(56), shape: const StadiumBorder()),
                    onPressed: () {
                      HapticFeedback.lightImpact();
                      setState(() {
                        _run = !_run;
                        _n = 0;
                      });
                    },
                    child: Text(_run ? '그만하기' : '\${_min.round()}분 시작', style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 천천히 깜박이는 별(움직임 줄이기가 켜져 있으면 가만히 있다)
class _FStar extends StatefulWidget {
  const _FStar({required this.delay, required this.period});
  final int delay;
  final int period;

  @override
  State<_FStar> createState() => _FStarState();
}

class _FStarState extends State<_FStar> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: Duration(milliseconds: widget.period));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 0.5;
    } else if (!_c.isAnimating) {
      _c.value = (widget.delay % widget.period) / widget.period;
      _c.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: Tween(begin: 0.2, end: 0.9).animate(_c),
      child: const SizedBox(width: 2, height: 2, child: DecoratedBox(decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle))),
    );
  }
}
`),
  );

/* ───────────── 요리: 단계 카드를 넘기고, 단계마다 타이머 ───────────── */

const cooking = () =>
  frame(
    ["progress-ring"],
    [ASYNC],
    stateful(`  static const _steps = [
    ('재료 준비', '김치 한 컵, 돼지고기 150g, 두부 반 모를 한입 크기로 썰어요.', 0),
    ('고기 볶기', '냄비에 기름을 두르고 고기를 중불에 볶아요.', 180),
    ('김치 넣기', '김치를 넣고 함께 볶다가 물 두 컵을 부어요.', 300),
    ('끓이기', '두부를 넣고 뚜껑을 덮어 끓여요.', 600),
  ];
  final _pages = PageController();
  Timer? _tick;
  int _at = 0;
  int? _left;

  @override
  void dispose() {
    _tick?.cancel();
    _pages.dispose();
    super.dispose();
  }

  void _toggle() {
    HapticFeedback.lightImpact();
    if (_left != null) {
      _tick?.cancel();
      setState(() => _left = null);
      return;
    }
    setState(() => _left = _steps[_at].\$3);
    _tick = Timer.periodic(const Duration(seconds: 1), (t) {
      if ((_left ?? 0) <= 1) {
        HapticFeedback.heavyImpact(); // 다 됐어요
        t.cancel();
      }
      if (mounted) setState(() => _left = (_left ?? 1) - 1);
    });
  }

  @override
  Widget build(BuildContext context) {
    final s = _steps[_at];
    return ColoredBox(
      color: const Color(0xFFFFFAF3),
      child: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('김치찌개 · 2인분 · 25분', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black45)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      for (var j = 0; j < _steps.length; j++)
                        Expanded(
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 250),
                            height: 6,
                            margin: EdgeInsets.only(right: j < _steps.length - 1 ? 4 : 0),
                            decoration: BoxDecoration(color: j <= _at ? const Color(0xFFF76707) : const Color(0xFFFFE8CC), borderRadius: BorderRadius.circular(3)),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Expanded(
              child: PageView.builder(
                controller: _pages,
                itemCount: _steps.length,
                onPageChanged: (i) {
                  HapticFeedback.selectionClick();
                  _tick?.cancel();
                  setState(() {
                    _at = i;
                    _left = null;
                  });
                },
                itemBuilder: (context, j) => SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), boxShadow: const [BoxShadow(color: Color(0x0F000000), blurRadius: 24, offset: Offset(0, 6))]),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('\${j + 1}단계', style: const TextStyle(color: Color(0xFFF76707), fontSize: 15, fontWeight: FontWeight.w700)),
                        Text(_steps[j].\$1, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 12),
                        Text(_steps[j].\$2, style: TextStyle(fontSize: 17, height: 1.5, color: Colors.black.withValues(alpha: 0.65))),
                        const SizedBox(height: 24),
                        Container(
                          height: 96,
                          decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), gradient: const LinearGradient(begin: Alignment(-0.39, -2), end: Alignment(0.39, 2), colors: [Color(0xFFFFD8A8), Color(0xFFF76707)])),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                child: s.\$3 == 0
                    ? const Text('옆으로 넘기면 다음 단계', textAlign: TextAlign.center, style: TextStyle(color: Colors.black45))
                    : Row(
                        children: [
                          ProgressRing(
                            progress: _left == null ? 1 : _left! / s.\$3,
                            size: 60,
                            strokeWidth: 7,
                            color: const Color(0xFFF76707),
                            semanticLabel: '타이머',
                            spring: kSpring,
                            child: FittedBox(child: Padding(padding: const EdgeInsets.all(8), child: Text(_fClock(_left ?? s.\$3), style: const TextStyle(fontWeight: FontWeight.w700)))),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              _left == 0 ? '다 됐어요! 다음 단계로' : (_left != null ? '끝나면 진동해요' : '\${s.\$1} 타이머'),
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                            ),
                          ),
                          FilledButton(
                            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFF76707), shape: const StadiumBorder()),
                            onPressed: _toggle,
                            child: Text(_left == null ? '시작' : '멈춤', style: const TextStyle(fontWeight: FontWeight.w700)),
                          ),
                        ],
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${CLOCK}`),
  );

/* ───────────── 육아: 큰 기록 버튼 한 번, 시간이 바로 흐른다 ───────────── */

const baby = () =>
  frame(
    ["progress-ring", "undo-snackbar"],
    [ASYNC],
    stateful(`  static const _logs = [
    ('수유', '🍼', Color(0xFFFFE3E3)),
    ('잠', '😴', Color(0xFFE5DBFF)),
    ('기저귀', '🧷', Color(0xFFD3F9D8)),
    ('이유식', '🥣', Color(0xFFFFF3BF)),
  ];
  final _undo = UndoSnackbarController();
  final List<(int, String, DateTime)> _items = [
    (2, '잠', DateTime.now().subtract(const Duration(minutes: 95))),
    (1, '수유', DateTime.now().subtract(const Duration(minutes: 133))),
  ];
  Timer? _tick;
  int _next = 3;

  @override
  void initState() {
    super.initState();
    // '몇 분 전' 이 저절로 흐른다
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    _undo.dispose();
    super.dispose();
  }

  String _ago(DateTime at) {
    final d = DateTime.now().difference(at).inSeconds;
    if (d < 60) return '$d초 전';
    final m = d ~/ 60;
    return m < 60 ? '$m분 전' : '\${m ~/ 60}시간 \${m % 60}분 전';
  }

  void _add(String k) {
    HapticFeedback.mediumImpact();
    final id = _next++;
    setState(() => _items.insert(0, (id, k, DateTime.now())));
    _undo.show('$k 기록했어요', onUndo: () => setState(() => _items.removeWhere((x) => x.\$1 == id)));
  }

  @override
  Widget build(BuildContext context) {
    final feeds = _items.where((x) => x.\$2 == '수유').toList();
    return UndoSnackbarHost(
      controller: _undo,
      child: ColoredBox(
        color: Colors.white,
        child: SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 80),
            children: [
              Row(
                children: [
                  Container(width: 48, height: 48, decoration: const BoxDecoration(shape: BoxShape.circle, gradient: LinearGradient(begin: Alignment(-0.4, -1), end: Alignment(0.4, 1), colors: [Color(0xFFFFD8A8), Color(0xFFFFA94D)]))),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('하늘이 · 7개월', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                        Text('마지막 수유 \${feeds.isEmpty ? '-' : _ago(feeds.first.\$3)}', style: const TextStyle(fontSize: 13, color: Colors.black45)),
                      ],
                    ),
                  ),
                  ProgressRing(
                    progress: (feeds.length / 6).clamp(0.0, 1.0),
                    size: 56,
                    strokeWidth: 6,
                    color: const Color(0xFFFF8787),
                    semanticLabel: '수유 \${feeds.length}/6',
                    spring: kSpring,
                    child: Text('\${feeds.length}/6', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                childAspectRatio: 1.6,
                children: [
                  for (final l in _logs)
                    _FPress(
                      label: '\${l.\$1} 기록',
                      onTap: () => _add(l.\$1),
                      child: Container(
                        decoration: BoxDecoration(color: l.\$3, borderRadius: BorderRadius.circular(22)),
                        alignment: Alignment.center,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(l.\$2, style: const TextStyle(fontSize: 32)),
                            Text(l.\$1, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 24),
              const Text('오늘 기록', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              for (final it in _items)
                Container(
                  key: ValueKey(it.\$1),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0x0D000000)))),
                  child: Row(
                    children: [
                      Text(_logs.firstWhere((l) => l.\$1 == it.\$2).\$2, style: const TextStyle(fontSize: 22)),
                      const SizedBox(width: 12),
                      Expanded(child: Text(it.\$2, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))),
                      Text(_ago(it.\$3), style: const TextStyle(fontSize: 13, color: Colors.black45)),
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
${PRESS}`),
  );

/* ───────────── 돌봄: 선생님이 오는 단계 + 돌봄 일지 ───────────── */

const care = () =>
  frame(
    ["live-tracker", "double-tap-like"],
    [ASYNC],
    stateful(`  static const _notes = [
    ('10:20', '산책 30분 다녀왔어요. 오늘은 기분이 좋으셨어요.', [Color(0xFFB2F2BB), Color(0xFF2F9E44)]),
    ('12:00', '점심 죽 한 그릇 다 드셨어요.', [Color(0xFFFFEC99), Color(0xFFF59F00)]),
    ('14:30', '약 드시고 낮잠 주무시는 중이에요.', [Color(0xFFD0BFFF), Color(0xFF7048E8)]),
  ];
  final Set<int> _thanks = {};
  Timer? _tick;
  int _step = 1;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(milliseconds: 3500), (t) {
      if (_step >= 3) {
        t.cancel();
        return;
      }
      HapticFeedback.lightImpact();
      if (mounted) setState(() => _step++);
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFFF8F9FA),
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(width: 44, height: 44, decoration: const BoxDecoration(shape: BoxShape.circle, gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFA5D8FF), Color(0xFF1C7ED6)]))),
                      const SizedBox(width: 12),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('김온기 선생님', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                            Text('어머니 방문 돌봄 · 10:00 ~ 16:00', style: TextStyle(fontSize: 13, color: Colors.black45)),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  LiveTracker(steps: const ['출발', '도착', '돌봄 중', '마침'], current: _step, color: const Color(0xFF1C7ED6), spring: kSpring),
                ],
              ),
            ),
            const SizedBox(height: 20),
            const Text('오늘 돌봄 일지', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            for (var j = 0; j < (_step >= 2 ? 3 : 1); j++)
              Container(
                key: ValueKey(j),
                margin: const EdgeInsets.only(bottom: 12),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    DoubleTapLike(
                      liked: _thanks.contains(j),
                      semanticLabel: '고마워요',
                      onChanged: (v) => setState(() => v ? _thanks.add(j) : _thanks.remove(j)),
                      child: Container(height: 120, decoration: BoxDecoration(gradient: LinearGradient(colors: _notes[j].\$3, begin: const Alignment(-0.23, -1.8), end: const Alignment(0.23, 1.8)))),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_notes[j].\$1, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.black38)),
                          Text(_notes[j].\$2, style: const TextStyle(fontSize: 15)),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            const Text('사진을 두 번 누르면 고마움을 전해요', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black38)),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 반려동물: 아이 사진 머리가 내리면 작아지고, 다시 살 것 순서 바꾸기 ───────────── */

const pet = () =>
  frame(
    ["progress-ring", "reorder-list"],
    [],
    stateful(`  final _scroll = ScrollController();
  final List<String> _list = ['연어 사료 2kg', '관절 간식', '배변 패드 100매', '장난감 쥐'];
  int _walk = 23;
  double _t = 0; // 머리가 접힌 정도 0~1

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      final t = (_scroll.offset / 160).clamp(0.0, 1.0);
      if (t != _t) setState(() => _t = t);
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    double lerp(double a, double b) => a + (b - a) * _t;
    return ColoredBox(
      color: const Color(0xFFFFF9F0),
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // 접히는 머리: 내리면 사진과 이름이 작아진다
            Container(
              height: lerp(228, 80),
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFFFD8A8), Color(0xFFFFF9F0)])),
              alignment: Alignment.bottomLeft,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    width: lerp(96, 44),
                    height: lerp(96, 44),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 4),
                      gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFE8A87C), Color(0xFFA0522D)]),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('보리', style: TextStyle(fontSize: lerp(24, 18), fontWeight: FontWeight.w800)),
                        const Text('말티푸 · 3살 · 4.2kg', style: TextStyle(fontSize: 13, color: Colors.black45)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 200),
                children: [
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                    child: Row(
                      children: [
                        ProgressRing(
                          progress: _walk / 40,
                          size: 78,
                          strokeWidth: 9,
                          color: const Color(0xFFFD7E14),
                          semanticLabel: '산책 $_walk분',
                          spring: kSpring,
                          child: Text('$_walk분', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('오늘 산책 40분 목표', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                              const SizedBox(height: 8),
                              FilledButton.tonal(
                                style: FilledButton.styleFrom(backgroundColor: const Color(0xFFFFF4E6), foregroundColor: const Color(0xFFE8590C)),
                                onPressed: () {
                                  HapticFeedback.lightImpact();
                                  setState(() => _walk = (_walk + 5).clamp(0, 40));
                                },
                                child: const Text('+5분 기록', style: TextStyle(fontWeight: FontWeight.w700)),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text('다시 살 것 · 끌어서 순서 바꾸기', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ReorderList(
                    itemCount: _list.length,
                    itemKey: (i) => _list[i],
                    itemLabel: (i) => _list[i],
                    spring: kSpring,
                    onReorder: (from, to) => setState(() => _list.insert(to, _list.removeAt(from))),
                    itemBuilder: (context, i, handle) => Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                      child: Row(
                        children: [
                          Text('\${i + 1}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFFFD7E14))),
                          const SizedBox(width: 12),
                          Expanded(child: Text(_list[i], style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))),
                          handle,
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 쇼핑 분야 공통 ───────────── */

/** 12345 → 12,345원 */
const WON = `
String _fWon(int n) => '\${n.toString().replaceAllMapped(RegExp(r'\\B(?=(\\d{3})+(?!\\d))'), (_) => ',')}원';
`;

/** 두 색 대각선 물감 */
const GRAD = `
BoxDecoration _fGrad(Color a, Color b, double r) => BoxDecoration(
      gradient: LinearGradient(begin: const Alignment(-0.4, -1), end: const Alignment(0.4, 1), colors: [a, b]),
      borderRadius: BorderRadius.circular(r),
    );
`;

/** 네모난 앨범·영상 그림: 왼쪽 위에서 오른쪽 아래로 */
const GRAD_DIAG = GRAD.replace("const Alignment(-0.4, -1)", "Alignment.topLeft").replace("const Alignment(0.4, 1)", "Alignment.bottomRight");

/** 화면 안에서 아래에서 올라오는 시트. 바깥을 누르면 닫힌다 */
const SHEET = `
class _FSheet extends StatelessWidget {
  const _FSheet({required this.open, required this.onClose, required this.label, required this.child});
  final bool open;
  final VoidCallback onClose;
  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: IgnorePointer(
        ignoring: !open,
        child: Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                onTap: onClose,
                child: AnimatedOpacity(
                  opacity: open ? 1 : 0,
                  duration: const Duration(milliseconds: 220),
                  child: const ColoredBox(color: Color(0x66000000)),
                ),
              ),
            ),
            Align(
              alignment: Alignment.bottomCenter,
              child: AnimatedSlide(
                offset: open ? Offset.zero : const Offset(0, 1.1),
                duration: const Duration(milliseconds: 380),
                curve: open ? Curves.easeOutBack : Curves.easeIn,
                child: Semantics(
                  scopesRoute: true,
                  namesRoute: true,
                  explicitChildNodes: true,
                  label: label,
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.fromLTRB(20, 10, 20, 24),
                    decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Center(
                          child: Container(
                            width: 36,
                            height: 4,
                            decoration: BoxDecoration(color: Colors.black12, borderRadius: BorderRadius.circular(2)),
                          ),
                        ),
                        const SizedBox(height: 14),
                        child,
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`;

/** 아래에 떠 있는 장바구니 막대: 개수가 바뀌면 통통 튄다 */
const CART = `
class _FCart extends StatelessWidget {
  const _FCart({required this.count, required this.total, required this.label, required this.onTap, required this.note});
  final int count;
  final int total;
  final String label;
  final VoidCallback? onTap;
  final String? note;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: 12,
      right: 12,
      bottom: 12,
      child: AnimatedSlide(
        offset: count > 0 ? Offset.zero : const Offset(0, 2),
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeOutBack,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (note != null)
              Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(color: const Color(0xFF191F28), borderRadius: BorderRadius.circular(99)),
                child: Text(note!, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
              ),
            Semantics(
              button: true,
              label: '$label, $count개',
              excludeSemantics: true,
              onTap: onTap,
              child: GestureDetector(
                onTap: onTap == null
                    ? null
                    : () {
                        HapticFeedback.mediumImpact();
                        onTap!();
                      },
                child: Container(
                  height: 56,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    color: const Color(0xFF191F28),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: const [BoxShadow(color: Color(0x40000000), blurRadius: 24, offset: Offset(0, 8))],
                  ),
                  child: Row(
                    children: [
                      TweenAnimationBuilder<double>(
                        key: ValueKey(count),
                        tween: Tween<double>(begin: 1.5, end: 1),
                        duration: const Duration(milliseconds: 420),
                        curve: Curves.elasticOut,
                        builder: (context, s, child) => Transform.scale(scale: s, child: child),
                        child: Container(
                          width: 28,
                          height: 28,
                          alignment: Alignment.center,
                          decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                          child: Text('$count', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(child: Text(label, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700))),
                      RollingCounter(value: total, suffix: '원', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`;

/** 고르면 까맣게 차오르는 칸 */
const CHOICE = `
class _FChoice extends StatelessWidget {
  const _FChoice({required this.label, required this.on, required this.onTap});
  final String label;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: on,
      label: label,
      excludeSemantics: true,
      onTap: onTap,
      child: GestureDetector(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: AnimatedScale(
          scale: on ? 1.04 : 1,
          duration: const Duration(milliseconds: 360),
          curve: Curves.elasticOut,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            height: 44,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: on ? const Color(0xFF191F28) : Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: on ? const Color(0xFF191F28) : Colors.black12, width: 2),
            ),
            child: Text(label, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: on ? Colors.white : const Color(0xFF191F28))),
          ),
        ),
      ),
    );
  }
}
`;

/** 거르는 칩(알약 모양) */
const CHIP = CHOICE.replaceAll("_FChoice", "_FChip")
  .replace("            height: 44,\n            padding: const EdgeInsets.symmetric(horizontal: 16),\n            alignment: Alignment.center,\n", "            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),\n")
  .replace("on ? const Color(0xFF191F28) : Colors.white,", "on ? const Color(0xFF191F28) : const Color(0xFFF2F4F6),")
  .replace("circular(12)", "circular(99)")
  .replace(/\n +border: Border\.all\([^\n]*/, "")
  .replace("fontSize: 15, fontWeight: FontWeight.w700, color: on ? Colors.white : const Color(0xFF191F28)", "fontSize: 14, fontWeight: FontWeight.w600, color: on ? Colors.white : Colors.black54");

/** 바탕이 흰 칩(뷰티): 옅은 그림자로 띄운다 */
const CHIP_WHITE = CHIP.replace("const Color(0xFFF2F4F6),", "Colors.white,")
  .replace("horizontal: 14, vertical: 6", "horizontal: 12, vertical: 6")
  .replace("borderRadius: BorderRadius.circular(99),", "borderRadius: BorderRadius.circular(99),\n              boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 6, offset: Offset(0, 1))],")
  .replace("fontSize: 14, fontWeight: FontWeight.w600, color: on ? Colors.white : Colors.black54", "fontSize: 13, fontWeight: FontWeight.w600, color: on ? Colors.white : const Color(0xFF333D4B)");

/** 사진 위의 + 점: 누르면 그 물건이 열린다 */
const DOT = `
class _FDot extends StatelessWidget {
  const _FDot({required this.label, required this.on, required this.onTap});
  final String label;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      onTap: onTap,
      child: GestureDetector(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: Container(
          width: 30,
          height: 30,
          alignment: Alignment.center,
          child: AnimatedRotation(
            turns: on ? 0.125 : 0,
            duration: const Duration(milliseconds: 300),
            curve: Curves.easeOutCubic,
            child: Container(
              width: 28,
              height: 28,
              alignment: Alignment.center,
              decoration: const BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                boxShadow: [BoxShadow(color: Color(0x40000000), blurRadius: 8)],
              ),
              child: const Text('+', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Colors.black)),
            ),
          ),
        ),
      ),
    );
  }
}
`;

/* ───────────── 쇼핑: 사진 넘기기 → 옵션 시트 → 밀어서 결제 ───────────── */

const shop = () =>
  frame(
    ["snap-carousel", "slide-to-act"],
    [MATH],
    stateful(`  static const _shots = [
    (Color(0xFFE7E5E4), Color(0xFFA8A29E)),
    (Color(0xFFD6D3D1), Color(0xFF78716C)),
    (Color(0xFFF5F5F4), Color(0xFFD6D3D1)),
    (Color(0xFFE7E5E4), Color(0xFF57534E)),
  ];
  bool _open = false;
  String? _size;
  bool _paid = false;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                padding: const EdgeInsets.only(bottom: 100),
                children: [
                  SnapCarousel(
                    itemCount: _shots.length,
                    height: 360,
                    viewportFraction: 1,
                    spacing: 0,
                    borderRadius: 0,
                    semanticLabel: '상품 사진',
                    spring: kSpring,
                    itemBuilder: (context, j) => DecoratedBox(
                      decoration: _fGrad(_shots[j].$1, _shots[j].$2, 0),
                      child: Center(
                        child: Transform.rotate(
                          angle: (j * 6 - 8) * math.pi / 180,
                          child: Container(
                            width: 128,
                            height: 160,
                            decoration: const BoxDecoration(
                              color: Color(0xFF44403C),
                              borderRadius: BorderRadius.vertical(top: Radius.circular(30), bottom: Radius.circular(12)),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('기본 옷장', style: TextStyle(fontSize: 13, color: Colors.black45)),
                        const Text('가벼운 울 니트 · 차콜', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 8),
                        const Text.rich(
                          TextSpan(
                            children: [
                              TextSpan(text: '30%  ', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Color(0xFFF04452))),
                              TextSpan(text: '48,300원', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                            ],
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text('★ 4.8 · 후기 1,203개 · 내일 도착', style: TextStyle(fontSize: 13, color: Colors.black45)),
                        const SizedBox(height: 20),
                        Row(
                          children: [
                            for (final x in const ['무료 배송', '무료 반품', '포인트 2%'])
                              Expanded(
                                child: Container(
                                  margin: const EdgeInsets.symmetric(horizontal: 4),
                                  padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(color: const Color(0xFFF7F8FA), borderRadius: BorderRadius.circular(12)),
                                  child: FittedBox(child: Text(x, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.black54))),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Positioned(
              left: 16,
              right: 16,
              bottom: 12,
              child: _FBtn(
                label: _paid ? '주문 완료 ✓' : '구매하기',
                height: 56,
                color: const Color(0xFF191F28),
                ink: Colors.white,
                onTap: () => setState(() => _open = true),
              ),
            ),
            _FSheet(
              open: _open,
              label: '옵션 고르기',
              onClose: () => setState(() => _open = false),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('사이즈', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      for (final s in const ['S', 'M', 'L', 'XL'])
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 4),
                            child: _FChoice(label: s, on: _size == s, onTap: () => setState(() => _size = s)),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  if (_size != null)
                    SlideToAct(
                      key: ValueKey(_size),
                      label: '밀어서 $_size 사이즈 결제',
                      completedLabel: '결제 완료',
                      spring: kSpring,
                      onCompleted: () {
                        setState(() => _paid = true);
                        Future<void>.delayed(const Duration(milliseconds: 700), () {
                          if (mounted) setState(() => _open = false);
                        });
                      },
                    )
                  else
                    Container(
                      height: 56,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(28)),
                      child: const Text('사이즈를 먼저 골라 주세요', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: Colors.black38)),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${GRAD}${BTN}${SHEET}${CHOICE}`),
  );

/* ───────────── 장보기: 담을 때마다 떠 있는 막대가 바뀌고, 마감 시간이 줄어든다 ───────────── */

const grocery = () =>
  frame(
    ["haptic-slider", "rolling-counter"],
    [ASYNC],
    stateful(`  static const _goods = [
    ('유기농 바나나', '1송이', 4980, Color(0xFFFEF08A), Color(0xFFFACC15)),
    ('제주 당근', '1kg', 3480, Color(0xFFFDBA74), Color(0xFFEA580C)),
    ('무항생제 달걀', '10구', 5980, Color(0xFFFEF3C7), Color(0xFFD6D3D1)),
    ('두부 한 모', '300g', 1980, Color(0xFFF5F5F4), Color(0xFFE7E5E4)),
    ('시금치', '1단', 2480, Color(0xFF86EFAC), Color(0xFF15803D)),
    ('우유', '900ml', 2780, Color(0xFFE0F2FE), Color(0xFF7DD3FC)),
  ];
  final List<int> _qty = List.filled(6, 0);
  double _grams = 600;
  bool _beef = false;
  int _left = 2 * 3600 + 14 * 60 + 33;
  late final Timer _timer;
  int _ordered = 0;
  Timer? _done;

  @override
  void initState() {
    super.initState();
    // 오늘 마감까지 남은 시간이 1초씩 줄어든다
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (_left > 0) setState(() => _left--);
    });
  }

  @override
  void dispose() {
    _timer.cancel();
    _done?.cancel();
    super.dispose();
  }

  void _order(int count) {
    HapticFeedback.mediumImpact();
    setState(() {
      _ordered = count;
      _qty.fillRange(0, _qty.length, 0);
      _beef = false;
    });
    _done?.cancel();
    _done = Timer(const Duration(milliseconds: 2200), () {
      if (mounted) setState(() => _ordered = 0);
    });
  }

  void _add(int j, int d) {
    if (d > 0) {
      HapticFeedback.lightImpact();
    } else {
      HapticFeedback.selectionClick();
    }
    final v = _qty[j] + d;
    setState(() => _qty[j] = v < 0 ? 0 : v);
  }

  Widget _btn(String label, String t, VoidCallback onTap, Color bg, Color ink) => Semantics(
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: onTap,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: Container(
            width: 36,
            height: 36,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
            child: Text(t, style: TextStyle(fontSize: 20, color: ink)),
          ),
        ),
      );

  Widget _good(int j) {
    final g = _goods[j];
    final n = _qty[j];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AspectRatio(
          aspectRatio: 1,
          child: Container(
            decoration: _fGrad(g.$4, g.$5, 16),
            alignment: Alignment.bottomRight,
            padding: const EdgeInsets.all(8),
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
              child: n == 0
                  ? KeyedSubtree(
                      key: const ValueKey('add'),
                      child: _btn('\${g.$1} 담기', '+', () => _add(j, 1), Colors.white, const Color(0xFF191F28)),
                    )
                  : Container(
                      key: const ValueKey('step'),
                      padding: const EdgeInsets.symmetric(horizontal: 2),
                      decoration: BoxDecoration(color: const Color(0xFF191F28), borderRadius: BorderRadius.circular(20)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _btn('빼기', '−', () => _add(j, -1), Colors.transparent, Colors.white),
                          SizedBox(width: 24, child: Text('$n', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700))),
                          _btn('더하기', '+', () => _add(j, 1), Colors.transparent, Colors.white),
                        ],
                      ),
                    ),
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(g.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
        Text(g.$2, style: const TextStyle(fontSize: 12, color: Colors.black45)),
        Text(_fWon(g.$3), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final count = _qty.fold<int>(0, (a, b) => a + b) + (_beef ? 1 : 0);
    var total = _beef ? (_grams / 100 * 6900).round() : 0;
    for (var j = 0; j < _goods.length; j++) {
      total += _qty[j] * _goods[j].$3;
    }
    final hh = _left ~/ 3600;
    final mm = _left % 3600 ~/ 60;
    final ss = (_left % 60).toString().padLeft(2, '0');
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 130),
                children: [
                  const Text('내일 아침 도착', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 12),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 16,
                    childAspectRatio: 0.66,
                    children: [for (var j = 0; j < _goods.length; j++) _good(j)],
                  ),
                  const SizedBox(height: 24),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(color: const Color(0xFFFFF5F5), borderRadius: BorderRadius.circular(18)),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            const Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('한우 국거리', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                                  Text('100g 6,900원 · 원하는 만큼', style: TextStyle(fontSize: 13, color: Colors.black54)),
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            _FChoice(
                              label: _beef ? '담음' : '담기',
                              on: _beef,
                              onTap: () => setState(() => _beef = !_beef),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        HapticSlider(
                          value: _grams,
                          onChanged: (v) => setState(() => _grams = v),
                          min: 300,
                          max: 1200,
                          step: 100,
                          format: (v) => '\${v.round()}g',
                          semanticLabel: '무게',
                          spring: kSpring,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            _FCart(
              count: count,
              total: total,
              label: '주문하기',
              onTap: () => _order(count),
              note: '$hh시간 $mm분 $ss초 안에 주문하면 내일 아침 도착',
            ),
            if (_ordered > 0)
              Positioned(
                left: 12,
                right: 12,
                bottom: 12,
                height: 56,
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: const Color(0xFF2F9E44), borderRadius: BorderRadius.circular(16)),
                  child: Text('$_ordered개 주문했어요 ✓ 내일 아침에 만나요', style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
${WON}${GRAD}${CART}${CHOICE}`),
  );

/* ───────────── 주문: 따라오는 분류 탭 → 옵션 시트 → 배달 진행 ───────────── */

const order = () =>
  frame(
    ["sticky-tab-sync", "live-tracker", "rolling-counter"],
    [ASYNC],
    stateful(`  static const _menu = [
    ('인기', [('바삭 치킨 반반', 21000, '양념 반 · 후라이드 반'), ('파닭', 23000, '대파 듬뿍')]),
    ('치킨', [('후라이드', 18000, '겉바속촉'), ('간장 치킨', 20000, '단짠 간장'), ('매운 양념', 20000, '땀나는 매운맛')]),
    ('사이드', [('치즈볼 5알', 5000, '쭉 늘어나는'), ('감자튀김', 4000, '두껍게')]),
    ('음료', [('콜라 1.25L', 2500, ''), ('사이다 1.25L', 2500, '')]),
  ];
  static const _opts = [('보통', 0), ('순살로 변경', 2000), ('뼈 많이', 0)];
  static const _titles = ['주문을 받았어요', '맛있게 만들고 있어요', '가게에서 출발했어요', '도착했어요!'];
  bool _open = false;
  (String, int, String) _cur = _menu[0].$2[0];
  int _opt = 0;
  int _n = 1;
  int _count = 0;
  int _total = 0;
  int _step = -1;
  final List<Timer> _timers = [];

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    super.dispose();
  }

  void _pick((String, int, String) it) {
    HapticFeedback.lightImpact();
    setState(() {
      _cur = it;
      _opt = 0;
      _n = 1;
      _open = true;
    });
  }

  void _order() {
    setState(() => _step = 0);
    for (var s = 1; s <= 3; s++) {
      _timers.add(Timer(Duration(milliseconds: 1800 * s), () {
        if (!mounted) return;
        HapticFeedback.lightImpact();
        setState(() => _step = s);
      }));
    }
  }

  Widget _item((String, int, String) it) => Semantics(
        button: true,
        label: '\${it.$1} \${_fWon(it.$2)}',
        excludeSemantics: true,
        onTap: () => _pick(it),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => _pick(it),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 14),
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0x0D000000)))),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(it.$1, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
                      if (it.$3.isNotEmpty) Text(it.$3, style: const TextStyle(fontSize: 13, color: Colors.black45)),
                      const SizedBox(height: 4),
                      Text(_fWon(it.$2), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Container(width: 72, height: 72, decoration: _fGrad(const Color(0xFFFDBA74), const Color(0xFFC2410C), 12)),
              ],
            ),
          ),
        ),
      );

  Widget _stepBtn(String label, String t, VoidCallback onTap) => Semantics(
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: onTap,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            HapticFeedback.selectionClick();
            onTap();
          },
          child: SizedBox(width: 40, height: 46, child: Center(child: Text(t, style: const TextStyle(fontSize: 20)))),
        ),
      );

  Widget _options() {
    final price = (_cur.$2 + _opts[_opt].$2) * _n;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(_cur.$1, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        for (var j = 0; j < _opts.length; j++)
          Semantics(
            inMutuallyExclusiveGroup: true,
            checked: j == _opt,
            label: _opts[j].$1,
            excludeSemantics: true,
            onTap: () => setState(() => _opt = j),
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                HapticFeedback.selectionClick();
                setState(() => _opt = j);
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(
                  children: [
                    Container(
                      width: 20,
                      height: 20,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(width: 2, color: j == _opt ? const Color(0xFF2AC1BC) : Colors.black26),
                      ),
                      child: AnimatedScale(
                        scale: j == _opt ? 1 : 0,
                        duration: const Duration(milliseconds: 320),
                        curve: Curves.elasticOut,
                        child: Container(width: 10, height: 10, decoration: const BoxDecoration(color: Color(0xFF2AC1BC), shape: BoxShape.circle)),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(child: Text(_opts[j].$1, style: const TextStyle(fontSize: 15))),
                    if (_opts[j].$2 > 0) Text('+\${_fWon(_opts[j].$2)}', style: const TextStyle(color: Colors.black54)),
                  ],
                ),
              ),
            ),
          ),
        const SizedBox(height: 16),
        Row(
          children: [
            Container(
              decoration: BoxDecoration(border: Border.all(color: Colors.black12), borderRadius: BorderRadius.circular(12)),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _stepBtn('빼기', '−', () => setState(() => _n = _n > 1 ? _n - 1 : 1)),
                  SizedBox(width: 24, child: Text('$_n', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700))),
                  _stepBtn('더하기', '+', () => setState(() => _n++)),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _FBtn(
                label: '\${_fWon(price)} 담기',
                height: 48,
                color: const Color(0xFF2AC1BC),
                ink: Colors.white,
                onTap: () => setState(() {
                  _count += _n;
                  _total += price;
                  _open = false;
                }),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _tracking() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(_titles[_step], style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          Text('바삭 치킨집 · $_count개', style: const TextStyle(fontSize: 14, color: Colors.black54)),
          const SizedBox(height: 24),
          Container(
            height: 150,
            decoration: BoxDecoration(color: const Color(0xFFEEF1EC), borderRadius: BorderRadius.circular(20)),
            child: LayoutBuilder(
              builder: (context, c) => Stack(
                children: [
                  Positioned(
                    left: 24,
                    right: 24,
                    top: 71,
                    child: Container(height: 8, decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(4))),
                  ),
                  const Positioned(left: 10, top: 58, child: Text('🏪', style: TextStyle(fontSize: 24))),
                  const Positioned(right: 10, top: 58, child: Text('🏠', style: TextStyle(fontSize: 24))),
                  AnimatedPositioned(
                    duration: const Duration(milliseconds: 1600),
                    curve: Curves.easeInOut,
                    left: (c.maxWidth - 40) * const [0.08, 0.08, 0.5, 0.82][_step],
                    top: 36,
                    child: const Text('🛵', style: TextStyle(fontSize: 26)),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          LiveTracker(
            steps: const ['주문 접수', '조리 중', '배달 중', '도착'],
            current: _step,
            eta: _step < 3 ? '\${(3 - _step) * 9}분' : null,
            color: const Color(0xFF2AC1BC),
            spring: kSpring,
          ),
          const Spacer(),
          _FBtn(
            label: '메뉴로 돌아가기',
            height: 48,
            color: const Color(0xFFF2F4F6),
            ink: Colors.black54,
            onTap: () {
              for (final t in _timers) {
                t.cancel();
              }
              _timers.clear();
              setState(() {
                _step = -1;
                _count = 0;
                _total = 0;
              });
            },
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: _step >= 0
            ? _tracking()
            : Stack(
                children: [
                  Positioned.fill(
                    child: StickyTabSync(
                      color: const Color(0xFF191F28),
                      background: Colors.white,
                      header: const SliverToBoxAdapter(
                        child: Padding(
                          padding: EdgeInsets.fromLTRB(16, 4, 16, 4),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('바삭 치킨집', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                              Text('★ 4.9 · 배달 25~35분 · 배달비 2,000원', style: TextStyle(fontSize: 13, color: Colors.black45)),
                            ],
                          ),
                        ),
                      ),
                      sections: [
                        for (var k = 0; k < _menu.length; k++)
                          TabSection(
                            label: _menu[k].$1,
                            child: Padding(
                              padding: EdgeInsets.fromLTRB(16, 0, 16, k == _menu.length - 1 ? 260 : 0),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  Padding(
                                    padding: const EdgeInsets.only(top: 16, bottom: 4),
                                    child: Text(_menu[k].$1, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                                  ),
                                  for (final it in _menu[k].$2) _item(it),
                                ],
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  _FCart(count: _count, total: _total, label: '주문하기', onTap: _order, note: null),
                  _FSheet(open: _open, label: '옵션', onClose: () => setState(() => _open = false), child: _options()),
                ],
              ),
      ),
    );
  }
}
${WON}${GRAD}${BTN}${SHEET}${CART}`),
  );

/* ───────────── 선물: 메시지 카드를 골라 뒤집어 쓰고, 보내면 축하 ───────────── */

const gift = () =>
  frame(
    ["flip-card", "confetti-burst"],
    [],
    stateful(`  static const _cards = [
    ('생일 축하해', Color(0xFFFDA4AF), Color(0xFFE11D48), '🎂'),
    ('고마워요', Color(0xFFFDE68A), Color(0xFFF59E0B), '🌻'),
    ('힘내요', Color(0xFF93C5FD), Color(0xFF2563EB), '💪'),
    ('축하해요', Color(0xFFC4B5FD), Color(0xFF7C3AED), '🎉'),
  ];
  final _confetti = GlobalKey<ConfettiBurstState>();
  final _msg = TextEditingController(text: '늘 고마워! 맛있는 거 먹어 🙂');
  int _card = 0;
  bool _flip = false;
  bool _sent = false;

  @override
  void dispose() {
    _msg.dispose();
    super.dispose();
  }

  void _pickCard(int j) {
    HapticFeedback.selectionClick();
    setState(() {
      _card = j;
      _flip = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final c = _cards[_card];
    return ConfettiBurst(
      key: _confetti,
      child: ColoredBox(
        color: const Color(0xFFFFF8F3),
        child: SafeArea(
          bottom: false,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                child: Row(
                  children: [
                    Container(width: 52, height: 52, decoration: _fGrad(const Color(0xFFFED7AA), const Color(0xFFFB923C), 12)),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('주소는 받는 사람이 적어요', style: TextStyle(fontSize: 12, color: Colors.black45)),
                          Text('지우에게 · 케이크 교환권', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    const Text('25,000원', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              const Text('메시지 카드 고르기', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              Row(
                children: [
                  for (var j = 0; j < _cards.length; j++)
                    Padding(
                      padding: const EdgeInsets.only(right: 10),
                      child: Semantics(
                        button: true,
                        selected: j == _card,
                        label: _cards[j].$1,
                        excludeSemantics: true,
                        onTap: () => _pickCard(j),
                        child: GestureDetector(
                          onTap: () => _pickCard(j),
                          child: AnimatedScale(
                            scale: j == _card ? 1.08 : 1,
                            duration: const Duration(milliseconds: 420),
                            curve: Curves.elasticOut,
                            child: Container(
                              width: 60,
                              height: 60,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [_cards[j].$2, _cards[j].$3]),
                                borderRadius: BorderRadius.circular(14),
                                border: j == _card ? Border.all(color: const Color(0xFF191F28), width: 3) : null,
                              ),
                              child: Text(_cards[j].$4, style: const TextStyle(fontSize: 24)),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              FlipCard(
                semanticLabel: '메시지 카드',
                height: 250,
                flipped: _flip,
                onFlip: (v) => setState(() => _flip = v),
                spring: kSpring,
                front: Container(
                  decoration: _fGrad(c.$2, c.$3, 22),
                  alignment: Alignment.center,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(c.$4, style: const TextStyle(fontSize: 52)),
                      Text(c.$1, style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 8),
                      const Text('눌러서 뒤집고 메시지 쓰기', style: TextStyle(color: Colors.white70, fontSize: 12)),
                    ],
                  ),
                ),
                back: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(22),
                    boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 20, offset: Offset(0, 6))],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('TO. 지우', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.black38)),
                      Expanded(
                        child: TextField(
                          controller: _msg,
                          maxLines: null,
                          expands: true,
                          decoration: const InputDecoration(border: InputBorder.none, hintText: '메시지'),
                          style: const TextStyle(fontSize: 18, height: 1.5),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              _FBtn(
                label: _sent ? '선물을 보냈어요 🎁' : '25,000원 선물하기',
                height: 56,
                color: _sent ? const Color(0xFF20C997) : const Color(0xFF191F28),
                ink: Colors.white,
                onTap: () {
                  if (_sent) return;
                  setState(() => _sent = true);
                  _confetti.currentState?.burst(); // 터질 때 heavyImpact 가 함께 울린다
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
${GRAD}${BTN}`),
  );

/* ───────────── 맛집 웨이팅: 인원 고르고 줄 서기 → 앞 팀 수가 실시간으로 줄어든다 ───────────── */

const waitlist = () =>
  frame(
    ["wheel-picker", "value-flash"],
    [ASYNC],
    stateful(`  int _people = 2;
  int? _no;
  int _ahead = 7;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _tick() {
    _t?.cancel();
    if (_no == null || _ahead <= 0) return;
    _t = Timer(const Duration(milliseconds: 2200), () {
      if (!mounted) return;
      final nx = _ahead - 1;
      if (nx == 0) {
        HapticFeedback.heavyImpact(); // 내 차례
      } else {
        HapticFeedback.selectionClick();
      }
      setState(() => _ahead = nx);
      _tick();
    });
  }

  Widget _pick() => Column(
        key: const ValueKey('pick'),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('몇 명이 오시나요?', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          WheelPicker(
            columns: const [
              ['1명', '2명', '3명', '4명', '5명', '6명'],
            ],
            labels: const ['인원'],
            initial: const [1],
            visible: 3,
            spring: kSpring,
            onChanged: (v) => setState(() => _people = v[0] + 1),
          ),
          const SizedBox(height: 16),
          _FBtn(
            label: '$_people명 줄 서기',
            height: 56,
            color: const Color(0xFFF97316),
            ink: Colors.white,
            onTap: () {
              setState(() {
                _no = 43;
                _ahead = 7;
              });
              _tick();
            },
          ),
        ],
      );

  Widget _wait() => Column(
        key: const ValueKey('wait'),
        children: [
          Text('내 번호 · $_people명', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.black45)),
          Text('$_no', style: const TextStyle(fontSize: 64, fontWeight: FontWeight.w800, color: Color(0xFFF97316), height: 1.1)),
          const SizedBox(height: 20),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(20)),
            child: _ahead > 0
                ? Column(
                    children: [
                      const Text('내 앞 대기', style: TextStyle(fontSize: 14, color: Colors.black54)),
                      ValueFlash(
                        value: _ahead,
                        semanticLabel: '내 앞 대기 팀',
                        format: (v) => '$v팀',
                        up: const Color(0xFFF04452),
                        down: const Color(0xFF20C997),
                        style: const TextStyle(fontSize: 40, fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          for (var j = 0; j < 7; j++)
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 300),
                              margin: const EdgeInsets.symmetric(horizontal: 3),
                              width: j == 7 - _ahead ? 16 : 12,
                              height: j == 7 - _ahead ? 16 : 12,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: j < 7 - _ahead ? const Color(0xFF20C997) : const Color(0xFFFED7AA),
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text('약 \${_ahead * 4}분 남았어요 · 차례가 오면 진동으로 알려요', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Colors.black45)),
                    ],
                  )
                : TweenAnimationBuilder<double>(
                    tween: Tween<double>(begin: 0.6, end: 1),
                    duration: const Duration(milliseconds: 600),
                    curve: Curves.elasticOut,
                    builder: (context, s, child) => Transform.scale(scale: s, child: child),
                    child: const Column(
                      children: [
                        Text('입장해 주세요! 🍝', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                        SizedBox(height: 4),
                        Text('5분 안에 가게 앞으로 와 주세요', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: Colors.black54)),
                      ],
                    ),
                  ),
          ),
          const SizedBox(height: 12),
          TextButton(
            onPressed: () {
              _t?.cancel();
              setState(() => _no = null);
            },
            child: const Text('줄 서기 취소', style: TextStyle(color: Colors.black45, fontWeight: FontWeight.w600)),
          ),
        ],
      );

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          Container(
            height: 180 + MediaQuery.paddingOf(context).top,
            decoration: _fGrad(const Color(0xFFF97316), const Color(0xFF4A1C0A), 0),
            alignment: Alignment.bottomLeft,
            padding: const EdgeInsets.all(16),
            child: const Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('골목 끝 파스타', style: TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                Text('★ 4.8 · 지금 대기 7팀 · 평균 25분', style: TextStyle(color: Colors.white70, fontSize: 13)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            child: AnimatedSwitcher(duration: const Duration(milliseconds: 300), child: _no == null ? _pick() : _wait()),
          ),
        ],
      ),
    );
  }
}
${GRAD}${BTN}`),
  );

/* ───────────── 패션: 코디 사진의 + → 상품, 내 옷과 크기 비교 ───────────── */

const fashion = () =>
  frame(
    ["snap-carousel"],
    [],
    stateful(`  static const _pieces = [
    (0.52, 0.34, '오버핏 셔츠', 39000, 104, 112, '가슴 단면 (cm)'),
    (0.46, 0.64, '와이드 슬랙스', 45000, 98, 102, '총장 (cm)'),
    (0.40, 0.90, '가죽 로퍼', 69000, 260, 265, '발 길이 (mm)'),
  ];
  static const _shots = [Color(0xFFD6D3D1), Color(0xFFA8A29E), Color(0xFFE7E5E4), Color(0xFF78716C)];
  bool _open = false;
  int _sel = 0;
  bool _compare = false;
  final List<int> _bag = [];

  void _toggle() {
    HapticFeedback.selectionClick();
    setState(() => _compare = !_compare);
  }

  Widget _look() => SizedBox(
        height: 460,
        child: DecoratedBox(
          decoration: _fGrad(const Color(0xFFE7E5E4), const Color(0xFFD6D3D1), 0),
          child: LayoutBuilder(
            builder: (context, c) {
              final w = c.maxWidth;
              final h = c.maxHeight;
              Widget at(double x, double y, double bw, double bh, Decoration d) =>
                  Positioned(left: w * x, top: h * y, width: w * bw, height: h * bh, child: DecoratedBox(decoration: d));
              return Stack(
                children: [
                  at(0.41, 0.08, 0.18, 0.14, const BoxDecoration(color: Color(0xFFC8A28A), shape: BoxShape.circle)),
                  at(0.28, 0.22, 0.44, 0.30, const BoxDecoration(
                    color: Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.vertical(top: Radius.circular(40), bottom: Radius.circular(16)),
                    boxShadow: [BoxShadow(color: Color(0x22000000), blurRadius: 6)],
                  )),
                  at(0.32, 0.50, 0.36, 0.36, const BoxDecoration(color: Color(0xFF57534E), borderRadius: BorderRadius.all(Radius.circular(10)))),
                  at(0.38, 0.86, 0.11, 0.05, const BoxDecoration(color: Color(0xFF292524), borderRadius: BorderRadius.all(Radius.circular(99)))),
                  at(0.51, 0.86, 0.11, 0.05, const BoxDecoration(color: Color(0xFF292524), borderRadius: BorderRadius.all(Radius.circular(99)))),
                  for (var j = 0; j < _pieces.length; j++)
                    Positioned(
                      left: w * _pieces[j].$1 - 15,
                      top: h * _pieces[j].$2 - 15,
                      child: _FDot(
                        label: '\${_pieces[j].$3} 보기',
                        on: _open && _sel == j,
                        onTap: () => setState(() {
                          _sel = j;
                          _open = true;
                          _compare = false;
                        }),
                      ),
                    ),
                  Positioned(
                    left: 12,
                    bottom: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(99)),
                      child: const Text('+ 를 누르면 그 옷이 보여요', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final p = _pieces[_sel];
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                padding: const EdgeInsets.only(bottom: 16),
                children: [
                  _look(),
                  const Padding(
                    padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
                    child: Text('이 코디의 다른 사진', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  ),
                  SnapCarousel(
                    itemCount: _shots.length,
                    height: 150,
                    semanticLabel: '코디 사진',
                    spring: kSpring,
                    itemBuilder: (context, j) => DecoratedBox(decoration: _fGrad(_shots[j], const Color(0xFFF5F5F4), 0)),
                  ),
                ],
              ),
            ),
            _FSheet(
              open: _open,
              label: '상품',
              onClose: () => setState(() => _open = false),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Container(width: 64, height: 64, decoration: _fGrad(const Color(0xFFE7E5E4), const Color(0xFF78716C), 12)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(p.$3, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                            Text(_fWon(p.$4), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Semantics(
                    button: true,
                    expanded: _compare,
                    onTap: _toggle,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: _toggle,
                      child: Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(color: const Color(0xFFF7F8FA), borderRadius: BorderRadius.circular(14)),
                        child: AnimatedSize(
                          duration: const Duration(milliseconds: 260),
                          curve: Curves.easeOut,
                          alignment: Alignment.topCenter,
                          child: Column(
                            children: [
                              Row(
                                children: [
                                  const Expanded(child: Text('내 옷과 크기 비교', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
                                  Text(_compare ? '접기' : '보기', style: const TextStyle(fontSize: 14, color: Colors.black38)),
                                ],
                              ),
                              if (_compare) ...[
                                const SizedBox(height: 16),
                                SizedBox(
                                  width: 200,
                                  height: 130,
                                  child: Stack(
                                    alignment: Alignment.bottomCenter,
                                    children: [
                                      Container(
                                        width: 120,
                                        height: 100,
                                        decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: Colors.black38, width: 2)),
                                      ),
                                      TweenAnimationBuilder<double>(
                                        key: ValueKey(_sel),
                                        tween: Tween<double>(begin: 1, end: p.$6 / p.$5),
                                        duration: const Duration(milliseconds: 700),
                                        curve: Curves.elasticOut,
                                        builder: (context, k, child) => Container(
                                          width: 120 * k,
                                          height: 100 * k,
                                          decoration: BoxDecoration(
                                            color: const Color(0x1A7C3AED),
                                            borderRadius: BorderRadius.circular(18),
                                            border: Border.all(color: const Color(0xFF7C3AED), width: 2),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 12),
                                Text('내 옷 \${p.$5} → 이 옷 \${p.$6}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF7C3AED))),
                                Text('\${p.$7} · \${p.$6 - p.$5} 더 커요', style: const TextStyle(fontSize: 12, color: Colors.black38)),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _FBtn(
                    label: _bag.contains(_sel) ? '담았어요 ✓ · 장바구니 \${_bag.length}개' : '장바구니에 담기',
                    height: 52,
                    color: _bag.contains(_sel) ? const Color(0xFF2F9E44) : const Color(0xFF191F28),
                    ink: Colors.white,
                    onTap: () => setState(() {
                      if (!_bag.contains(_sel)) _bag.add(_sel);
                    }),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${WON}${GRAD}${BTN}${SHEET}${DOT}`),
  );

/* ───────────── 뷰티: 색 동그라미로 바로 발라 보기, 누르고 있으면 맨얼굴 ───────────── */

const beauty = () =>
  frame(
    ["hold-compare"],
    [],
    stateful(`  static const _shades = {
    '립': [('말린 장미', Color(0xFFB4546A)), ('코랄', Color(0xFFF0766A)), ('체리', Color(0xFFB0122E)), ('누드 베이지', Color(0xFFC98B7B)), ('플럼', Color(0xFF7E2A55))],
    '블러셔': [('피치', Color(0xFFF9A38A)), ('로즈', Color(0xFFF27A9A)), ('라벤더', Color(0xFFC9A2E8))],
    '섀도': [('브라운', Color(0xFF8B5E3C)), ('골드', Color(0xFFC9A227)), ('핑크', Color(0xFFE79AAE))],
  };
  static const _parts = ['립', '블러셔', '섀도'];
  int _part = 0;
  final Map<String, int> _pick = {'립': 0};

  Color? _c(String k) {
    final i = _pick[k];
    return i == null ? null : _shades[k]![i].$2;
  }

  void _tap(String part, int j) {
    HapticFeedback.selectionClick();
    setState(() {
      // 립은 늘 하나 발라 두고, 나머지는 한 번 더 누르면 지운다
      if (_pick[part] == j && part != '립') {
        _pick.remove(part);
      } else {
        _pick[part] = j;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final part = _parts[_part];
    final list = _shades[part]!;
    final cur = _pick[part];
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
          children: [
            HoldCompare(
              semanticLabel: '메이크업',
              before: const _FFace(lip: null, blush: null, eye: null),
              after: _FFace(lip: _c('립'), blush: _c('블러셔'), eye: _c('섀도')),
              beforeLabel: '맨얼굴',
              afterLabel: '바른 모습',
              height: 400,
            ),
            const SizedBox(height: 6),
            const Text('꾹 누르고 있으면 바르기 전', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black38)),
            const SizedBox(height: 12),
            Row(
              children: [
                for (var k = 0; k < _parts.length; k++)
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: _FChip(label: _parts[k], on: k == _part, onTap: () => setState(() => _part = k)),
                  ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 84,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [
                  for (var j = 0; j < list.length; j++)
                    Padding(
                      padding: const EdgeInsets.only(right: 14),
                      child: Semantics(
                        button: true,
                        selected: cur == j,
                        label: list[j].$1,
                        excludeSemantics: true,
                        onTap: () => _tap(part, j),
                        child: GestureDetector(
                          onTap: () => _tap(part, j),
                          child: Column(
                            children: [
                              AnimatedContainer(
                                duration: const Duration(milliseconds: 260),
                                curve: Curves.easeOutBack,
                                width: cur == j ? 54 : 48,
                                height: cur == j ? 54 : 48,
                                decoration: BoxDecoration(
                                  color: list[j].$2,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: cur == j ? Colors.white : Colors.transparent, width: 3),
                                  boxShadow: cur == j ? [BoxShadow(color: list[j].$2, spreadRadius: 2)] : const [],
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                list[j].$1,
                                style: TextStyle(fontSize: 11, fontWeight: cur == j ? FontWeight.w700 : FontWeight.w400, color: cur == j ? const Color(0xFF191F28) : Colors.black54),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 그려 낸 얼굴. 색을 주면 그 자리에 부드럽게 번진다
class _FFace extends StatelessWidget {
  const _FFace({required this.lip, required this.blush, required this.eye});
  final Color? lip;
  final Color? blush;
  final Color? eye;

  static Widget _blob(Color c, double a) => AnimatedContainer(
        duration: const Duration(milliseconds: 350),
        decoration: BoxDecoration(gradient: RadialGradient(colors: [c.withValues(alpha: a), c.withValues(alpha: 0)])),
      );

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFF3E3D3), Color(0xFFE8CDB5)]),
      ),
      child: LayoutBuilder(
        builder: (context, c) {
          final w = c.maxWidth;
          final h = c.maxHeight;
          Widget at(double x, double y, double bw, double bh, Widget child) =>
              Positioned(left: w * x, top: h * y, width: w * bw, height: h * bh, child: child);
          const brow = DecoratedBox(decoration: BoxDecoration(color: Color(0xFF3B2A20), borderRadius: BorderRadius.all(Radius.circular(99))));
          return Stack(
            children: [
              at(0.18, 0.14, 0.64, 0.72, const DecoratedBox(decoration: BoxDecoration(color: Color(0xFFF1CDB0), borderRadius: BorderRadius.all(Radius.elliptical(400, 400))))),
              if (eye != null) ...[
                at(0.30, 0.37, 0.18, 0.09, _blob(eye!, 0.8)),
                at(0.52, 0.37, 0.18, 0.09, _blob(eye!, 0.8)),
              ],
              at(0.35, 0.43, 0.08, 0.024, brow),
              at(0.57, 0.43, 0.08, 0.024, brow),
              if (blush != null) ...[
                at(0.22, 0.52, 0.22, 0.13, _blob(blush!, 0.7)),
                at(0.56, 0.52, 0.22, 0.13, _blob(blush!, 0.7)),
              ],
              at(
                0.41,
                0.67,
                0.18,
                0.055,
                AnimatedContainer(
                  duration: const Duration(milliseconds: 350),
                  decoration: BoxDecoration(color: lip ?? const Color(0xFFD99A8C), borderRadius: const BorderRadius.all(Radius.elliptical(40, 14))),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
${CHIP_WHITE}`),
  );

/* ───────────── 인테리어: 사진 속 + 를 누르면 물건 정보, 누르고 있으면 꾸미기 전 ───────────── */

const hotspot = () =>
  frame(
    ["pinch-zoom", "hold-compare"],
    [],
    stateful(`  static const _items = [
    (0.30, 0.62, '모듈 소파 3인', 890000, '포근 가구'),
    (0.78, 0.38, '곡선 스탠드 조명', 129000, '빛 공방'),
    (0.62, 0.80, '원형 러그', 159000, '바닥 가게'),
    (0.14, 0.40, '올리브 나무 화분', 49000, '초록 마당'),
  ];
  bool _open = false;
  int _sel = 0;
  final Set<int> _saved = {};
  final List<int> _bag = [];

  void _save() {
    HapticFeedback.lightImpact();
    setState(() {
      if (!_saved.remove(_sel)) _saved.add(_sel);
    });
  }

  @override
  Widget build(BuildContext context) {
    final it = _items[_sel];
    final saved = _saved.contains(_sel);
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    child: Row(
                      children: [
                        Container(width: 32, height: 32, decoration: _fGrad(const Color(0xFFFDE68A), const Color(0xFFA16207), 16)),
                        const SizedBox(width: 10),
                        const Text('햇살 드는 거실 · 20평', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                      ],
                    ),
                  ),
                  SizedBox(
                    height: 420,
                    child: PinchZoom(
                    semanticLabel: '집 사진',
                    spring: kSpring,
                    child: SizedBox(
                      height: 420,
                      child: Stack(
                        children: [
                          const HoldCompare(
                            semanticLabel: '꾸미기 전과 비교',
                            before: _FRoom(styled: false),
                            after: _FRoom(styled: true),
                            beforeLabel: '꾸미기 전',
                            afterLabel: '지금',
                            height: 420,
                          ),
                          Positioned.fill(
                            child: LayoutBuilder(
                              builder: (context, c) => Stack(
                                children: [
                                  for (var j = 0; j < _items.length; j++)
                                    Positioned(
                                      left: c.maxWidth * _items[j].$1 - 15,
                                      top: c.maxHeight * _items[j].$2 - 15,
                                      child: _FDot(
                                        label: '\${_items[j].$3} 정보',
                                        on: _open && _sel == j,
                                        onTap: () => setState(() {
                                          _sel = j;
                                          _open = true;
                                        }),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  ),
                  const Padding(
                    padding: EdgeInsets.only(top: 8),
                    child: Text('+ 를 누르면 물건 정보 · 꾹 누르면 꾸미기 전', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black38)),
                  ),
                ],
              ),
            ),
            _FSheet(
              open: _open,
              label: '물건 정보',
              onClose: () => setState(() => _open = false),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      TweenAnimationBuilder<double>(
                        key: ValueKey(_sel),
                        tween: Tween<double>(begin: 0.6, end: 1),
                        duration: const Duration(milliseconds: 600),
                        curve: Curves.elasticOut,
                        builder: (context, s, child) => Transform.rotate(angle: (1 - s) * -0.35, child: Transform.scale(scale: s, child: child)),
                        child: Container(width: 72, height: 72, decoration: _fGrad(const Color(0xFFE7E5E4), const Color(0xFFA8A29E), 14)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(it.$5, style: const TextStyle(fontSize: 12, color: Colors.black45)),
                            Text(it.$3, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                            Text(_fWon(it.$4), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                          ],
                        ),
                      ),
                      Semantics(
                        button: true,
                        toggled: saved,
                        label: '저장',
                        excludeSemantics: true,
                        onTap: _save,
                        child: GestureDetector(
                          onTap: _save,
                          child: AnimatedScale(
                            scale: saved ? 1.2 : 1,
                            duration: const Duration(milliseconds: 420),
                            curve: Curves.elasticOut,
                            child: Text(saved ? '🔖' : '📑', style: const TextStyle(fontSize: 26)),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _FBtn(
                    label: _bag.contains(_sel) ? '담았어요 ✓ · 장바구니 \${_bag.length}개' : '장바구니에 담기',
                    height: 52,
                    color: _bag.contains(_sel) ? const Color(0xFF2F9E44) : const Color(0xFF35C5F0),
                    ink: Colors.white,
                    onTap: () => setState(() {
                      if (!_bag.contains(_sel)) _bag.add(_sel);
                    }),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 그려 낸 거실. 꾸민 뒤에는 가구와 빛이 들어온다
class _FRoom extends StatelessWidget {
  const _FRoom({required this.styled});
  final bool styled;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final w = c.maxWidth;
        final h = c.maxHeight;
        Widget at(double x, double y, double bw, double bh, Decoration d) =>
            Positioned(left: w * x, top: h * y, width: w * bw, height: h * bh, child: DecoratedBox(decoration: d));
        return Stack(
          children: [
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    stops: const <double>[0, 0.62, 0.62, 1],
                    colors: styled
                        ? const [Color(0xFFEFE6DA), Color(0xFFEFE6DA), Color(0xFFC8A985), Color(0xFFC8A985)]
                        : const [Color(0xFFE5E7EB), Color(0xFFE5E7EB), Color(0xFFBFC5CC), Color(0xFFBFC5CC)],
                  ),
                ),
              ),
            ),
            at(
              0.42,
              0.14,
              0.30,
              0.26,
              BoxDecoration(
                gradient: styled ? const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFBAE6FD), Color(0xFFFDE68A)]) : null,
                color: styled ? null : const Color(0xFFD1D5DB),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(color: Colors.white70, width: 4),
              ),
            ),
            if (styled) ...[
              at(0.40, 0.82, 0.44, 0.10, const ShapeDecoration(color: Color(0xFFE9D5B7), shape: OvalBorder())),
              at(0.10, 0.60, 0.48, 0.22, const BoxDecoration(color: Color(0xFF8B9A7A), borderRadius: BorderRadius.all(Radius.circular(18)))),
              at(0.12, 0.56, 0.44, 0.14, const BoxDecoration(color: Color(0xFF9DAD8B), borderRadius: BorderRadius.all(Radius.circular(16)))),
              at(0.758, 0.22, 0.012, 0.40, const BoxDecoration(color: Color(0xFF3F3F46))),
              at(0.71, 0.22, 0.12, 0.10, const BoxDecoration(color: Color(0xFFFDE68A), borderRadius: BorderRadius.vertical(top: Radius.circular(40)))),
              at(0.08, 0.54, 0.10, 0.08, const BoxDecoration(color: Color(0xFFA16207), borderRadius: BorderRadius.vertical(bottom: Radius.circular(8)))),
              at(0.05, 0.41, 0.16, 0.14, const BoxDecoration(color: Color(0xFF4D7C0F), shape: BoxShape.circle)),
            ],
          ],
        );
      },
    );
  }
}
${WON}${GRAD}${BTN}${SHEET}${DOT}`),
  );

/* ───────────── 대화 분야 공통 ───────────── */

/** 대화방 머리: 동그라미 사진 + 이름 */
const HEAD = `
class _FHead extends StatelessWidget {
  const _FHead({required this.name, required this.sub, required this.color});
  final String name;
  final String sub;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      decoration: const BoxDecoration(color: Colors.white, border: Border(bottom: BorderSide(color: Color(0x0D000000)))),
      child: Row(
        children: [
          Container(width: 36, height: 36, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                Text(sub, style: const TextStyle(fontSize: 12, color: Colors.black45)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
`;

/** 오른쪽으로 밀면 답장, 꾹 누르면 반응 고르기 */
const BUBBLE = `
class _FBubble extends StatefulWidget {
  const _FBubble({super.key, required this.text, required this.me, required this.color, required this.reply, required this.react, required this.onReply, required this.onReact});
  final String text;
  final bool me;
  final Color color;
  final String? reply;
  final String? react;
  final VoidCallback? onReply;
  final ValueChanged<String>? onReact;

  @override
  State<_FBubble> createState() => _FBubbleState();
}

class _FBubbleState extends State<_FBubble> {
  static const _reacts = ['❤️', '😂', '😮', '😢', '👍', '🙏'];
  double _dx = 0;
  bool _drag = false;
  bool _armed = false;
  bool _menu = false;

  void _open() {
    HapticFeedback.mediumImpact();
    setState(() => _menu = true);
  }

  void _pick(String r) {
    HapticFeedback.lightImpact();
    widget.onReact?.call(r);
    setState(() => _menu = false);
  }

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final max = MediaQuery.sizeOf(context).width * 0.72;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: w.me ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          AnimatedSize(
            duration: const Duration(milliseconds: 240),
            curve: Curves.easeOutBack,
            child: !_menu
                ? const SizedBox.shrink()
                : Container(
                    margin: const EdgeInsets.only(bottom: 6),
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(99),
                      boxShadow: const [BoxShadow(color: Color(0x2E000000), blurRadius: 24, offset: Offset(0, 6))],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        for (final r in _reacts)
                          Semantics(
                            button: true,
                            label: '$r 반응',
                            excludeSemantics: true,
                            onTap: () => _pick(r),
                            child: GestureDetector(
                              onTap: () => _pick(r),
                              child: Padding(padding: const EdgeInsets.symmetric(horizontal: 4), child: Text(r, style: const TextStyle(fontSize: 22))),
                            ),
                          ),
                      ],
                    ),
                  ),
          ),
          Semantics(
            label: '\${w.me ? '내 말' : '받은 말'}: \${w.text}',
            hint: w.onReact == null ? null : '꾹 누르면 반응',
            onLongPress: w.onReact == null ? null : _open,
            child: GestureDetector(
              onTap: _menu ? () => setState(() => _menu = false) : null,
              onLongPress: w.onReact == null ? null : _open,
              onHorizontalDragStart: w.onReply == null ? null : (_) => setState(() => _drag = true),
              onHorizontalDragUpdate: w.onReply == null
                  ? null
                  : (d) {
                      final v = (_dx + d.delta.dx * 0.7).clamp(0.0, 90.0);
                      if (v >= 60 && !_armed) {
                        _armed = true;
                        HapticFeedback.selectionClick();
                      }
                      if (v < 60) _armed = false;
                      setState(() => _dx = v);
                    },
              onHorizontalDragEnd: w.onReply == null
                  ? null
                  : (_) {
                      if (_dx >= 60) w.onReply!();
                      setState(() {
                        _dx = 0;
                        _drag = false;
                        _armed = false;
                      });
                    },
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned(
                    left: -26,
                    top: 0,
                    bottom: 0,
                    child: Center(
                      child: Opacity(opacity: (_dx / 60).clamp(0.0, 1.0), child: const Text('↩', style: TextStyle(fontSize: 18, color: Colors.black38))),
                    ),
                  ),
                  AnimatedContainer(
                    duration: Duration(milliseconds: _drag ? 0 : 420),
                    curve: Curves.elasticOut,
                    transform: Matrix4.translationValues(_dx, 0, 0),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: w.me ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                      children: [
                        if (w.reply != null)
                          Container(
                            constraints: BoxConstraints(maxWidth: max * 0.85),
                            margin: const EdgeInsets.only(bottom: 2),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                            decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.05), borderRadius: BorderRadius.circular(12)),
                            child: Text('↩ \${w.reply}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: Colors.black45)),
                          ),
                        Container(
                          constraints: BoxConstraints(maxWidth: max),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(color: w.me ? w.color : const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(18)),
                          child: Text(w.text, style: TextStyle(fontSize: 15, height: 1.35, color: w.me ? Colors.white : const Color(0xFF191F28))),
                        ),
                      ],
                    ),
                  ),
                  if (w.react != null)
                    Positioned(
                      bottom: -12,
                      left: w.me ? 0 : null,
                      right: w.me ? null : 0,
                      child: TweenAnimationBuilder<double>(
                        key: ValueKey(w.react),
                        tween: Tween<double>(begin: 0, end: 1),
                        duration: const Duration(milliseconds: 460),
                        curve: Curves.elasticOut,
                        builder: (context, s, child) => Transform.scale(scale: s, child: child),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(99),
                            boxShadow: const [BoxShadow(color: Color(0x22000000), blurRadius: 4)],
                          ),
                          child: Text(w.react!, style: const TextStyle(fontSize: 14)),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`;

/** 상대가 쓰는 중: 점 세 개가 차례로 튄다 */
const TYPING = `
class _FTyping extends StatefulWidget {
  const _FTyping();

  @override
  State<_FTyping> createState() => _FTypingState();
}

class _FTypingState extends State<_FTyping> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 800))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(18)),
        child: Semantics(
          label: '입력 중',
          child: AnimatedBuilder(
            animation: _c,
            builder: (context, _) => Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var j = 0; j < 3; j++)
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 2),
                    child: Transform.translate(
                      offset: Offset(0, -4 * math.sin(((_c.value - j * 0.18) % 1) * math.pi)),
                      child: Container(width: 6, height: 6, decoration: const BoxDecoration(color: Colors.black38, shape: BoxShape.circle)),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
`;

/** 글 쓰는 줄: 쓰면 보내기 버튼에 색이 든다. 답장할 말이 있으면 위에 붙는다 */
const COMPOSER = `
class _FComposer extends StatefulWidget {
  const _FComposer({required this.color, required this.hint, required this.reply, required this.onClearReply, required this.onSend});
  final Color color;
  final String hint;
  final String? reply;
  final VoidCallback? onClearReply;
  final ValueChanged<String> onSend;

  @override
  State<_FComposer> createState() => _FComposerState();
}

class _FComposerState extends State<_FComposer> {
  final _text = TextEditingController();

  @override
  void initState() {
    super.initState();
    _text.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _go() {
    final t = _text.text.trim();
    if (t.isEmpty) return;
    widget.onSend(t);
    _text.clear();
  }

  @override
  Widget build(BuildContext context) {
    final on = _text.text.trim().isNotEmpty;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: Color(0x0D000000)))),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedSize(
            duration: const Duration(milliseconds: 220),
            child: widget.reply == null
                ? const SizedBox(width: double.infinity, height: 0)
                : Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(10)),
                    child: Row(
                      children: [
                        Text('답장  ', style: TextStyle(color: widget.color, fontWeight: FontWeight.w700, fontSize: 13)),
                        Expanded(child: Text(widget.reply!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Colors.black54))),
                        Semantics(
                          button: true,
                          label: '답장 취소',
                          excludeSemantics: true,
                          onTap: widget.onClearReply,
                          child: GestureDetector(
                            onTap: widget.onClearReply,
                            child: const Padding(padding: EdgeInsets.all(4), child: Text('✕', style: TextStyle(color: Colors.black38))),
                          ),
                        ),
                      ],
                    ),
                  ),
          ),
          Row(
            children: [
              Expanded(
                child: Container(
                  height: 40,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  alignment: Alignment.centerLeft,
                  decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(20)),
                  child: TextField(
                    controller: _text,
                    onSubmitted: (_) => _go(),
                    textInputAction: TextInputAction.send,
                    decoration: InputDecoration.collapsed(hintText: widget.hint, hintStyle: const TextStyle(color: Colors.black38)),
                    style: const TextStyle(fontSize: 15),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Semantics(
                button: true,
                label: '보내기',
                excludeSemantics: true,
                onTap: _go,
                child: GestureDetector(
                  onTap: _go,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    width: 40,
                    height: 40,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: on ? widget.color : const Color(0xFFD1D6DB), shape: BoxShape.circle),
                    child: const Text('↑', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w700)),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
`;

/** 가운데 작은 날짜 글씨 */
const DAY = `
class _FDay extends StatelessWidget {
  const _FDay(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Text(text, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12, color: Colors.black38)),
    );
  }
}
`;

/** 대화 목록 관리: 보내면 잠시 뒤 상대가 쓰는 중 → 답 */
const CHAT_STATE = `
  final List<(int, bool, String, String?, String?)> _msgs = [];
  final _scroll = ScrollController();
  final List<Timer> _timers = [];
  int _n = 100;
  int _k = 0;
  bool _typing = false;

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    _scroll.dispose();
    super.dispose();
  }

  void _down() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) _scroll.animateTo(_scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    });
  }

  void _push(bool me, String text, String? reply) {
    setState(() => _msgs.add((_n++, me, text, reply, null)));
    _down();
  }

  void _send(String text, String? reply, List<String> answers) {
    HapticFeedback.lightImpact();
    _push(true, text, reply);
    _timers
      ..add(Timer(const Duration(milliseconds: 500), () {
        if (!mounted) return;
        setState(() => _typing = true);
        _down();
      }))
      ..add(Timer(const Duration(milliseconds: 1700), () {
        if (!mounted) return;
        HapticFeedback.selectionClick();
        setState(() => _typing = false);
        _push(false, answers[_k++ % answers.length], null);
      }));
  }

  void _react(int id, String e) {
    final i = _msgs.indexWhere((m) => m.$1 == id);
    if (i < 0) return;
    final m = _msgs[i];
    setState(() => _msgs[i] = (m.$1, m.$2, m.$3, m.$4, m.$5 == e ? null : e));
  }
`;

/* ───────────── 채팅: 밀어서 답장, 꾹 눌러 반응, 당겨서 지난 대화 ───────────── */

const chat = () =>
  frame(
    ["rubber-band-refresh"],
    [ASYNC, MATH],
    stateful(`${CHAT_STATE}
  static const _color = Color(0xFF3182F6);
  static const _answers = ['오 좋아!', 'ㅋㅋㅋ 그러자', '그럼 그때 봐 👋'];
  String? _reply;
  bool _older = false;

  @override
  void initState() {
    super.initState();
    _msgs.addAll(const [
      (1, false, '이번 주말에 시간 돼?', null, null),
      (2, true, '토요일 오후는 괜찮아!', null, null),
      (3, false, '그럼 2시에 공원 앞에서 보자', null, null),
      (4, false, '돗자리는 내가 챙길게 🧺', null, null),
      (5, true, '좋아 나는 간식 챙겨 갈게', null, null),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const _FHead(name: '민지', sub: '방금 전 활동', color: Color(0xFFFDA4AF)),
            Expanded(
              child: RubberBandRefresh(
                spring: kSpring,
                onRefresh: () async {
                  await Future<void>.delayed(const Duration(milliseconds: 700));
                  if (mounted) setState(() => _older = true);
                },
                child: ListView(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                  children: [
                    if (_older) ...[
                      const _FDay('어제'),
                      _FBubble(
                        text: '어제 보낸 사진 봤어?',
                        me: false,
                        color: _color,
                        reply: null,
                        react: null,
                        onReply: () => setState(() => _reply = '어제 보낸 사진 봤어?'),
                        onReact: null,
                      ),
                    ],
                    const _FDay('오늘'),
                    for (final m in _msgs)
                      _FBubble(
                        key: ValueKey(m.$1),
                        text: m.$3,
                        me: m.$2,
                        color: _color,
                        reply: m.$4,
                        react: m.$5,
                        onReply: () => setState(() => _reply = m.$3),
                        onReact: (e) => _react(m.$1, e),
                      ),
                    if (_typing) const _FTyping(),
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Text('말풍선을 오른쪽으로 밀면 답장 · 꾹 누르면 반응', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black26)),
                    ),
                  ],
                ),
              ),
            ),
            _FComposer(
              color: _color,
              hint: '메시지 보내기',
              reply: _reply,
              onClearReply: () => setState(() => _reply = null),
              onSend: (t) {
                _send(t, _reply, _answers);
                setState(() => _reply = null);
              },
            ),
          ],
        ),
      ),
    );
  }
}
${HEAD}${BUBBLE}${TYPING}${COMPOSER}${DAY}`),
  );

/* ───────────── AI 비서: 생각하는 동안 빛 흐르는 줄 → 한 글자씩 답, 꾹 눌러 다시 쓰기 ───────────── */

const ai = () =>
  frame(
    ["skeleton-shimmer", "streaming-text", "context-menu"],
    [ASYNC],
    stateful(`  static const _color = Color(0xFF7C3AED);
  static const _answers = {
    '주말 나들이 코스 짜 줘': [
      '토요일 하루 코스예요.\\n1. 오전 10시 강변 자전거 길 (1시간)\\n2. 점심은 시장 국숫집\\n3. 오후엔 작은 미술관과 카페\\n해 질 녘 다리 위 노을로 마무리하면 좋아요.',
      '느긋한 코스로 다시 짰어요.\\n1. 늦은 아침 브런치\\n2. 식물원 온실 산책\\n3. 책방에서 한 시간\\n걷는 거리가 짧아서 편해요.',
    ],
    '이메일 공손하게 고쳐 줘': [
      '이렇게 바꿔 보면 어떨까요?\\n"안녕하세요. 요청하신 자료를 첨부해 드립니다. 확인해 주시면 감사하겠습니다."',
      '조금 더 부드럽게:\\n"바쁘신 중에 죄송합니다. 말씀하신 자료를 보내 드려요. 편하실 때 봐 주세요."',
    ],
    '냉장고 재료로 저녁 메뉴': [
      '달걀, 대파, 밥이 있다면 대파 달걀볶음밥 어때요? 10분이면 돼요.',
      '두부와 김치가 있다면 김치 두부 조림도 좋아요. 밥 한 공기 뚝딱이에요.',
    ],
  };
  final List<(int, String, int, bool)> _items = [];
  final _scroll = ScrollController();
  final List<Timer> _timers = [];
  int _n = 1;

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    _scroll.dispose();
    super.dispose();
  }

  void _set(int id, int dv, bool thinking) {
    final i = _items.indexWhere((x) => x.$1 == id);
    if (i < 0) return;
    final x = _items[i];
    setState(() => _items[i] = (x.$1, x.$2, x.$3 + dv, thinking));
  }

  void _think(int id) {
    _timers.add(Timer(const Duration(milliseconds: 1100), () {
      if (mounted) _set(id, 0, false);
    }));
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) _scroll.animateTo(_scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    });
  }

  void _ask(String q) {
    HapticFeedback.lightImpact();
    final id = _n++;
    setState(() => _items.add((id, q, 0, true)));
    _think(id);
  }

  void _again(int id) {
    HapticFeedback.selectionClick();
    _set(id, 1, true);
    _think(id);
  }

  Widget _turn((int, String, int, bool) it) {
    final list = _answers[it.$2] ?? ['"\${it.$2}"에 대해 정리해 볼게요. 핵심은 세 가지예요: 지금 할 일, 나중에 할 일, 하지 않아도 될 일.'];
    final a = list[it.$3 % list.length];
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Align(
            alignment: Alignment.centerRight,
            child: Container(
              constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.75),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(color: _color, borderRadius: BorderRadius.circular(18)),
              child: Text(it.$2, style: const TextStyle(color: Colors.white, fontSize: 15)),
            ),
          ),
          const SizedBox(height: 12),
          if (it.$4)
            const Padding(
              padding: EdgeInsets.only(right: 40),
              child: Shimmer(semanticLabel: '답을 생각하는 중', child: SkeletonText(lines: 3)),
            )
          else
            TactileContextMenu(
              actions: [
                TactileMenuAction(label: '다시 쓰기', icon: Icons.refresh, onTap: () => _again(it.$1)),
                TactileMenuAction(label: '복사', icon: Icons.copy, onTap: HapticFeedback.lightImpact),
              ],
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(color: const Color(0xFFF5F3FF), borderRadius: BorderRadius.circular(18)),
                child: StreamingText(key: ValueKey('\${it.$1}-\${it.$3}'), text: a, style: const TextStyle(fontSize: 15, height: 1.55)),
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Expanded(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                children: [
                  if (_items.isEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 40),
                      child: Column(
                        children: [
                          Container(
                            width: 56,
                            height: 56,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFA78BFA), Color(0xFF7C3AED)]),
                            ),
                          ),
                          const SizedBox(height: 16),
                          const Text('무엇을 도와드릴까요?', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                        ],
                      ),
                    ),
                  for (final it in _items) _turn(it),
                  if (_items.isNotEmpty) const Text('답을 꾹 누르면 다시 쓰기', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: Colors.black26)),
                ],
              ),
            ),
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                children: [
                  for (final q in _answers.keys)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: Semantics(
                        button: true,
                        label: q,
                        excludeSemantics: true,
                        onTap: () => _ask(q),
                        child: GestureDetector(
                          onTap: () => _ask(q),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(border: Border.all(color: Colors.black12), borderRadius: BorderRadius.circular(99)),
                            child: Text(q, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            _FComposer(color: _color, hint: '무엇이든 물어보세요', reply: null, onClearReply: null, onSend: _ask),
          ],
        ),
      ),
    );
  }
}
${COMPOSER}`),
  );

/* ───────────── 중고거래: 물건 카드를 위에 둔 대화, 밀어서 보내기 ───────────── */

const market = () =>
  frame(
    ["slide-to-act"],
    [ASYNC, MATH],
    stateful(`${CHAT_STATE}
  static const _color = Color(0xFFFF6F0F);
  bool _paid = false;

  @override
  void initState() {
    super.initState();
    _msgs.addAll(const [
      (1, true, '안녕하세요! 자전거 아직 있나요?', null, null),
      (2, false, '네 있어요 😊 오늘 저녁 가능해요', null, null),
      (3, false, '역 2번 출구 앞에서 7시 어때요?', null, null),
      (4, true, '좋아요! 그때 뵐게요', null, null),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const _FHead(name: '자전거 판매자', sub: '매너 온도 38.2℃', color: Color(0xFFFDBA74)),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0x0D000000)))),
              child: Row(
                children: [
                  Container(width: 48, height: 48, decoration: BoxDecoration(gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF94A3B8), Color(0xFF334155)]), borderRadius: BorderRadius.circular(8))),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            TweenAnimationBuilder<double>(
                              key: ValueKey(_paid),
                              tween: Tween<double>(begin: 0.6, end: 1),
                              duration: const Duration(milliseconds: 460),
                              curve: Curves.elasticOut,
                              builder: (context, s, child) => Transform.scale(scale: s, child: child),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(color: _paid ? const Color(0xFF191F28) : const Color(0xFFE7F5EC), borderRadius: BorderRadius.circular(4)),
                                child: Text(_paid ? '거래 완료' : '예약 중', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: _paid ? Colors.white : const Color(0xFF2F9E44))),
                              ),
                            ),
                            const SizedBox(width: 6),
                            const Expanded(child: Text('출퇴근용 접이식 자전거', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                          ],
                        ),
                        const Text('30,000원', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                children: [
                  for (final m in _msgs)
                    _FBubble(
                      key: ValueKey(m.$1),
                      text: m.$3,
                      me: m.$2,
                      color: _color,
                      reply: m.$4,
                      react: m.$5,
                      onReply: null,
                      onReact: (e) => _react(m.$1, e),
                    ),
                  if (_typing) const _FTyping(),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: _paid
                  ? Container(
                      height: 56,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(28)),
                      child: const Text('30,000원을 보냈어요', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Colors.black54)),
                    )
                  : SlideToAct(
                      label: '밀어서 30,000원 보내기',
                      completedLabel: '보냈어요',
                      color: _color,
                      spring: kSpring,
                      onCompleted: () {
                        setState(() => _paid = true);
                        _push(true, '💸 30,000원 보냈어요', null);
                      },
                    ),
            ),
            _FComposer(color: _color, hint: '메시지 보내기', reply: null, onClearReply: null, onSend: (t) => _send(t, null, const ['네 확인했어요!', '감사합니다 🙏'])),
          ],
        ),
      ),
    );
  }
}
${HEAD}${BUBBLE}${TYPING}${COMPOSER}`),
  );

/* ───────────── 모임: 관심사 카드 → 가입 → 그 자리에서 대화방 ───────────── */

const club = () =>
  frame(
    ["snap-carousel", "morphing-action-button"],
    [ASYNC],
    stateful(`  static const _clubs = [
    ('토요일 아침 달리기', '운동', 38, Color(0xFF22C55E), Color(0xFF14532D)),
    ('한 달 한 권 책 모임', '독서', 21, Color(0xFFF59E0B), Color(0xFF78350F)),
    ('동네 보드게임', '게임', 54, Color(0xFF6366F1), Color(0xFF1E1B4B)),
    ('필름 사진 산책', '사진', 17, Color(0xFFEC4899), Color(0xFF500724)),
  ];
  static const _tags = ['전체', '운동', '독서', '게임', '사진'];
  static const _welcome = ['새로 오신 분 환영해요! 🎉', '이번 주 토요일 7시에 만나요', '처음엔 가볍게 와서 인사만 해도 돼요'];
  String _tag = '전체';
  int? _room;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  Widget _card((String, String, int, Color, Color) c) {
    final j = _clubs.indexOf(c);
    return Container(
      decoration: _fGrad(c.$4, c.$5, 24),
      padding: const EdgeInsets.all(20),
      alignment: Alignment.bottomLeft,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(99)),
            child: Text(c.$2, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
          ),
          const SizedBox(height: 8),
          Text(c.$1, style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800, height: 1.2)),
          Text('멤버 \${c.$3}명 · 이번 주 모임 있음', style: const TextStyle(color: Colors.white70, fontSize: 13)),
          const SizedBox(height: 16),
          MorphingActionButton(
            label: '가입하기',
            successLabel: '가입했어요',
            color: Colors.white,
            labelColor: const Color(0xFF191F28),
            height: 48,
            spring: kSpring,
            onPressed: () async {
              await Future<void>.delayed(const Duration(milliseconds: 900));
              // 가입이 끝나면 카드가 그대로 대화방으로 펼쳐진다
              _t = Timer(const Duration(milliseconds: 600), () {
                if (mounted) setState(() => _room = j);
              });
            },
          ),
        ],
      ),
    );
  }

  Widget _roomView(int r) {
    final c = _clubs[r];
    return ColoredBox(
      color: Colors.white,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            decoration: _fGrad(c.$4, c.$5, 0),
            padding: const EdgeInsets.fromLTRB(8, 8, 16, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                IconButton(
                  tooltip: '닫기',
                  onPressed: () {
                    HapticFeedback.selectionClick();
                    setState(() => _room = null);
                  },
                  icon: const Icon(Icons.arrow_back_ios_new, color: Colors.white, size: 20),
                ),
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Text(c.$1, style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
                ),
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Text('방금 가입했어요 · \${c.$3 + 1}명', style: const TextStyle(color: Colors.white70, fontSize: 13)),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (var j = 0; j < _welcome.length; j++)
                  TweenAnimationBuilder<double>(
                    tween: Tween<double>(begin: 0, end: 1),
                    duration: Duration(milliseconds: 400 + j * 250),
                    curve: Curves.easeOut,
                    builder: (context, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 10 * (1 - v)), child: child)),
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 10),
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(color: const Color(0xFFF2F4F6), borderRadius: BorderRadius.circular(18)),
                      child: Text(_welcome[j], style: const TextStyle(fontSize: 15)),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = _clubs.where((c) => _tag == '전체' || c.$2 == _tag).toList();
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                padding: const EdgeInsets.only(top: 8, bottom: 24),
                children: [
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 16),
                    child: Text('관심 있는 모임', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 36,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      children: [
                        for (final t in _tags)
                          Padding(
                            padding: const EdgeInsets.only(right: 6),
                            child: Center(child: _FChip(label: t, on: t == _tag, onTap: () => setState(() => _tag = t))),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  SnapCarousel(
                    key: ValueKey(_tag),
                    itemCount: list.length,
                    height: 380,
                    viewportFraction: 0.78,
                    semanticLabel: '모임',
                    spring: kSpring,
                    itemBuilder: (context, j) => _card(list[j]),
                  ),
                ],
              ),
            ),
            Positioned.fill(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 380),
                switchInCurve: Curves.easeOutBack,
                transitionBuilder: (c, a) => ScaleTransition(scale: Tween<double>(begin: 0.85, end: 1).animate(a), child: FadeTransition(opacity: a, child: c)),
                child: _room == null ? const SizedBox.shrink() : KeyedSubtree(key: ValueKey(_room), child: _roomView(_room!)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${GRAD}${CHIP}`),
  );

/* ───────────── 데이팅: 카드를 넘기고, 서로 좋아하면 축하 ───────────── */

const dating = () =>
  frame(
    ["swipe-card-deck", "expandable-tile", "confetti-burst"],
    [ASYNC],
    stateful(`  static const _people = [
    ('서연', 28, ['등산', '커피', '고양이'], Color(0xFFFDA4AF), Color(0xFFBE123C), '주말마다 낮은 산을 올라요. 내려와서 마시는 커피가 제일 좋아요.', false),
    ('지후', 30, ['요리', '여행'], Color(0xFF93C5FD), Color(0xFF1D4ED8), '냉장고 털어서 요리하는 걸 좋아해요. 같이 먹을 사람 구해요.', true),
    ('하은', 27, ['사진', '전시'], Color(0xFFC4B5FD), Color(0xFF6D28D9), '필름 카메라 들고 골목 걷는 게 취미예요.', false),
    ('도윤', 31, ['달리기', '음악'], Color(0xFF86EFAC), Color(0xFF15803D), '아침 달리기 하고 하루를 시작해요.', false),
  ];
  var _deck = GlobalKey<SwipeCardDeckState<(String, int, List<String>, Color, Color, String, bool)>>();
  final _confetti = GlobalKey<ConfettiBurstState>();
  int _seen = 0;
  int? _match;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  Widget _face((String, int, List<String>, Color, Color, String, bool) p) => Container(
        decoration: _fGrad(p.$4, p.$5, 24),
        clipBehavior: Clip.antiAlias,
        alignment: Alignment.bottomLeft,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(20, 60, 20, 20),
          decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Color(0xB3000000)])),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text.rich(
                TextSpan(
                  children: [
                    TextSpan(text: '\${p.$1} ', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                    TextSpan(text: '\${p.$2}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w600, color: Colors.white70)),
                  ],
                ),
                style: const TextStyle(color: Colors.white),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                children: [
                  for (final t in p.$3)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(99)),
                      child: Text(t, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
                    ),
                ],
              ),
            ],
          ),
        ),
      );

  Widget _round2(String label, String t, Color bg, Color ink, VoidCallback onTap) => Semantics(
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: onTap,
        child: GestureDetector(
          onTap: onTap,
          child: Container(
            width: 56,
            height: 56,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: bg, shape: BoxShape.circle, boxShadow: const [BoxShadow(color: Color(0x22000000), blurRadius: 16, offset: Offset(0, 4))]),
            child: Text(t, style: TextStyle(fontSize: 22, color: ink)),
          ),
        ),
      );

  Widget _matchView(int m) {
    final p = _people[m];
    Widget face(Color a, Color b, double from) => TweenAnimationBuilder<double>(
          tween: Tween<double>(begin: from, end: 0),
          duration: const Duration(milliseconds: 700),
          curve: Curves.elasticOut,
          builder: (context, x, child) => Transform.translate(offset: Offset(x, 0), child: Transform.rotate(angle: x / 600, child: child)),
          child: Container(
            width: 96,
            height: 96,
            decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [a, b]), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 4)),
          ),
        );
    return ColoredBox(
      color: const Color(0xF2E11D48),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                face(const Color(0xFFFDE68A), const Color(0xFFF59E0B), -120),
                face(p.$4, p.$5, 120),
              ],
            ),
            const SizedBox(height: 24),
            const Text('서로 좋아해요!', style: TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Text('\${p.$1}님도 회원님을 좋아해요', style: const TextStyle(color: Colors.white70, fontSize: 15)),
            const SizedBox(height: 32),
            _FBtn(label: '메시지 보내기', height: 52, color: Colors.white, ink: const Color(0xFFE11D48), onTap: () => setState(() => _match = null)),
            TextButton(onPressed: () => setState(() => _match = null), child: const Text('계속 둘러보기', style: TextStyle(color: Colors.white70))),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final top = _seen < _people.length ? _people[_seen] : null;
    return ConfettiBurst(
      key: _confetti,
      child: ColoredBox(
        color: Colors.white,
        child: SafeArea(
          bottom: false,
          child: Stack(
            children: [
              Positioned.fill(
                child: CustomScrollView(
                  slivers: [
                    SliverPadding(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                      // 화면이 남으면 버튼이 아래에 붙고, 모자라면 스크롤된다
                      sliver: SliverFillRemaining(
                        hasScrollBody: false,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Text('오늘의 소개', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 12),
                            SizedBox(
                              height: 430,
                              child: top == null
                                  ? Center(
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          const Text('오늘 소개를 다 봤어요', style: TextStyle(color: Colors.black54)),
                                          TextButton(
                                            onPressed: () => setState(() {
                                              _seen = 0;
                                              _deck = GlobalKey();
                                            }),
                                            child: const Text('다시 보기', style: TextStyle(color: Color(0xFFE11D48), fontWeight: FontWeight.w700)),
                                          ),
                                        ],
                                      ),
                                    )
                                  : SwipeCardDeck<(String, int, List<String>, Color, Color, String, bool)>(
                                      key: _deck,
                                      items: _people,
                                      spring: kSpring,
                                      builder: (context, p) => _face(p),
                                      onSwipe: (p, dir) {
                                        setState(() => _seen++);
                                        if (dir == SwipeDirection.right && p.$7) {
                                          _t = Timer(const Duration(milliseconds: 250), () {
                                            if (!mounted) return;
                                            setState(() => _match = _people.indexOf(p));
                                            _confetti.currentState?.burst(); // 터질 때 heavyImpact 가 함께 울린다
                                          });
                                        }
                                      },
                                    ),
                            ),
                            const Spacer(),
                            if (top != null) ...[
                              const SizedBox(height: 12),
                              ExpandableTile(
                                key: ValueKey(_seen),
                                color: Colors.white,
                                spring: kSpring,
                                title: Text('\${top.$1} 소개 더 보기', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                                child: Padding(
                                  padding: const EdgeInsets.only(bottom: 14),
                                  child: Text(top.$6, style: const TextStyle(fontSize: 14, height: 1.5, color: Colors.black54)),
                                ),
                              ),
                              const SizedBox(height: 12),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  _round2('패스', '✕', Colors.white, const Color(0xFF191F28), () => _deck.currentState?.swipe(SwipeDirection.left)),
                                  const SizedBox(width: 24),
                                  _round2('좋아요', '♥', const Color(0xFFE11D48), Colors.white, () => _deck.currentState?.swipe(SwipeDirection.right)),
                                ],
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Positioned.fill(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 300),
                  child: _match == null ? const SizedBox.shrink() : KeyedSubtree(key: ValueKey(_match), child: _matchView(_match!)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
${GRAD}${BTN}`),
  );

/* ───────────── 설문·투표: 한 화면 한 질문 → 결과 막대 ───────────── */

const survey = () =>
  frame(
    ["progress-ring"],
    [ASYNC],
    stateful(`  static const _qs = [
    ('점심 메뉴는?', ['국밥', '샐러드', '김밥', '짜장면'], [38, 17, 21, 24]),
    ('회식은 언제가 좋아요?', ['금요일 저녁', '수요일 점심', '안 해도 돼요'], [31, 22, 47]),
    ('사무실 온도는?', ['더 시원하게', '지금 딱 좋아요', '더 따뜻하게'], [29, 44, 27]),
  ];
  int _k = 0;
  final List<int> _picks = [];
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _pick(int j) {
    HapticFeedback.selectionClick();
    setState(() => _picks.add(j));
    _t = Timer(const Duration(milliseconds: 220), () {
      if (mounted) setState(() => _k++);
    });
  }

  Widget _question() {
    final q = _qs[_k];
    return Column(
      key: ValueKey(_k),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(q.$1, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        const SizedBox(height: 24),
        for (var j = 0; j < q.$2.length; j++)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Semantics(
              button: true,
              label: q.$2[j],
              excludeSemantics: true,
              onTap: () => _pick(j),
              child: GestureDetector(
                onTap: () => _pick(j),
                child: Container(
                  height: 56,
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  alignment: Alignment.centerLeft,
                  decoration: BoxDecoration(border: Border.all(color: Colors.black12), borderRadius: BorderRadius.circular(16)),
                  child: Text(q.$2[j], style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _result() {
    return Column(
      key: const ValueKey('r'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            const ProgressRing(
              progress: 0.68,
              size: 72,
              semanticLabel: '참여율 68%',
              child: Text('68%', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('팀 34명 중 23명 참여', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                  TextButton(
                    style: TextButton.styleFrom(padding: EdgeInsets.zero),
                    onPressed: () => setState(() {
                      _k = 0;
                      _picks.clear();
                    }),
                    child: const Text('다시 하기', style: TextStyle(fontWeight: FontWeight.w600)),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        for (var qi = 0; qi < _qs.length; qi++) ...[
          Padding(
            padding: const EdgeInsets.only(top: 12, bottom: 8),
            child: Text(_qs[qi].$1, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
          ),
          for (var j = 0; j < _qs[qi].$2.length; j++)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  height: 36,
                  color: const Color(0xFFF2F4F6),
                  child: Stack(
                    children: [
                      TweenAnimationBuilder<double>(
                        tween: Tween<double>(begin: 0, end: _qs[qi].$3[j] / 100),
                        duration: Duration(milliseconds: 700 + qi * 150 + j * 50),
                        curve: Curves.easeOutBack,
                        builder: (context, v, _) => FractionallySizedBox(
                          widthFactor: v.clamp(0.0, 1.0),
                          heightFactor: 1,
                          alignment: Alignment.centerLeft,
                          child: ColoredBox(color: _picks.length > qi && _picks[qi] == j ? const Color(0xFFA9CDFF) : const Color(0xFFD1D6DB)),
                        ),
                      ),
                      Positioned.fill(
                        child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                '\${_qs[qi].$2[j]}\${_picks.length > qi && _picks[qi] == j ? ' · 내 선택' : ''}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(fontSize: 14, fontWeight: _picks.length > qi && _picks[qi] == j ? FontWeight.w800 : FontWeight.w600, color: const Color(0xFF191F28)),
                              ),
                            ),
                            Text('\${_qs[qi].$3[j]}%', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.black54)),
                          ],
                        ),
                      ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final done = _k >= _qs.length;
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(3),
              child: Container(
                height: 6,
                color: const Color(0xFFF2F4F6),
                alignment: Alignment.centerLeft,
                child: AnimatedFractionallySizedBox(
                  duration: const Duration(milliseconds: 420),
                  curve: Curves.easeOutBack,
                  widthFactor: (_k / _qs.length).clamp(0.0, 1.0),
                  child: const ColoredBox(color: Color(0xFF3182F6), child: SizedBox.expand()),
                ),
              ),
            ),
            const SizedBox(height: 8),
            Text(done ? '결과' : '\${_k + 1} / \${_qs.length}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black38)),
            const SizedBox(height: 16),
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 320),
              transitionBuilder: (c, a) => SlideTransition(
                position: Tween<Offset>(begin: const Offset(0.2, 0), end: Offset.zero).animate(a),
                child: FadeTransition(opacity: a, child: c),
              ),
              child: done ? _result() : _question(),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 취업: 공고 카드 넘기기 → 한 번에 지원 → 진행 단계 ───────────── */

const jobs = () =>
  frame(
    ["swipe-card-deck", "morphing-action-button", "live-tracker"],
    [ASYNC],
    stateful(`  static const _jobs = [
    ('동네 빵집 연구소', '모바일 앱 디자이너', '연 4,200만', '판교 · 경력 2년+', Color(0xFFF59E0B)),
    ('초록 물류', '프런트엔드 개발자', '연 5,000만', '성수 · 경력 3년+', Color(0xFF10B981)),
    ('하늘 여행사', '서비스 기획자', '연 4,600만', '을지로 · 신입 가능', Color(0xFF3B82F6)),
  ];
  final _deck = GlobalKey<SwipeCardDeckState<(String, String, String, String, Color)>>();
  final List<Timer> _timers = [];
  int _seen = 0;
  int? _applied;
  int _step = 0;

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    super.dispose();
  }

  Future<void> _apply() async {
    final j = _seen;
    await Future<void>.delayed(const Duration(milliseconds: 900));
    if (!mounted) return;
    setState(() {
      _applied = j;
      _step = 1;
    });
    _timers
      ..add(Timer(const Duration(milliseconds: 1700), () {
        if (!mounted) return;
        HapticFeedback.lightImpact();
        setState(() => _step = 2);
      }))
      // 지원한 카드는 저장 쪽으로 날아가고 다음 공고가 올라온다
      ..add(Timer(const Duration(milliseconds: 1200), () => _deck.currentState?.swipe(SwipeDirection.right)));
  }

  @override
  Widget build(BuildContext context) {
    final left = _seen < _jobs.length;
    return ColoredBox(
      color: const Color(0xFFF7F8FA),
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            const Text('나에게 맞는 공고', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
            SizedBox(
              height: 260,
              child: left
                  ? SwipeCardDeck<(String, String, String, String, Color)>(
                      key: _deck,
                      items: _jobs,
                      likeLabel: '저장',
                      passLabel: '넘기기',
                      spring: kSpring,
                      onSwipe: (j, dir) => setState(() => _seen++),
                      builder: (context, j) => Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(22),
                          boxShadow: const [BoxShadow(color: Color(0x12000000), blurRadius: 24, offset: Offset(0, 6))],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 44,
                              height: 44,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(color: j.$5, borderRadius: BorderRadius.circular(12)),
                              child: Text(j.$1.characters.first, style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
                            ),
                            const SizedBox(height: 12),
                            Text(j.$1, style: const TextStyle(fontSize: 13, color: Colors.black54)),
                            Text(j.$2, style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 8),
                            Text('\${j.$4} · \${j.$3}', style: const TextStyle(fontSize: 14, color: Colors.black54)),
                          ],
                        ),
                      ),
                    )
                  : Container(
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(22)),
                      child: const Text('새 공고가 오면 알려 드릴게요', style: TextStyle(color: Colors.black45)),
                    ),
            ),
            const SizedBox(height: 12),
            if (left)
              MorphingActionButton(
                label: '이력서로 바로 지원',
                successLabel: '지원 완료',
                color: const Color(0xFF191F28),
                resetAfter: const Duration(milliseconds: 1600),
                spring: kSpring,
                onPressed: _apply,
              ),
            if (_applied != null)
              Container(
                margin: const EdgeInsets.only(top: 20),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('\${_jobs[_applied!].$1} · \${_jobs[_applied!].$2}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 12),
                    LiveTracker(steps: const ['지원', '서류 확인', '면접', '결과'], current: _step, color: const Color(0xFF20C997), spring: kSpring),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 학교·학원: 알림장을 눌러 확인 도장 ───────────── */

const school = () =>
  frame(
    ["expandable-tile"],
    [],
    stateful(`  static const _notes = [
    ('내일 현장 체험 학습', '도시락과 물을 챙겨 주세요. 8시 40분까지 등교해요.', '3학년 2반 담임'),
    ('수학 학원 보강 안내', '목요일 수업이 토요일 오전 10시로 바뀌었어요.', '수학 학원'),
    ('급식 알레르기 조사', '금요일까지 알레르기 정보를 보내 주세요.', '보건실'),
  ];
  final Set<int> _ok = {};

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFFF7F8FA),
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Row(
              children: [
                Container(width: 44, height: 44, decoration: _fGrad(const Color(0xFFFDE68A), const Color(0xFFF59E0B), 22)),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('하늘이의 알림장', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                    Text('새 알림 \${_notes.length - _ok.length}개', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 16),
            for (var j = 0; j < _notes.length; j++)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_notes[j].$3, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.black45)),
                        const SizedBox(height: 2),
                        Padding(
                          padding: const EdgeInsets.only(right: 72),
                          child: Text(_notes[j].$1, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                        ),
                        const SizedBox(height: 4),
                        Text(_notes[j].$2, style: const TextStyle(fontSize: 14, height: 1.5, color: Colors.black54)),
                        if (!_ok.contains(j)) ...[
                          const SizedBox(height: 12),
                          TextButton(
                            style: TextButton.styleFrom(
                              backgroundColor: const Color(0xFFFFF4E5),
                              foregroundColor: const Color(0xFFE8590C),
                              minimumSize: const Size(0, 40),
                              padding: const EdgeInsets.symmetric(horizontal: 16),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                            ),
                            onPressed: () {
                              HapticFeedback.mediumImpact();
                              setState(() => _ok.add(j));
                            },
                            child: const Text('확인했어요'),
                          ),
                        ],
                      ],
                    ),
                    if (_ok.contains(j))
                      Positioned(
                        right: 0,
                        top: 0,
                        child: TweenAnimationBuilder<double>(
                          tween: Tween<double>(begin: 0, end: 1),
                          duration: const Duration(milliseconds: 420),
                          curve: Curves.easeOutBack,
                          builder: (context, v, child) => Opacity(
                            opacity: v.clamp(0.0, 1.0),
                            child: Transform.rotate(angle: -0.25 - (1 - v) * 0.3, child: Transform.scale(scale: 2.4 - 1.4 * v, child: child)),
                          ),
                          child: Container(
                            width: 64,
                            height: 64,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: const Color(0xFFE03131), width: 3)),
                            child: const Text('확인', style: TextStyle(color: Color(0xFFE03131), fontSize: 15, fontWeight: FontWeight.w800)),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            const SizedBox(height: 8),
            ExpandableTile(
              color: Colors.white,
              spring: kSpring,
              title: const Text('오늘 시간표', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              child: Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (final (j, s) in const ['국어', '수학', '과학', '체육', '음악'].indexed)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 2),
                        child: Text('\${j + 1}교시 · $s', style: const TextStyle(fontSize: 14, color: Colors.black54)),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${GRAD}`),
  );

/* ───────────── 미디어 분야 ───────────── */

const PHYSICS = "import 'package:flutter/physics.dart';";

/* ───────────── 영상: 끌어서 작은 창으로, 둘러보는 동안 계속 재생 ───────────── */

const video = () =>
  frame(
    ["skeleton-shimmer"],
    [ASYNC, PHYSICS],
    stateful(
      `  static const _videos = [
    ('새벽의 추적자 1화', '드라마 채널', '52:10', Color(0xFF1E3A8A), Color(0xFF0F172A)),
    ('우리 동네 요리왕 · 김치찌개 편', '예능 채널', '18:42', Color(0xFFEA580C), Color(0xFF7C2D12)),
    ('바다 건너 일주일 · 첫날', '여행 채널', '24:05', Color(0xFF0891B2), Color(0xFF164E63)),
    ('5분 만에 끝내는 스트레칭', '운동 채널', '5:12', Color(0xFF16A34A), Color(0xFF14532D)),
    ('고양이가 상자를 좋아하는 이유', '동물 채널', '9:30', Color(0xFFCA8A04), Color(0xFF713F12)),
  ];
  // 0 = 크게, 1 = 작은 창
  late final AnimationController _p = AnimationController.unbounded(vsync: this)..addListener(() => setState(() {}));
  bool _loading = true;
  bool _mini = false;
  int? _cur;
  int _sec = 0;
  Timer? _load;
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    _load = Timer(const Duration(milliseconds: 900), () {
      if (mounted) setState(() => _loading = false);
    });
  }

  @override
  void dispose() {
    _load?.cancel();
    _tick?.cancel();
    _p.dispose();
    super.dispose();
  }

  void _to(bool m, [double v = 0]) {
    if (m != _mini) HapticFeedback.selectionClick();
    _mini = m;
    if (MediaQuery.disableAnimationsOf(context)) {
      _p.value = m ? 1 : 0;
    } else {
      _p.animateWith(SpringSimulation(kSpring, _p.value, m ? 1 : 0, v));
    }
  }

  void _open(int j) {
    HapticFeedback.lightImpact();
    _tick?.cancel();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _sec++);
    });
    _p.value = 0;
    setState(() {
      _cur = j;
      _sec = 0;
      _mini = false;
    });
  }

  void _close() {
    HapticFeedback.selectionClick();
    _tick?.cancel();
    setState(() => _cur = null);
  }

  Widget _skeleton() => const Padding(
        padding: EdgeInsets.only(bottom: 20),
        child: Shimmer(
          semanticLabel: '불러오는 중',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AspectRatio(aspectRatio: 16 / 9, child: SkeletonBox(radius: 0)),
              SizedBox(height: 12),
              Padding(
                padding: EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SkeletonBox(width: 36, height: 36, circle: true),
                    SizedBox(width: 12),
                    Expanded(child: SkeletonText(lines: 2)),
                  ],
                ),
              ),
            ],
          ),
        ),
      );

  Widget _card(int j) {
    final x = _videos[j];
    return Semantics(
      button: true,
      label: '\${x.$1}, \${x.$2}, \${x.$3}',
      excludeSemantics: true,
      onTap: () => _open(j),
      child: GestureDetector(
        onTap: () => _open(j),
        child: Padding(
          padding: const EdgeInsets.only(bottom: 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AspectRatio(
                aspectRatio: 16 / 9,
                child: Container(
                  decoration: _fGrad(x.$4, x.$5, 0),
                  alignment: Alignment.bottomRight,
                  padding: const EdgeInsets.all(8),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.8), borderRadius: BorderRadius.circular(4)),
                    child: Text(x.$3, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w600)),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(width: 36, height: 36, decoration: BoxDecoration(color: x.$4, shape: BoxShape.circle)),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(x.$1, style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
                          Text('\${x.$2} · 조회수 \${(j + 3) * 7}만회', style: const TextStyle(color: Colors.white54, fontSize: 12)),
                        ],
                      ),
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

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xFF0F0F0F),
      child: SafeArea(
        bottom: false,
        child: LayoutBuilder(
          builder: (context, box) {
            final w = box.maxWidth;
            final h = box.maxHeight;
            const mw = 168.0;
            const mh = 94.0;
            final full = w * 9 / 16;
            final p = _p.value;
            final v = _cur == null ? null : _videos[_cur!];
            return Stack(
              children: [
                Positioned.fill(
                  child: ListView(
                    padding: const EdgeInsets.only(bottom: 24),
                    children: [
                      SizedBox(
                        height: 48,
                        child: ListView(
                          scrollDirection: Axis.horizontal,
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          children: [
                            for (final (j, c) in const ['전체', '드라마', '예능', '여행', '운동'].indexed)
                              Container(
                                margin: const EdgeInsets.only(right: 8),
                                padding: const EdgeInsets.symmetric(horizontal: 12),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(color: j == 0 ? Colors.white : Colors.white12, borderRadius: BorderRadius.circular(8)),
                                child: Text(c, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: j == 0 ? Colors.black : Colors.white)),
                              ),
                          ],
                        ),
                      ),
                      for (var j = 0; j < _videos.length; j++) _loading ? _skeleton() : _card(j),
                    ],
                  ),
                ),
                if (v != null) ...[
                  // 큰 화면 아래 설명. 작아질수록 아래로 빠지며 흐려진다
                  Positioned(
                    left: 0,
                    right: 0,
                    top: full + p * h,
                    height: h - full,
                    child: IgnorePointer(
                      ignoring: _mini,
                      child: Opacity(
                        opacity: (1 - p / 0.6).clamp(0.0, 1.0),
                        child: ColoredBox(
                          color: const Color(0xFF0F0F0F),
                          child: ListView(
                            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                            children: [
                              Text(v.$1, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
                              Text('\${v.$2} · 아래로 끌면 작게 볼 수 있어요', style: const TextStyle(color: Colors.white54, fontSize: 12)),
                              const SizedBox(height: 20),
                              const Text('다음 영상', style: TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
                              const SizedBox(height: 8),
                              for (var j = 0; j < _videos.length; j++)
                                if (j != _cur)
                                  Semantics(
                                    button: true,
                                    label: _videos[j].$1,
                                    excludeSemantics: true,
                                    onTap: () => _open(j),
                                    child: GestureDetector(
                                      onTap: () => _open(j),
                                      child: Padding(
                                        padding: const EdgeInsets.only(bottom: 12),
                                        child: Row(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Container(width: 140, height: 79, decoration: _fGrad(_videos[j].$4, _videos[j].$5, 6)),
                                            const SizedBox(width: 12),
                                            Expanded(child: Text(_videos[j].$1, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600))),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  // 영상 창: 끌어 내리면 오른쪽 아래 작은 창으로, 놓으면 스프링으로 붙는다
                  Positioned(
                    left: p * (w - mw - 10),
                    top: p * (h - mh - 10),
                    width: w - p * (w - mw),
                    height: full - p * (full - mh),
                    child: Semantics(
                      label: '\${v.$1} 재생 중, \${_mini ? '작은 창' : '크게'}',
                      hint: _mini ? '누르면 크게' : '아래로 끌면 작은 창',
                      onTap: _mini ? () => _to(false) : null,
                      child: GestureDetector(
                        onTap: _mini ? () => _to(false) : null,
                        onVerticalDragStart: (_) => _p.stop(),
                        onVerticalDragUpdate: (d) => _p.value = (_p.value + d.delta.dy / (h * 0.7)).clamp(0.0, 1.0),
                        onVerticalDragEnd: (d) {
                          final vy = d.velocity.pixelsPerSecond.dy / (h * 0.7);
                          _to(vy.abs() > 0.8 ? vy > 0 : _p.value > 0.4, vy);
                        },
                        child: Container(
                          clipBehavior: Clip.antiAlias,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(colors: [v.$4, v.$5], begin: Alignment.topLeft, end: Alignment.bottomRight),
                            borderRadius: BorderRadius.circular(p * 12),
                            boxShadow: const [BoxShadow(color: Color(0x80000000), blurRadius: 24, offset: Offset(0, 8))],
                          ),
                          child: Stack(
                            children: [
                              const Center(child: Icon(Icons.play_arrow_rounded, color: Colors.white70, size: 40)),
                              Positioned(
                                left: 0,
                                right: 0,
                                bottom: 0,
                                height: 3,
                                child: ColoredBox(
                                  color: Colors.white24,
                                  child: FractionallySizedBox(
                                    alignment: Alignment.centerLeft,
                                    widthFactor: (_sec % 60) / 60,
                                    child: const ColoredBox(color: Color(0xFFFF0033)),
                                  ),
                                ),
                              ),
                              if (_mini)
                                Positioned(
                                  right: 4,
                                  top: 4,
                                  child: Semantics(
                                    button: true,
                                    label: '닫기',
                                    excludeSemantics: true,
                                    onTap: _close,
                                    child: GestureDetector(
                                      onTap: _close,
                                      child: Container(
                                        width: 28,
                                        height: 28,
                                        alignment: Alignment.center,
                                        decoration: const BoxDecoration(color: Color(0x99000000), shape: BoxShape.circle),
                                        child: const Text('✕', style: TextStyle(color: Colors.white, fontSize: 13)),
                                      ),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}
${GRAD_DIAG}`,
      "SingleTickerProviderStateMixin",
    ),
  );

/* ───────────── 웹툰: 세로로 내려 보다가 끝에서 당기면 다음 화 ───────────── */

const toon = () =>
  frame(
    ["double-tap-like"],
    [],
    stateful(`  static const _cuts = [
    (Color(0xFFFDE68A), Color(0xFFFCA5A5), '오늘따라 이상하게 조용하네…', 360.0),
    (Color(0xFFBFDBFE), Color(0xFFA5B4FC), '저기 누구 있어요?', 300.0),
    (Color(0xFF1F2937), Color(0xFF111827), '……', 420.0),
    (Color(0xFFFBCFE8), Color(0xFFF9A8D4), '깜짝이야! 너였구나!', 340.0),
    (Color(0xFFBBF7D0), Color(0xFF86EFAC), '다음 이야기에 계속', 280.0),
  ];
  final _scroll = ScrollController();
  int _ep = 12;
  bool _bar = true;
  double _last = 0;
  double _pull = 0;
  final Set<int> _liked = {};

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      final y = _scroll.offset;
      if ((y - _last).abs() > 8) {
        final show = y < _last || y < 40;
        _last = y;
        if (show != _bar) setState(() => _bar = show);
      }
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _next() {
    HapticFeedback.mediumImpact();
    setState(() {
      _ep++;
      _pull = 0;
      _liked.clear();
    });
    if (_scroll.hasClients) _scroll.animateTo(0, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
  }

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.white,
      child: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            Positioned.fill(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.only(top: 48),
                children: [
                  for (var j = 0; j < _cuts.length; j++)
                    DoubleTapLike(
                      key: ValueKey('$_ep-$j'),
                      liked: _liked.contains(j),
                      semanticLabel: '\${j + 1}번째 컷 좋아요',
                      onChanged: (v) => setState(() => v ? _liked.add(j) : _liked.remove(j)),
                      child: Container(
                        height: _cuts[j].$4,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [_cuts[j].$1, _cuts[j].$2]),
                        ),
                        padding: const EdgeInsets.all(24),
                        child: Stack(
                          children: [
                            Center(child: Container(width: 96, height: 96, decoration: const BoxDecoration(color: Color(0x66FFFFFF), shape: BoxShape.circle))),
                            Align(
                              alignment: Alignment.bottomCenter,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                                decoration: BoxDecoration(
                                  color: j == 2 ? Colors.black : Colors.white,
                                  borderRadius: BorderRadius.circular(20),
                                  boxShadow: const [BoxShadow(color: Color(0x22000000), blurRadius: 6)],
                                ),
                                child: Text(_cuts[j].$3, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: j == 2 ? Colors.white : const Color(0xFF191F28))),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  // 끝에서 위로 당기면 원이 차오르고, 다 차면 놓아서 다음 화
                  Semantics(
                    button: true,
                    label: '\${_ep + 1}화 보기',
                    excludeSemantics: true,
                    onTap: _next,
                    child: GestureDetector(
                      onTap: _next,
                      onVerticalDragUpdate: (d) {
                        final v = (_pull - d.delta.dy / 140).clamp(0.0, 1.0);
                        if (v >= 1 && _pull < 1) HapticFeedback.selectionClick();
                        setState(() => _pull = v);
                      },
                      onVerticalDragEnd: (_) => _pull >= 1 ? _next() : setState(() => _pull = 0),
                      child: Container(
                        height: 200,
                        color: const Color(0xFFF7F8FA),
                        alignment: Alignment.center,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            SizedBox(
                              width: 56,
                              height: 56,
                              child: CircularProgressIndicator(
                                value: _pull,
                                strokeWidth: 5,
                                strokeCap: StrokeCap.round,
                                color: const Color(0xFF00C473),
                                backgroundColor: const Color(0xFFE5E8EB),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(_pull >= 1 ? '놓으면 다음 화' : '위로 당겨서 \${_ep + 1}화', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            // 내릴 땐 숨고 올릴 땐 나오는 머리
            AnimatedPositioned(
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOutCubic,
              left: 0,
              right: 0,
              top: _bar ? 0 : -56,
              height: 48,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: const BoxDecoration(color: Color(0xF2FFFFFF), border: Border(bottom: BorderSide(color: Color(0x0F000000)))),
                child: Row(
                  children: [
                    Expanded(child: Text('골목 끝 고양이 · $_ep화', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                    Text('♥ \${_liked.length}', style: const TextStyle(fontSize: 13, color: Colors.black45)),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 독서: 표지를 누르면 그 자리에서 커지며 책이 열린다 ───────────── */

const book = () =>
  frame(
    ["page-turn"],
    [],
    stateful(`  static const _books = [
    ('달빛 정원', '한여름', Color(0xFF4338CA), Color(0xFF1E1B4B), 0.42),
    ('작은 섬의 하루', '윤바다', Color(0xFF0E7490), Color(0xFF164E63), 0.15),
    ('느리게 걷는 법', '숲길', Color(0xFFB45309), Color(0xFF78350F), 0.78),
    ('고양이의 서랍', '도토리', Color(0xFFBE185D), Color(0xFF831843), 0.0),
    ('겨울 기차', '이눈', Color(0xFF475569), Color(0xFF1E293B), 0.0),
    ('여름 레몬', '새콤', Color(0xFFCA8A04), Color(0xFF713F12), 0.0),
  ];
  static const _pages = [
    '창문을 열자 밤공기가 방 안으로 천천히 들어왔다. 정원 끝 오래된 벤치 위에 달빛이 고여 있었다.',
    '그녀는 신발을 신지 않은 채 잔디를 밟았다. 이슬이 발등을 적셨지만, 이상하게 차갑지 않았다.',
    '벤치에 앉자 어디선가 낮은 노랫소리가 들렸다. 오래전에 잊었다고 생각한 노래였다.',
    '노래는 정원 한가운데 우물에서 올라오고 있었다. 그녀는 한 걸음, 또 한 걸음 다가갔다.',
  ];
  final _keys = List.generate(6, (_) => GlobalKey());
  final _stack = GlobalKey();
  int? _open;
  Rect? _from;

  void _show(int j) {
    HapticFeedback.lightImpact();
    final b = _keys[j].currentContext?.findRenderObject() as RenderBox?;
    final s = _stack.currentContext?.findRenderObject() as RenderBox?;
    setState(() {
      _open = j;
      _from = b != null && s != null ? b.localToGlobal(Offset.zero, ancestor: s) & b.size : null;
    });
  }

  void _close() {
    HapticFeedback.selectionClick();
    setState(() => _open = null);
  }

  Widget _cover(int j) {
    final x = _books[j];
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [x.$3, x.$4]),
        borderRadius: const BorderRadius.only(topLeft: Radius.circular(4), bottomLeft: Radius.circular(4), topRight: Radius.circular(10), bottomRight: Radius.circular(10)),
        boxShadow: const [BoxShadow(color: Color(0x38000000), blurRadius: 14, offset: Offset(2, 6))],
      ),
      padding: const EdgeInsets.fromLTRB(10, 12, 8, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(x.$1, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w800, height: 1.2)),
          const Spacer(),
          Text(x.$2, style: const TextStyle(color: Colors.white70, fontSize: 10)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final o = _open;
    return ColoredBox(
      color: const Color(0xFFFAF7F2),
      child: SafeArea(
        bottom: false,
        child: LayoutBuilder(
          builder: (context, box) {
            final whole = Offset.zero & box.biggest;
            return Stack(
              key: _stack,
              children: [
                Positioned.fill(
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                    children: [
                      const Text('내 서재', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 12),
                      const Text('이어 읽기', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Colors.black54)),
                      const SizedBox(height: 8),
                      GridView.count(
                        crossAxisCount: 3,
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 16,
                        childAspectRatio: 3 / 4.9,
                        children: [
                          for (var j = 0; j < _books.length; j++)
                            Semantics(
                              button: true,
                              label: '\${_books[j].$1} 열기',
                              excludeSemantics: true,
                              onTap: () => _show(j),
                              child: GestureDetector(
                                onTap: () => _show(j),
                                child: Column(
                                  children: [
                                    Expanded(child: SizedBox(key: _keys[j], width: double.infinity, child: Opacity(opacity: o == j ? 0 : 1, child: _cover(j)))),
                                    const SizedBox(height: 6),
                                    ClipRRect(
                                      borderRadius: BorderRadius.circular(2),
                                      child: LinearProgressIndicator(value: _books[j].$5, minHeight: 4, color: const Color(0xFF191F28), backgroundColor: Colors.black12),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
                // 누른 표지 자리에서 화면 전체로 커진다 (컨테이너 변신)
                if (o != null)
                  TweenAnimationBuilder<double>(
                    key: ValueKey(o),
                    tween: Tween<double>(begin: 0, end: 1),
                    duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 460),
                    curve: Curves.easeOutCubic,
                    builder: (context, t, _) {
                      final r = Rect.lerp(_from ?? whole, whole, t)!;
                      return Positioned.fromRect(
                        rect: r,
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(10 * (1 - t)),
                          child: Stack(
                            fit: StackFit.expand,
                            children: [
                              Opacity(opacity: (1 - t * 1.6).clamp(0.0, 1.0), child: _cover(o)),
                              Opacity(
                                opacity: ((t - 0.35) / 0.65).clamp(0.0, 1.0),
                                child: ColoredBox(
                                  color: const Color(0xFFFFFDF8),
                                  child: t < 0.35
                                      ? const SizedBox.shrink()
                                      : OverflowBox(
                                          alignment: Alignment.topCenter,
                                          minWidth: whole.width,
                                          maxWidth: whole.width,
                                          minHeight: whole.height,
                                          maxHeight: whole.height,
                                          child: Column(
                                            children: [
                                              Padding(
                                                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
                                                child: Row(
                                                  children: [
                                                    IconButton(tooltip: '닫기', onPressed: _close, icon: const Icon(Icons.arrow_back_ios_new, size: 20)),
                                                    Expanded(child: Text(_books[o].$1, textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
                                                    const SizedBox(width: 48),
                                                  ],
                                                ),
                                              ),
                                              Padding(
                                                padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                                                child: PageTurn(pages: _pages, height: 420, semanticLabel: _books[o].$1, spring: kSpring),
                                              ),
                                              const SizedBox(height: 16),
                                              const Text('오른쪽을 누르거나 밀면 다음 쪽', style: TextStyle(fontSize: 12, color: Colors.black38)),
                                            ],
                                          ),
                                        ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
              ],
            );
          },
        ),
      ),
    );
  }
}
`),
  );

/* ───────────── 뉴스: 카드로 넘기고 이모지로 반응 ───────────── */

const news = () =>
  frame(
    ["skeleton-shimmer", "swipe-card-deck"],
    [ASYNC],
    stateful(`  static const _news = [
    ('경제', '동네 시장 상인들, 함께 쓰는 배달 앱 만들었다', '작은 가게 열두 곳이 모여 수수료 없는 배달을 시작했다.', Color(0xFF3B82F6)),
    ('과학', '올겨울 유성우, 자정 넘어 가장 잘 보인다', '도심을 벗어나 북동쪽 하늘을 보면 시간당 수십 개를 볼 수 있다.', Color(0xFF8B5CF6)),
    ('생활', '버스 도착 알림, 다음 달부터 한 정거장 전에', '정류장 앞에서 기다리는 시간을 줄이려는 시도다.', Color(0xFF10B981)),
    ('스포츠', '마지막 1분 역전골, 동네 축구팀 첫 우승', '창단 7년 만의 우승에 경기장이 들썩였다.', Color(0xFFF59E0B)),
    ('문화', '폐교가 작은 미술관으로 돌아왔다', '교실마다 마을 사람들이 그린 그림이 걸렸다.', Color(0xFFEC4899)),
  ];
  static const _emoji = ['👍', '😮', '😢', '😡'];
  final List<int> _count = [12, 4, 2, 1];
  final List<(int, int)> _floats = [];
  final List<Timer> _timers = [];
  bool _loading = true;
  int _seen = 0;
  int _round = 0;
  int _n = 0;

  @override
  void initState() {
    super.initState();
    _timers.add(Timer(const Duration(milliseconds: 900), () {
      if (mounted) setState(() => _loading = false);
    }));
  }

  @override
  void dispose() {
    for (final t in _timers) {
      t.cancel();
    }
    super.dispose();
  }

  void _react(int j) {
    HapticFeedback.lightImpact();
    final id = _n++;
    setState(() {
      _count[j]++;
      _floats.add((id, j));
    });
    _timers.add(Timer(const Duration(milliseconds: 900), () {
      if (mounted) setState(() => _floats.removeWhere((f) => f.$1 == id));
    }));
  }

  @override
  Widget build(BuildContext context) {
    final left = _news.length - _seen;
    return ColoredBox(
      color: const Color(0xFFF2F4F6),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: Column(
            children: [
              Row(
                children: [
                  const Expanded(child: Text('오늘의 뉴스', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
                  Text('$left개 남음', style: const TextStyle(fontSize: 13, color: Colors.black45)),
                ],
              ),
              const SizedBox(height: 12),
              Expanded(
                child: Align(
                  alignment: Alignment.topCenter,
                  child: SizedBox(
                    height: 380,
                    child: _loading
                    ? Container(
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
                        child: const Shimmer(
                          semanticLabel: '불러오는 중',
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SkeletonBox(width: 64, height: 20),
                              SizedBox(height: 12),
                              SkeletonText(lines: 2, lineHeight: 26),
                              SizedBox(height: 24),
                              SkeletonBox(height: 160),
                            ],
                          ),
                        ),
                      )
                    : left > 0
                        ? SwipeCardDeck<(String, String, String, Color)>(
                            key: ValueKey(_round),
                            items: _news,
                            likeLabel: '저장',
                            passLabel: '넘기기',
                            spring: kSpring,
                            onSwipe: (x, dir) => setState(() => _seen++),
                            builder: (context, x) => Container(
                              padding: const EdgeInsets.all(24),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(24),
                                boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 30, offset: Offset(0, 8))],
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                    decoration: BoxDecoration(color: x.$4, borderRadius: BorderRadius.circular(99)),
                                    child: Text(x.$1, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                  const SizedBox(height: 12),
                                  Text(x.$2, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, height: 1.35)),
                                  const SizedBox(height: 12),
                                  Text(x.$3, style: const TextStyle(fontSize: 15, height: 1.6, color: Colors.black54)),
                                  const Spacer(),
                                  Container(height: 112, decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), gradient: LinearGradient(begin: const Alignment(-0.24, -1.7), end: const Alignment(0.24, 1.7), colors: [x.$4, const Color(0xFFF2F4F6)]))),
                                ],
                              ),
                            ),
                          )
                        : Container(
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Text('✓', style: TextStyle(fontSize: 36)),
                                const SizedBox(height: 8),
                                const Text('오늘 뉴스를 다 봤어요', style: TextStyle(fontWeight: FontWeight.w700)),
                                TextButton(
                                  onPressed: () => setState(() {
                                    _seen = 0;
                                    _round++;
                                  }),
                                  child: const Text('처음부터 다시', style: TextStyle(fontWeight: FontWeight.w600)),
                                ),
                              ],
                            ),
                          ),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              // 누르면 이모지가 떠오르며 사라진다
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        for (var j = 0; j < _emoji.length; j++)
                          Semantics(
                            button: true,
                            label: '\${_emoji[j]} 반응, \${_count[j]}',
                            excludeSemantics: true,
                            onTap: () => _react(j),
                            child: GestureDetector(
                              behavior: HitTestBehavior.opaque, // 그림과 숫자 사이를 눌러도 눌린다
                              onTap: () => _react(j),
                              child: Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
                                child: Row(
                                  children: [
                                    Text(_emoji[j], style: const TextStyle(fontSize: 22)),
                                    const SizedBox(width: 6),
                                    Text('\${_count[j]}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Colors.black54)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    for (final f in _floats)
                      Positioned(
                        key: ValueKey(f.$1),
                        left: f.$2 * 70.0 + 4,
                        top: -6,
                        child: IgnorePointer(
                          child: TweenAnimationBuilder<double>(
                            tween: Tween<double>(begin: 0, end: 1),
                            duration: const Duration(milliseconds: 900),
                            builder: (context, v, child) => Opacity(
                              opacity: 1 - v,
                              child: Transform.translate(offset: Offset(0, -120 * v), child: Transform.scale(scale: 0.6 + 0.8 * v, child: child)),
                            ),
                            child: Text(_emoji[f.$2], style: const TextStyle(fontSize: 26)),
                          ),
                        ),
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
${GRAD}`),
  );

/* ───────────── 사진: 필터를 넘기고, 누르고 있으면 원본 ───────────── */

/** 노을 진 산. 필터마다 색이 달라진다 */
const SCENE = `
class _FScene extends StatelessWidget {
  const _FScene({required this.c});
  // 하늘 네 색(위→아래), 해, 산
  final (Color, Color, Color, Color, Color, Color) c;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: const [0, 0.35, 0.7, 1], colors: [c.$1, c.$2, c.$3, c.$4])),
      child: LayoutBuilder(
        builder: (context, box) => Stack(
          children: [
            Positioned(
              left: box.maxWidth / 2 - box.maxWidth * 0.14,
              top: box.maxHeight * 0.38,
              child: Container(width: box.maxWidth * 0.28, height: box.maxWidth * 0.28, decoration: BoxDecoration(color: c.$5, shape: BoxShape.circle)),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              height: box.maxHeight * 0.38,
              child: ClipPath(clipper: const _FHills(), child: ColoredBox(color: c.$6)),
            ),
          ],
        ),
      ),
    );
  }
}

class _FHills extends CustomClipper<Path> {
  const _FHills();

  @override
  Path getClip(Size s) {
    const pts = [(0.0, 0.4), (0.18, 0.1), (0.35, 0.35), (0.55, 0.0), (0.75, 0.3), (1.0, 0.08)];
    final p = Path()..moveTo(0, s.height * pts.first.$2);
    for (final (x, y) in pts.skip(1)) {
      p.lineTo(s.width * x, s.height * y);
    }
    return p
      ..lineTo(s.width, s.height)
      ..lineTo(0, s.height)
      ..close();
  }

  @override
  bool shouldReclip(_FHills oldClipper) => false;
}
`;

const photo = () =>
  frame(
    ["pinch-zoom", "hold-compare"],
    [],
    stateful(`  static const _filters = [
    ('원본', (Color(0xFFF9A86B), Color(0xFFF47C6B), Color(0xFF7A5BA8), Color(0xFF2E3A6B), Color(0xFFFFE29A), Color(0xFF1F2A4A))),
    ('따뜻하게', (Color(0xFFFFB173), Color(0xFFFF8879), Color(0xFF8368A2), Color(0xFF334162), Color(0xFFFFED98), Color(0xFF232F43))),
    ('선명하게', (Color(0xFFFFAD39), Color(0xFFFF6E4D), Color(0xFF8449DB), Color(0xFF112783), Color(0xFFFFFD76), Color(0xFF001450))),
    ('흑백', (Color(0xFFBABABA), Color(0xFF969696), Color(0xFF646464), Color(0xFF343434), Color(0xFFECECEC), Color(0xFF212121))),
    ('시원하게', (Color(0xFFEEBA49), Color(0xFFFA8841), Color(0xFF9E56B1), Color(0xFF43357B), Color(0xFFF0F78B), Color(0xFF2D2757))),
    ('필름', (Color(0xFFF4BF91), Color(0xFFE89987), Color(0xFF87719E), Color(0xFF444967), Color(0xFFFDF5BE), Color(0xFF33394B))),
  ];
  int _fx = 2;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.black,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Row(
                children: [
                  Text('취소', style: TextStyle(color: Colors.white70, fontSize: 15)),
                  Expanded(child: Text('편집', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700))),
                  Text('저장', style: TextStyle(color: Color(0xFFFFD60A), fontSize: 15, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Column(
                  children: [
                    Flexible(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxHeight: 420),
                        child: PinchZoom(
                          semanticLabel: '사진',
                          spring: kSpring,
                          child: HoldCompare(
                            semanticLabel: '사진 보정',
                            before: _FScene(c: _filters[0].$2),
                            after: _FScene(c: _filters[_fx].$2),
                            beforeLabel: '원본',
                            afterLabel: _filters[_fx].$1,
                            height: 420,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text('꾹 누르면 원본 · 두 번 누르면 확대', style: TextStyle(color: Colors.white38, fontSize: 12)),
                  ],
                ),
              ),
            ),
            SizedBox(
              height: 118,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
                children: [
                  for (var j = 0; j < _filters.length; j++)
                    Padding(
                      padding: const EdgeInsets.only(right: 10),
                      child: Semantics(
                        button: true,
                        selected: j == _fx,
                        label: _filters[j].$1,
                        excludeSemantics: true,
                        onTap: () {
                          HapticFeedback.selectionClick();
                          setState(() => _fx = j);
                        },
                        child: GestureDetector(
                          onTap: () {
                            HapticFeedback.selectionClick();
                            setState(() => _fx = j);
                          },
                          child: Column(
                            children: [
                              AnimatedScale(
                                scale: j == _fx ? 1.06 : 1,
                                duration: const Duration(milliseconds: 320),
                                curve: Curves.elasticOut,
                                child: Container(
                                  width: 68,
                                  height: 68,
                                  clipBehavior: Clip.antiAlias,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(color: j == _fx ? const Color(0xFFFFD60A) : Colors.transparent, width: 2),
                                  ),
                                  child: _FScene(c: _filters[j].$2),
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(_filters[j].$1, style: TextStyle(fontSize: 11, fontWeight: j == _fx ? FontWeight.w700 : FontWeight.w400, color: j == _fx ? const Color(0xFFFFD60A) : Colors.white60)),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
${SCENE}`),
  );

/* ───────────── 팬덤: 라이브에 하트 쏟기, 글·라이브·굿즈 오가기 ───────────── */

const fandom = () =>
  frame(
    ["gooey-segmented", "floating-hearts", "double-tap-like"],
    [ASYNC],
    stateful(`  static const _chat = ['오늘 노래 너무 좋다', '처음 왔어요!', '목소리 무슨 일', '앵콜 앵콜', '사랑해요', '여기 새벽 3시예요'];
  static const _posts = [('연습실에서 한 컷 📸', Color(0xFFF472B6)), ('오늘 무대 고마웠어요', Color(0xFF60A5FA)), ('새 앨범 녹음 끝!', Color(0xFFFBBF24))];
  static const _goods = [('응원봉', Color(0xFFA78BFA)), ('포토카드 세트', Color(0xFFF9A8D4)), ('후드티', Color(0xFF93C5FD)), ('키링', Color(0xFFFDE68A))];
  int _tab = 1;
  int _hearts = 1280;
  int _k = 3;
  final Set<int> _likes = {};
  final List<(int, String)> _msgs = [(0, _chat[0]), (1, _chat[1]), (2, _chat[2])];
  Timer? _t;

  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(milliseconds: 1600), (_) {
      if (!mounted) return;
      setState(() {
        _msgs.add((_k, _chat[_k % _chat.length]));
        _k++;
        if (_msgs.length > 5) _msgs.removeAt(0);
      });
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  Widget _live() => Container(
        height: 360,
        clipBehavior: Clip.antiAlias,
        decoration: _fGrad(const Color(0xFF7C3AED), const Color(0xFFDB2777), 18),
        child: Stack(
          children: [
            Positioned(
              left: 12,
              top: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: const Color(0xFFFF0050), borderRadius: BorderRadius.circular(4)),
                child: const Text('LIVE', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
              ),
            ),
            Positioned(
              left: 12,
              bottom: 56,
              child: IgnorePointer(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (final m in _msgs)
                      TweenAnimationBuilder<double>(
                        key: ValueKey(m.$1),
                        tween: Tween<double>(begin: 0, end: 1),
                        duration: const Duration(milliseconds: 300),
                        builder: (context, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(-10 * (1 - v), 0), child: child)),
                        child: Container(
                          margin: const EdgeInsets.only(top: 4),
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(color: const Color(0x59000000), borderRadius: BorderRadius.circular(99)),
                          child: Text(m.$2, style: const TextStyle(color: Colors.white, fontSize: 12)),
                        ),
                      ),
                  ],
                ),
              ),
            ),
            Positioned(
              right: 0,
              bottom: 0,
              left: 0,
              child: FloatingHearts(count: _hearts, onTap: () => setState(() => _hearts++), semanticLabel: '하트 보내기', color: const Color(0xFFFF4D8D), height: 330),
            ),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: Colors.black,
      child: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
          children: [
            Row(
              children: [
                Container(width: 44, height: 44, decoration: const BoxDecoration(shape: BoxShape.circle, gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFF472B6), Color(0xFF7C3AED)]))),
                const SizedBox(width: 12),
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('별빛 소년단', style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800)),
                    Text('멤버십 · 팬 12만 명', style: TextStyle(color: Colors.white54, fontSize: 12)),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 12),
            GooeySegmentedControl(labels: const ['글', '라이브', '굿즈'], selected: _tab, onChanged: (i) => setState(() => _tab = i), trackColor: const Color(0xFF1F1F1F), spring: kSpring),
            const SizedBox(height: 12),
            if (_tab == 1) _live(),
            if (_tab == 0)
              for (var j = 0; j < _posts.length; j++)
                Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(color: const Color(0xFF161616), borderRadius: BorderRadius.circular(18)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      DoubleTapLike(
                        liked: _likes.contains(j),
                        semanticLabel: '\${_posts[j].$1} 좋아요',
                        onChanged: (v) => setState(() => v ? _likes.add(j) : _likes.remove(j)),
                        child: Container(height: 220, decoration: _fGrad(_posts[j].$2, const Color(0xFF111111), 0)),
                      ),
                      Padding(padding: const EdgeInsets.all(12), child: Text(_posts[j].$1, style: const TextStyle(color: Colors.white, fontSize: 14))),
                    ],
                  ),
                ),
            if (_tab == 2)
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                childAspectRatio: 0.74,
                children: [
                  for (var j = 0; j < _goods.length; j++)
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        AspectRatio(aspectRatio: 1, child: Container(decoration: _fGrad(_goods[j].$2, const Color(0xFF222222), 14))),
                        const SizedBox(height: 6),
                        Text(_goods[j].$1, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w600)),
                        Text('\${(j + 2) * 9000}원', style: const TextStyle(color: Colors.white54, fontSize: 13)),
                      ],
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
${GRAD}`),
  );

/* ───────────── 공연: 대기 순서 → 좌석 확대 → 등급 색으로 거르기 ───────────── */

const seats = () =>
  frame(
    ["pinch-zoom"],
    [ASYNC, MATH],
    stateful(`  static const _grades = {'VIP': (Color(0xFFA855F7), 154000), 'R': (Color(0xFFF43F5E), 132000), 'S': (Color(0xFF0EA5E9), 99000)};
  static const _rows = 'ABCDEFGHIJ';
  int _queue = 1240;
  final Set<String> _on = {};
  final List<String> _picked = [];
  bool _paid = false;
  Timer? _t;

  static String _gradeOf(int r) => r < 3 ? 'VIP' : (r < 6 ? 'R' : 'S');
  static bool _taken(int r, int c) => (r * 7 + c * 13) % 5 < 3;

  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(milliseconds: 250), (t) {
      if (!mounted) return;
      final nx = math.max(0, _queue - 97);
      if (nx == 0) {
        HapticFeedback.mediumImpact();
        t.cancel();
      }
      setState(() => _queue = nx);
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _pick(String k, bool on) {
    on ? HapticFeedback.selectionClick() : HapticFeedback.lightImpact();
    setState(() {
      _paid = false;
      if (on) {
        _picked.remove(k);
      } else {
        if (_picked.length >= 2) _picked.removeAt(0);
        _picked.add(k);
      }
    });
  }

  Widget _wait() => ColoredBox(
        color: const Color(0xFF111111),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('앞에 기다리는 사람', style: TextStyle(color: Colors.white60, fontSize: 15)),
              const SizedBox(height: 4),
              Text('$_queue명', style: const TextStyle(color: Colors.white, fontSize: 44, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
              const SizedBox(height: 20),
              SizedBox(
                width: 260,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: TweenAnimationBuilder<double>(
                    tween: Tween<double>(end: 1 - _queue / 1240),
                    duration: const Duration(milliseconds: 240),
                    builder: (context, v, _) => LinearProgressIndicator(value: v, minHeight: 8, color: const Color(0xFFF43F5E), backgroundColor: Colors.white24),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              const Text('이 화면을 나가면 순서가 뒤로 가요', style: TextStyle(color: Colors.white38, fontSize: 13)),
            ],
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    if (_queue > 0) return _wait();
    final total = _picked.fold<int>(0, (s, k) => s + _grades[_gradeOf(_rows.indexOf(k[0]))]!.$2);
    return ColoredBox(
      color: const Color(0xFF111111),
      child: SafeArea(
        bottom: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('별빛 콘서트 · 토 19:00', style: TextStyle(color: Colors.white54, fontSize: 13)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      for (final g in _grades.keys)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: Semantics(
                            button: true,
                            selected: _on.contains(g),
                            label: '$g석만 보기',
                            excludeSemantics: true,
                            onTap: () => setState(() => _on.contains(g) ? _on.remove(g) : _on.add(g)),
                            child: GestureDetector(
                              onTap: () {
                                HapticFeedback.selectionClick();
                                setState(() => _on.contains(g) ? _on.remove(g) : _on.add(g));
                              },
                              child: AnimatedContainer(
                                duration: const Duration(milliseconds: 200),
                                height: 36,
                                padding: const EdgeInsets.symmetric(horizontal: 14),
                                decoration: BoxDecoration(color: _on.contains(g) ? Colors.white : Colors.white12, borderRadius: BorderRadius.circular(99)),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Container(width: 8, height: 8, decoration: BoxDecoration(color: _grades[g]!.$1, shape: BoxShape.circle)),
                                    const SizedBox(width: 6),
                                    Text(g, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: _on.contains(g) ? Colors.black : Colors.white)),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                child: Column(
                  children: [
                    SizedBox(
                      height: 300,
                      child: PinchZoom(
                      semanticLabel: '좌석 배치도',
                      maxScale: 3,
                      spring: kSpring,
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: const Color(0xFF1A1A1A), borderRadius: BorderRadius.circular(14)),
                        child: Column(
                          children: [
                            FractionallySizedBox(
                              widthFactor: 0.75,
                              child: Container(
                                height: 28,
                                alignment: Alignment.center,
                                decoration: const BoxDecoration(color: Colors.white12, borderRadius: BorderRadius.vertical(bottom: Radius.circular(40))),
                                child: const Text('무대', style: TextStyle(color: Colors.white60, fontSize: 11)),
                              ),
                            ),
                            const SizedBox(height: 16),
                            for (var r = 0; r < _rows.length; r++)
                              Padding(
                                padding: const EdgeInsets.only(bottom: 4),
                                child: FittedBox(
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      SizedBox(width: 12, child: Text(_rows[r], style: const TextStyle(color: Colors.white38, fontSize: 8))),
                                      for (var c = 0; c < 14; c++) _seat(r, c),
                                    ],
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                    ),
                    const SizedBox(height: 8),
                    const Text('두 번 누르면 확대 · 최대 2자리', style: TextStyle(color: Colors.white38, fontSize: 12)),
                  ],
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: const BoxDecoration(border: Border(top: BorderSide(color: Colors.white10))),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_picked.isEmpty ? '자리를 골라 주세요' : _picked.join(', ') + (_paid ? ' 예매했어요' : ''), style: const TextStyle(color: Colors.white54, fontSize: 13)),
                        Text(_fWon(total), style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
                      ],
                    ),
                  ),
                  Opacity(
                    opacity: _picked.isEmpty ? 0.3 : 1,
                    child: SizedBox(
                      width: 120,
                      child: _FBtn(
                        label: _paid ? '예매 완료 ✓' : '결제하기',
                        height: 48,
                        color: _paid ? const Color(0xFF3A3A3A) : const Color(0xFFF43F5E),
                        ink: Colors.white,
                        onTap: () {
                          if (_picked.isEmpty || _paid) return;
                          HapticFeedback.heavyImpact();
                          setState(() => _paid = true); // 실제 앱: 결제 화면으로 넘어간다
                        },
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _seat(int r, int c) {
    final k = '\${_rows[r]}\${c + 1}';
    final g = _gradeOf(r);
    final off = _taken(r, c);
    final dim = _on.isNotEmpty && !_on.contains(g);
    final on = _picked.contains(k);
    return Padding(
      padding: EdgeInsets.only(left: 3, right: c == 6 ? 8 : 0),
      child: Semantics(
        button: !off,
        selected: on,
        label: '$k $g석\${off ? ' 팔림' : ''}',
        excludeSemantics: true,
        onTap: off ? null : () => _pick(k, on),
        child: GestureDetector(
          onTap: off ? null : () => _pick(k, on),
          child: AnimatedScale(
            scale: on ? 1.25 : 1,
            duration: const Duration(milliseconds: 320),
            curve: Curves.elasticOut,
            child: Container(
              width: 17,
              height: 17,
              decoration: BoxDecoration(
                color: off ? const Color(0xFF333333) : (on ? Colors.white : _grades[g]!.$1.withValues(alpha: dim ? 0.15 : 1)),
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
${WON}${BTN}`),
  );

/* ───────────── 지도 분야 공통 ───────────── */

/** 지도 보기: 옮김·확대를 스프링으로. 지도 좌표 900×900 */
const VIEW = `
class _FView extends ChangeNotifier {
  _FView(TickerProvider vsync, this.min, this.max) : _c = AnimationController.unbounded(vsync: vsync) {
    _c.addListener(() {
      final t = _c.value;
      m = Offset.lerp(_from, _to, t)!;
      zoom = _zf + (_zt - _zf) * t;
      notifyListeners();
    });
  }

  final double min;
  final double max;
  final AnimationController _c;
  Offset m = Offset.zero;
  double zoom = 1;
  Offset _from = Offset.zero;
  Offset _to = Offset.zero;
  double _zf = 1;
  double _zt = 1;

  void _go(Offset to, double z) {
    _c.stop();
    _from = m;
    _to = to;
    _zf = zoom;
    _zt = z;
    _c.value = 0;
    _c.animateWith(SpringSimulation(kSpring, 0, 1, 0));
  }

  /// 지도의 (x, y) 를 화면의 (sx, sy) 로 옮긴다
  void moveTo(double x, double y, double sx, double sy, [double? z]) {
    final k = z ?? _zt;
    _go(Offset(sx - x * k, sy - y * k), k);
  }

  void jumpTo(double x, double y, double sx, double sy) {
    _c.stop();
    m = _to = Offset(sx - x * zoom, sy - y * zoom);
    notifyListeners();
  }

  void zoomBy(double f, double sx, double sy) {
    final next = ((_zt * f * 10).round() / 10).clamp(min, max);
    if (next == _zt) {
      HapticFeedback.lightImpact();
      return;
    }
    HapticFeedback.selectionClick();
    final cx = (sx - m.dx) / zoom;
    final cy = (sy - m.dy) / zoom;
    _go(Offset(sx - cx * next, sy - cy * next), next);
  }

  void drag(Offset d) {
    _c.stop();
    m += d;
    _to = m;
    _zt = zoom;
    notifyListeners();
  }

  Offset world(Offset local) => (local - m) / zoom;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }
}
`;

/** 지도 판: 끌어서 옮기고, 누른 자리를 지도 좌표로 알려 준다. 표시는 (x, y, 가운데?, 위젯) */
const MAP = `
class _FMap extends StatelessWidget {
  const _FMap({required this.view, required this.onTap, required this.onPan, required this.onPanEnd, required this.art, required this.under, required this.marks});
  final _FView view;
  final ValueChanged<Offset>? onTap;
  final VoidCallback? onPan;
  final VoidCallback? onPanEnd;
  final Widget art;
  final CustomPainter? under;
  final List<(double, double, bool, Widget)> marks;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '지도',
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapUp: onTap == null ? null : (d) => onTap!(view.world(d.localPosition)),
        onPanStart: (_) => onPan?.call(),
        onPanUpdate: (d) => view.drag(d.delta),
        onPanEnd: (_) => onPanEnd?.call(),
        child: ClipRect(
          child: ColoredBox(
            color: const Color(0xFFEEF1EC),
            child: AnimatedBuilder(
              animation: view,
              builder: (context, _) => Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned(
                    left: view.m.dx,
                    top: view.m.dy,
                    child: Transform.scale(
                      scale: view.zoom,
                      alignment: Alignment.topLeft,
                      child: SizedBox(
                        width: 900,
                        height: 900,
                        child: Stack(children: [Positioned.fill(child: art), if (under != null) Positioned.fill(child: CustomPaint(painter: under))]),
                      ),
                    ),
                  ),
                  for (final k in marks)
                    Positioned(
                      left: view.m.dx + k.$1 * view.zoom,
                      top: view.m.dy + k.$2 * view.zoom,
                      child: IgnorePointer(child: FractionalTranslation(translation: k.$3 ? const Offset(-0.5, -0.5) : const Offset(-0.5, -1), child: k.$4)),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
`;

/** 동네 지도 그림: 공원 · 강 · 길 · 건물 */
const MAPART = `
class _FMapArt extends StatelessWidget {
  const _FMapArt();

  @override
  Widget build(BuildContext context) {
    Widget box(double l, double t, double w, double h, Color c, [double r = 0]) => Positioned(
          left: l,
          top: t,
          width: w,
          height: h,
          child: DecoratedBox(decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(r))),
        );
    return Stack(
      clipBehavior: Clip.none,
      children: [
        box(560, 180, 220, 170, const Color(0xFFCFE6C9), 40),
        box(140, 560, 160, 140, const Color(0xFFCFE6C9), 30),
        Positioned(left: -40, top: 700, width: 1000, height: 70, child: Transform.rotate(angle: -0.1, child: const ColoredBox(color: Color(0xFFBFDDF2)))),
        for (final y in const [140.0, 300.0, 430.0, 600.0]) box(0, y, 900, y == 430 ? 20 : 12, Colors.white),
        for (final x in const [180.0, 340.0, 500.0, 660.0, 800.0]) box(x, 0, x == 500 ? 20 : 12, 900, Colors.white),
        Positioned(
          left: 100,
          top: 100,
          width: 900,
          height: 14,
          child: Transform.rotate(angle: 0.49, alignment: Alignment.topLeft, child: const ColoredBox(color: Colors.white)),
        ),
        for (final b in const [(200.0, 160.0, 120.0, 120.0), (360.0, 160.0, 120.0, 120.0), (200.0, 320.0, 120.0, 90.0), (360.0, 460.0, 120.0, 120.0), (520.0, 460.0, 120.0, 120.0), (680.0, 320.0, 100.0, 90.0)])
          box(b.$1, b.$2, b.$3, b.$4, const Color(0xFFE2E5DE), 6),
      ],
    );
  }
}
`;

/** 지도 핀: 고르면 커지고 검게 */
const PIN = `
class _FPin extends StatelessWidget {
  const _FPin({required this.on, required this.icon, required this.text});
  final bool on;
  final String? icon;
  final String? text;

  @override
  Widget build(BuildContext context) {
    final words = [?icon, ?text].join(' ');
    return AnimatedScale(
      scale: on ? 1.2 : 1,
      alignment: Alignment.bottomCenter,
      duration: const Duration(milliseconds: 360),
      curve: Curves.elasticOut,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: on ? const Color(0xFF191F28) : Colors.white,
              borderRadius: BorderRadius.circular(99),
              boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 6, offset: Offset(0, 2))],
            ),
            child: Text(words, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: on ? Colors.white : const Color(0xFF191F28))),
          ),
          Container(width: 2, height: 8, color: on ? const Color(0xFF191F28) : Colors.white),
        ],
      ),
    );
  }
}
`;

/** 검색 칸 + 확대 버튼 + 분류 알약 */
const MAPUI = `
class _FSearch extends StatelessWidget {
  const _FSearch(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 48,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 12, offset: Offset(0, 2))]),
      child: Row(
        children: [
          const Icon(Icons.search, size: 18, color: Colors.black38),
          const SizedBox(width: 8),
          Text(text, style: const TextStyle(fontSize: 15, color: Colors.black38)),
        ],
      ),
    );
  }
}

class _FZoom extends StatelessWidget {
  const _FZoom({required this.onIn, required this.onOut});
  final VoidCallback onIn;
  final VoidCallback onOut;

  @override
  Widget build(BuildContext context) {
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), boxShadow: const [BoxShadow(color: Color(0x26000000), blurRadius: 10, offset: Offset(0, 2))]),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          IconButton(tooltip: '확대', onPressed: onIn, icon: const Icon(Icons.add)),
          const SizedBox(width: 40, height: 1, child: ColoredBox(color: Colors.black12)),
          IconButton(tooltip: '축소', onPressed: onOut, icon: const Icon(Icons.remove)),
        ],
      ),
    );
  }
}

class _FPill extends StatelessWidget {
  const _FPill({required this.label, required this.on, required this.onTap});
  final String label;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: on,
      label: label,
      excludeSemantics: true,
      onTap: onTap,
      child: GestureDetector(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          height: 36,
          margin: const EdgeInsets.only(right: 8),
          padding: const EdgeInsets.symmetric(horizontal: 14),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: on ? const Color(0xFF191F28) : Colors.white,
            borderRadius: BorderRadius.circular(99),
            boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 8, offset: Offset(0, 2))],
          ),
          child: Text(label, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: on ? Colors.white : const Color(0xFF191F28))),
        ),
      ),
    );
  }
}
`;

/** 몇 단계 높이에 착 붙는 시트. stops 는 아래부터 잰 높이. Stack 바로 아래에 둔다 */
const SNAP = `
class _FSnap extends StatefulWidget {
  const _FSnap({required this.h, required this.stops, required this.stop, required this.onStop, required this.label, required this.head, required this.child});
  final double h;
  final List<double> stops;
  final int stop;
  final ValueChanged<int> onStop;
  final String label;
  final Widget head;
  final Widget child;

  @override
  State<_FSnap> createState() => _FSnapState();
}

class _FSnapState extends State<_FSnap> with SingleTickerProviderStateMixin {
  late final AnimationController _y = AnimationController.unbounded(vsync: this, value: widget.h - widget.stops[widget.stop]);

  @override
  void didUpdateWidget(_FSnap old) {
    super.didUpdateWidget(old);
    if (old.stop != widget.stop || old.h != widget.h) _to(widget.stop);
  }

  @override
  void dispose() {
    _y.dispose();
    super.dispose();
  }

  void _to(int k, [double v = 0]) {
    final t = widget.h - widget.stops[k];
    if (MediaQuery.disableAnimationsOf(context)) {
      _y.value = t;
    } else {
      _y.animateWith(SpringSimulation(kSpring, _y.value, t, v));
    }
  }

  void _end(double vel) {
    final s = widget.stops;
    final h = widget.h - _y.value;
    var k = 0;
    for (var j = 1; j < s.length; j++) {
      if ((s[j] - h).abs() < (s[k] - h).abs()) k = j;
    }
    if (vel < -600) k = math.min(s.length - 1, s.where((x) => x <= h + 1).length);
    if (vel > 600) k = math.max(0, s.where((x) => x < h - 1).length - 1);
    if (k != widget.stop) HapticFeedback.selectionClick();
    widget.onStop(k);
    if (k == widget.stop) _to(k, vel);
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.stops;
    final lo = widget.h - s.last;
    final hi = widget.h - s.first;
    return AnimatedBuilder(
      animation: _y,
      builder: (context, child) => Positioned(left: 0, right: 0, top: _y.value, height: widget.h, child: child!),
      child: Semantics(
        container: true,
        label: '\${widget.label}, \${widget.stop + 1}/\${s.length}단계',
        child: Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
            boxShadow: [BoxShadow(color: Color(0x1F000000), blurRadius: 24, offset: Offset(0, -6))],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => widget.onStop(widget.stop == 0 ? 1 : widget.stop),
                onVerticalDragStart: (_) => _y.stop(),
                onVerticalDragUpdate: (d) {
                  var v = _y.value + d.delta.dy;
                  if (v < lo) v = _y.value + d.delta.dy * 0.3;
                  if (v > hi) v = _y.value + d.delta.dy * 0.3;
                  _y.value = v;
                },
                onVerticalDragEnd: (d) => _end(d.velocity.pixelsPerSecond.dy),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Center(child: Container(width: 40, height: 6, decoration: BoxDecoration(color: Colors.black12, borderRadius: BorderRadius.circular(3)))),
                      const SizedBox(height: 12),
                      widget.head,
                    ],
                  ),
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  physics: widget.stop == s.length - 1 ? null : const NeverScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                  child: widget.child,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`;


/** 지도 화면의 첫 자리 맞추기 (크기를 처음 알았을 때 한 번) */
const PLACE = (x: string, y: string, sy: string) => `  bool _placed = false;

  void _place(double w, double h) {
    if (_placed) return;
    _placed = true;
    WidgetsBinding.instance.addPostFrameCallback((_) => _view.jumpTo(${x}, ${y}, w / 2, ${sy}));
  }
`;

/* ───────────── 장소 찾기: 세 단계 시트 + 분류 버튼 ───────────── */

const places = () =>
  frame(
    [],
    [MATH, PHYSICS],
    stateful(
      `  static const _icon = {'음식점': '🍜', '카페': '☕', '약국': '💊', '주유소': '⛽'};
  static const _places = [
    ('골목 국숫집', '음식점', 380.0, 330.0, '120m', 4.6, '21:00까지'),
    ('모퉁이 빵집', '카페', 520.0, 400.0, '240m', 4.8, '20:00까지'),
    ('온누리 약국', '약국', 300.0, 470.0, '310m', 4.4, '22:00까지'),
    ('숲속 카페', '카페', 610.0, 260.0, '450m', 4.7, '23:00까지'),
    ('한그릇 식당', '음식점', 470.0, 560.0, '520m', 4.5, '15:00 브레이크'),
    ('큰길 주유소', '주유소', 700.0, 520.0, '780m', 4.2, '24시간'),
    ('새봄 약국', '약국', 230.0, 250.0, '860m', 4.3, '19:00까지'),
  ];
  late final _view = _FView(this, 0.7, 2.2);
  final Set<String> _kinds = {};
  int? _sel;
  int _stop = 0;
  // 출발 · 도착은 한 곳씩, 저장은 여러 곳
  String? _from;
  String? _to;
  final Set<String> _saved = {};
${PLACE("450", "420", "h / 2 - 30")}
  @override
  void dispose() {
    _view.dispose();
    super.dispose();
  }

  List<int> get _shown => [for (var j = 0; j < _places.length; j++) if (_kinds.isEmpty || _kinds.contains(_places[j].$2)) j];

  void _pick(int j, double w, double h, List<double> stops) {
    HapticFeedback.lightImpact();
    final k = _stop == 2 ? 1 : math.max(_stop, 1);
    setState(() {
      _sel = j;
      _stop = k;
    });
    _view.moveTo(_places[j].$3, _places[j].$4, w / 2, (h - stops[k]) / 2 + 40);
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth;
          final h = box.maxHeight;
          _place(w, h);
          final stops = [112.0, (h * 0.48).roundToDouble(), h - 8];
          final shown = _shown;
          final s = _sel == null ? null : _places[_sel!];
          return Stack(
            children: [
              Positioned.fill(
                child: _FMap(
                  view: _view,
                  art: const _FMapArt(),
                  under: null,
                  onPan: null,
                  onPanEnd: null,
                  onTap: (p) {
                    int? best;
                    var d = double.infinity;
                    for (final j in shown) {
                      final e = (Offset(_places[j].$3, _places[j].$4) - p).distance;
                      if (e < d) {
                        d = e;
                        best = j;
                      }
                    }
                    if (best != null && d < 40 / _view.zoom) {
                      _pick(best, w, h, stops);
                    } else if (_stop > 0) {
                      setState(() => _stop = 0);
                    }
                  },
                  marks: [
                    for (final j in shown)
                      (
                        _places[j].$3,
                        _places[j].$4,
                        false,
                        _FPin(on: _sel == j, icon: _icon[_places[j].$2], text: _sel == j || _view.zoom >= 1.2 ? _places[j].$1 : null),
                      ),
                  ],
                ),
              ),
              Positioned(
                left: 12,
                right: 12,
                top: 8,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const _FSearch('장소, 주소 검색'),
                    const SizedBox(height: 8),
                    SizedBox(
                      height: 44,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(vertical: 4),
                        children: [
                          for (final k in _icon.keys)
                            _FPill(
                              label: '\${_icon[k]} $k',
                              on: _kinds.contains(k),
                              onTap: () => setState(() {
                                if (!_kinds.remove(k)) _kinds.add(k);
                                if (_sel != null && _kinds.isNotEmpty && !_kinds.contains(_places[_sel!].$2)) _sel = null;
                              }),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Positioned(right: 12, top: 118, child: _FZoom(onIn: () => _view.zoomBy(1.25, w / 2, h / 2), onOut: () => _view.zoomBy(0.8, w / 2, h / 2))),
              _FSnap(
                h: h,
                stops: stops,
                stop: _stop,
                onStop: (k) => setState(() => _stop = k),
                label: '장소 시트',
                head: s == null
                    ? Text('내 주변 \${shown.length}곳', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))
                    : Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(s.$1, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                              const SizedBox(width: 8),
                              Text(s.$2, style: const TextStyle(fontSize: 13, color: Colors.black45)),
                            ],
                          ),
                          Text('★ \${s.$6} · \${s.$5} · \${s.$7}', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                        ],
                      ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (s != null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 16),
                        child: Row(
                          children: [
                            for (final (j, b) in const ['출발', '도착', '저장'].indexed)
                              Expanded(
                                child: Padding(
                                  padding: EdgeInsets.only(left: j == 0 ? 0 : 8),
                                  child: Builder(
                                    builder: (context) {
                                      final on = j == 0 ? _from == s.\$1 : j == 1 ? _to == s.\$1 : _saved.contains(s.\$1);
                                      return _FBtn(
                                        label: on ? (j == 2 ? '저장됨 ✓' : '\$b ✓') : b,
                                        height: 44,
                                        color: on ? const Color(0xFF191F28) : const Color(0xFFF2F4F6),
                                        ink: on ? Colors.white : const Color(0xFF333D4B),
                                        onTap: () => setState(() {
                                          final name = s.\$1;
                                          if (j == 0) {
                                            _from = on ? null : name;
                                          } else if (j == 1) {
                                            _to = on ? null : name;
                                          } else if (on) {
                                            _saved.remove(name);
                                          } else {
                                            _saved.add(name);
                                          }
                                        }),
                                      );
                                    },
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    for (final j in shown)
                      InkWell(
                        onTap: () => _pick(j, w, h, stops),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          child: Row(
                            children: [
                              Container(
                                width: 40,
                                height: 40,
                                alignment: Alignment.center,
                                decoration: const BoxDecoration(color: Color(0xFFF2F4F6), shape: BoxShape.circle),
                                child: Text(_icon[_places[j].$2]!, style: const TextStyle(fontSize: 18)),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(_places[j].$1, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                                    Text('\${_places[j].$2} · ★ \${_places[j].$6} · \${_places[j].$7}', style: const TextStyle(fontSize: 13, color: Colors.black45)),
                                  ],
                                ),
                              ),
                              Text(_places[j].$5, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black45)),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
${VIEW}${MAP}${MAPART}${PIN}${MAPUI}${SNAP}${BTN}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 집 구하기: 동네 묶음 → 확대하면 가격 핀으로 흩어짐 ───────────── */

const homes = () =>
  frame(
    [],
    [MATH, PHYSICS],
    stateful(
      `  static const _areas = [('강변동', 330.0, 300.0), ('숲길동', 600.0, 330.0), ('역앞동', 450.0, 560.0)];
  static const _homes = [
    (0, 280.0, 260.0, '전세', '2억 1천', '투룸', '45㎡'),
    (0, 360.0, 250.0, '월세', '500/45', '원룸', '23㎡'),
    (0, 320.0, 350.0, '전세', '1억 8천', '원룸', '28㎡'),
    (0, 390.0, 320.0, '매매', '5억 2천', '쓰리룸', '84㎡'),
    (0, 260.0, 330.0, '월세', '1000/60', '투룸', '39㎡'),
    (1, 560.0, 290.0, '전세', '3억', '투룸', '59㎡'),
    (1, 640.0, 300.0, '월세', '300/55', '원룸', '26㎡'),
    (1, 610.0, 380.0, '매매', '7억 4천', '쓰리룸', '101㎡'),
    (1, 680.0, 360.0, '전세', '2억 5천', '투룸', '49㎡'),
    (2, 420.0, 530.0, '월세', '500/70', '투룸', '42㎡'),
    (2, 490.0, 590.0, '전세', '1억 5천', '원룸', '25㎡'),
    (2, 400.0, 610.0, '월세', '200/40', '원룸', '19㎡'),
  ];
  static const _tint = [Color(0xFFA5B4FC), Color(0xFFFCA5A5), Color(0xFF86EFAC)];
  late final _view = _FView(this, 0.8, 2);
  // 흩어짐: 0 = 동네 가운데, 1 = 제자리
  late final AnimationController _spread = AnimationController(vsync: this, duration: const Duration(milliseconds: 520));
  final Set<String> _deals = {};
  int? _sel;
  int _stop = 0;
  bool _split = false;
${PLACE("480", "430", "h / 2 - 40")}
  @override
  void initState() {
    super.initState();
    _view.addListener(() {
      final s = _view.zoom >= 1.4;
      if (s == _split) return;
      setState(() => _split = s);
      s ? _spread.forward(from: 0) : _spread.reverse();
    });
  }

  @override
  void dispose() {
    _view.dispose();
    _spread.dispose();
    super.dispose();
  }

  List<int> get _shown => [for (var j = 0; j < _homes.length; j++) if (_deals.isEmpty || _deals.contains(_homes[j].$4)) j];

  void _tap(Offset p, double w, double h) {
    if (!_split) {
      var best = 0;
      for (var j = 1; j < _areas.length; j++) {
        if ((Offset(_areas[j].$2, _areas[j].$3) - p).distance < (Offset(_areas[best].$2, _areas[best].$3) - p).distance) best = j;
      }
      if ((Offset(_areas[best].$2, _areas[best].$3) - p).distance < 60) {
        HapticFeedback.selectionClick();
        _view.moveTo(_areas[best].$2, _areas[best].$3, w / 2, (h - 150) / 2, 1.6);
      }
      return;
    }
    int? best;
    var d = double.infinity;
    for (final j in _shown) {
      final e = (Offset(_homes[j].$2, _homes[j].$3) - (p + const Offset(0, 12))).distance;
      if (e < d) {
        d = e;
        best = j;
      }
    }
    if (best != null && d < 34 / _view.zoom) {
      HapticFeedback.lightImpact();
      setState(() {
        _sel = best;
        _stop = 1;
      });
    } else {
      setState(() => _sel = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth;
          final h = box.maxHeight;
          _place(w, h);
          final shown = _shown;
          final list = _sel == null ? shown : [_sel!, ...shown.where((j) => j != _sel && _homes[j].$1 == _homes[_sel!].$1)];
          return Stack(
            children: [
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: _spread,
                  builder: (context, _) {
                    final t = Curves.easeOutBack.transform(_spread.value);
                    return _FMap(
                      view: _view,
                      art: const _FMapArt(),
                      under: null,
                      onPan: null,
                      onPanEnd: null,
                      onTap: (p) => _tap(p, w, h),
                      marks: [
                        if (!_split)
                          for (var a = 0; a < _areas.length; a++)
                            if (shown.any((j) => _homes[j].$1 == a))
                              (
                                _areas[a].$2,
                                _areas[a].$3,
                                true,
                                Container(
                                  width: 68,
                                  height: 68,
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(
                                    color: const Color(0xE63B5BDB),
                                    shape: BoxShape.circle,
                                    boxShadow: [BoxShadow(color: const Color(0xFF3B5BDB).withValues(alpha: 0.2), spreadRadius: 6)],
                                  ),
                                  child: Column(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(_areas[a].$1, style: const TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.w600)),
                                      Text('\${shown.where((j) => _homes[j].$1 == a).length}', style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800, height: 1)),
                                    ],
                                  ),
                                ),
                              ),
                        if (_split)
                          for (final j in shown)
                            (
                              _areas[_homes[j].$1].$2 + (_homes[j].$2 - _areas[_homes[j].$1].$2) * t,
                              _areas[_homes[j].$1].$3 + (_homes[j].$3 - _areas[_homes[j].$1].$3) * t,
                              false,
                              Opacity(
                                opacity: _spread.value,
                                child: _FPin(on: _sel == j, icon: null, text: '\${_homes[j].$4 == '매매' ? '' : '\${_homes[j].$4} '}\${_homes[j].$5}'),
                              ),
                            ),
                      ],
                    );
                  },
                ),
              ),
              Positioned(
                left: 12,
                right: 12,
                top: 8,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const _FSearch('동네, 지하철역 검색'),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        for (final k in const ['전세', '월세', '매매'])
                          _FPill(label: k, on: _deals.contains(k), onTap: () => setState(() => _deals.contains(k) ? _deals.remove(k) : _deals.add(k))),
                      ],
                    ),
                  ],
                ),
              ),
              Positioned(
                right: 12,
                top: 118,
                child: _FZoom(
                  onIn: () => _view.zoomBy(1.4, w / 2, h / 2 - 60),
                  onOut: () {
                    setState(() => _sel = null);
                    _view.zoomBy(0.65, w / 2, h / 2 - 60);
                  },
                ),
              ),
              if (!_split)
                Positioned(
                  left: 0,
                  right: 0,
                  top: 118,
                  child: IgnorePointer(
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.7), borderRadius: BorderRadius.circular(99)),
                        child: const Text('동네를 누르면 매물이 펼쳐져요', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
                      ),
                    ),
                  ),
                ),
              _FSnap(
                h: h,
                stops: [112, (h * 0.5).roundToDouble(), h - 8],
                stop: _stop,
                onStop: (k) => setState(() => _stop = k),
                label: '매물 시트',
                head: Text(_sel == null ? '이 지도 안 매물 \${shown.length}개' : '\${_areas[_homes[_sel!].$1].$1} 매물', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                child: Column(
                  children: [
                    for (final j in list)
                      Semantics(
                        button: true,
                        selected: _sel == j,
                        label: '\${_homes[j].$4} \${_homes[j].$5}, \${_homes[j].$6}',
                        excludeSemantics: true,
                        onTap: () => setState(() => _sel = j),
                        child: GestureDetector(
                          onTap: () {
                            HapticFeedback.lightImpact();
                            setState(() => _sel = j);
                          },
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            margin: const EdgeInsets.only(bottom: 10),
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(color: _sel == j ? const Color(0xFFEEF2FF) : const Color(0xFFF7F8FA), borderRadius: BorderRadius.circular(14)),
                            child: Row(
                              children: [
                                Container(width: 72, height: 72, decoration: _fGrad(_tint[_homes[j].$1], const Color(0xFFE5E7EB), 10)),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('\${_homes[j].$4} \${_homes[j].$5}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                                      Text('\${_homes[j].$6} · \${_homes[j].$7} · \${_areas[_homes[j].$1].$1}', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
${VIEW}${MAP}${MAPART}${PIN}${MAPUI}${SNAP}${GRAD}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 여행: 분류 탭 + 사진 카드 줄, 카드와 핀이 서로 따라간다 ───────────── */

const trip = () =>
  frame(
    [],
    [PHYSICS],
    stateful(
      `  static const _trip = {
    '숙소': [
      ('바다 앞 작은 호텔', 330.0, 620.0, '1박 9만 원 · ★4.8', Color(0xFF60A5FA), Color(0xFF1E3A8A)),
      ('돌담 한옥 스테이', 260.0, 360.0, '1박 14만 원 · ★4.9', Color(0xFFD6A77A), Color(0xFF6B4423)),
      ('숲속 오두막', 640.0, 250.0, '1박 11만 원 · ★4.7', Color(0xFF4ADE80), Color(0xFF14532D)),
      ('항구 게스트하우스', 560.0, 520.0, '1박 4만 원 · ★4.5', Color(0xFFF472B6), Color(0xFF831843)),
    ],
    '맛집': [
      ('갈치 조림 골목', 410.0, 470.0, '점심 · ★4.6', Color(0xFFFB923C), Color(0xFF7C2D12)),
      ('흑돼지 거리', 520.0, 380.0, '저녁 · ★4.7', Color(0xFFF87171), Color(0xFF7F1D1D)),
      ('해녀 국수', 300.0, 560.0, '아침 · ★4.5', Color(0xFFFDE047), Color(0xFF854D0E)),
    ],
    '가 볼 곳': [
      ('해돋이 오름', 700.0, 300.0, '걸어서 40분', Color(0xFFFDBA74), Color(0xFF9A3412)),
      ('에메랄드 해변', 380.0, 680.0, '물놀이 · 노을', Color(0xFF2DD4BF), Color(0xFF134E4A)),
      ('동백 숲길', 220.0, 260.0, '산책 1시간', Color(0xFFF43F5E), Color(0xFF4C0519)),
    ],
    '카페': [
      ('창 넓은 카페', 450.0, 600.0, '바다 보기 · ★4.8', Color(0xFFA78BFA), Color(0xFF3B0764)),
      ('귤밭 카페', 600.0, 420.0, '귤 라테 · ★4.6', Color(0xFFFB923C), Color(0xFFC2410C)),
    ],
  };
  late final _view = _FView(this, 0.7, 2.2);
  final _pages = PageController(viewportFraction: 0.72);
  String _kind = '숙소';
  int _at = 0;
  final Set<String> _saved = {};
  Size _size = Size.zero;
${PLACE("330", "620", "(h - 230) / 2 + 70")}
  @override
  void dispose() {
    _view.dispose();
    _pages.dispose();
    super.dispose();
  }

  void _focus(int i) {
    final p = _trip[_kind]![i];
    _view.moveTo(p.$2, p.$3, _size.width / 2, (_size.height - 230) / 2 + 70);
  }

  void _go(int i) {
    if (_pages.hasClients) _pages.animateToPage(i, duration: const Duration(milliseconds: 420), curve: Curves.easeOutCubic);
  }

  @override
  Widget build(BuildContext context) {
    final list = _trip[_kind]!;
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth;
          final h = box.maxHeight;
          _size = box.biggest;
          _place(w, h);
          return Stack(
            children: [
              Positioned.fill(
                child: _FMap(
                  view: _view,
                  art: const _FMapArt(),
                  under: null,
                  onPan: null,
                  onPanEnd: null,
                  onTap: (p) {
                    var best = 0;
                    for (var j = 1; j < list.length; j++) {
                      if ((Offset(list[j].$2, list[j].$3 - 14) - p).distance < (Offset(list[best].$2, list[best].$3 - 14) - p).distance) best = j;
                    }
                    if ((Offset(list[best].$2, list[best].$3 - 14) - p).distance < 40 / _view.zoom) _go(best);
                  },
                  marks: [for (var j = 0; j < list.length; j++) (list[j].$2, list[j].$3, false, _FPin(on: j == _at, icon: null, text: j == _at ? list[j].$1 : '\${j + 1}'))],
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                top: 0,
                child: Container(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                  decoration: const BoxDecoration(color: Color(0xF2FFFFFF), boxShadow: [BoxShadow(color: Color(0x0F000000), blurRadius: 10, offset: Offset(0, 2))]),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('바닷가 마을 · 3박 4일', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black54)),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          for (final k in _trip.keys)
                            Semantics(
                              button: true,
                              selected: k == _kind,
                              label: k,
                              excludeSemantics: true,
                              onTap: () => _tab(k),
                              child: GestureDetector(
                                onTap: () => _tab(k),
                                child: Padding(
                                  padding: const EdgeInsets.only(right: 20),
                                  child: Column(
                                    children: [
                                      Text(k, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: k == _kind ? const Color(0xFF191F28) : Colors.black38)),
                                      const SizedBox(height: 8),
                                      AnimatedContainer(
                                        duration: const Duration(milliseconds: 280),
                                        curve: Curves.easeOutBack,
                                        height: 3,
                                        width: k == _kind ? k.length * 16.0 : 0,
                                        decoration: BoxDecoration(color: const Color(0xFF191F28), borderRadius: BorderRadius.circular(2)),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: 12,
                height: 200,
                child: PageView.builder(
                  key: ValueKey(_kind),
                  controller: _pages,
                  itemCount: list.length,
                  onPageChanged: (i) {
                    HapticFeedback.selectionClick();
                    setState(() => _at = i);
                    _focus(i);
                  },
                  itemBuilder: (context, j) {
                    final p = list[j];
                    final s = _saved.contains(p.$1);
                    return AnimatedScale(
                      scale: j == _at ? 1 : 0.92,
                      duration: const Duration(milliseconds: 320),
                      curve: Curves.easeOutCubic,
                      child: AnimatedOpacity(
                        opacity: j == _at ? 1 : 0.75,
                        duration: const Duration(milliseconds: 320),
                        child: Container(
                          margin: const EdgeInsets.symmetric(horizontal: 5),
                          clipBehavior: Clip.antiAlias,
                          decoration: BoxDecoration(
                            gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [p.$5, p.$6]),
                            borderRadius: BorderRadius.circular(18),
                            boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 24, offset: Offset(0, 8))],
                          ),
                          child: Stack(
                            children: [
                              const Positioned(
                                left: 0,
                                right: 0,
                                bottom: 0,
                                height: 100,
                                child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.transparent, Colors.black54]))),
                              ),
                              Positioned(
                                left: 16,
                                right: 16,
                                bottom: 16,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(p.$1, style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
                                    Text(p.$4, style: const TextStyle(color: Colors.white70, fontSize: 13)),
                                  ],
                                ),
                              ),
                              Positioned(
                                right: 12,
                                top: 12,
                                child: Semantics(
                                  button: true,
                                  selected: s,
                                  label: '\${p.$1} 저장',
                                  excludeSemantics: true,
                                  onTap: () => _save(p.$1),
                                  child: GestureDetector(
                                    onTap: () => _save(p.$1),
                                    child: Container(
                                      width: 36,
                                      height: 36,
                                      alignment: Alignment.center,
                                      decoration: const BoxDecoration(color: Color(0x40000000), shape: BoxShape.circle),
                                      child: TweenAnimationBuilder<double>(
                                        key: ValueKey(s),
                                        tween: Tween<double>(begin: s ? 0.3 : 1, end: 1),
                                        duration: const Duration(milliseconds: 460),
                                        curve: Curves.elasticOut,
                                        builder: (context, v, child) => Transform.scale(scale: v, child: child),
                                        child: Text(s ? '♥' : '♡', style: const TextStyle(color: Colors.white, fontSize: 18)),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  void _tab(String k) {
    HapticFeedback.selectionClick();
    setState(() {
      _kind = k;
      _at = 0;
    });
    if (_pages.hasClients) _pages.jumpToPage(0);
    _focus(0);
  }

  void _save(String name) {
    final s = _saved.contains(name);
    s ? HapticFeedback.selectionClick() : HapticFeedback.lightImpact();
    setState(() => s ? _saved.remove(name) : _saved.add(name));
  }
}
${VIEW}${MAP}${MAPART}${PIN}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 탈것 부르기: 지도를 끌어 타는 곳을 정하고, 부르면 차가 다가온다 ───────────── */

const ride = () =>
  frame(
    ["rolling-counter", "live-tracker"],
    [ASYNC, MATH, PHYSICS],
    stateful(
      `  static const _spots = [
    ('도서관 정문', 340.0, 300.0),
    ('시장 입구', 510.0, 330.0),
    ('공원 북문', 640.0, 300.0),
    ('역 2번 출구', 505.0, 440.0),
    ('학교 후문', 350.0, 450.0),
    ('강변 산책로', 420.0, 650.0),
    ('버스 차고지', 680.0, 600.0),
  ];
  static const _dest = ('회사', 760.0, 140.0);
  static const _rides = [('일반', 3, 1.0, '🚕'), ('넓은 차', 6, 1.4, '🚐'), ('조용한 차', 8, 1.8, '🚘')];
  static const _panel = 290.0;
  late final _view = _FView(this, 0.8, 1.6);
  late final AnimationController _car = AnimationController(vsync: this, duration: const Duration(seconds: 5));
  bool _lifted = false;
  int _spot = 3;
  int _ride = 0;
  String _phase = 'pick';
  int _step = 0;
  Timer? _t;
  Size _size = Size.zero;
${PLACE("505", "440", "(h - _panel) / 2 + 20")}
  @override
  void dispose() {
    _t?.cancel();
    _car.dispose();
    _view.dispose();
    super.dispose();
  }

  double get _pinY => (_size.height - _panel) / 2 + 20;

  void _land() {
    final p = _view.world(Offset(_size.width / 2, _pinY));
    var n = 0;
    for (var j = 1; j < _spots.length; j++) {
      if ((Offset(_spots[j].$2, _spots[j].$3) - p).distance < (Offset(_spots[n].$2, _spots[n].$3) - p).distance) n = j;
    }
    HapticFeedback.selectionClick();
    setState(() {
      _lifted = false;
      _spot = n;
    });
    _view.moveTo(_spots[n].$2, _spots[n].$3, _size.width / 2, _pinY);
  }

  int _fare(double m) {
    final s = _spots[_spot];
    final d = (Offset(_dest.$2, _dest.$3) - Offset(s.$2, s.$3)).distance;
    return (((4800 + d * 14) * m) / 100).round() * 100;
  }

  void _call() {
    HapticFeedback.mediumImpact();
    setState(() => _phase = 'finding');
    _t = Timer(const Duration(milliseconds: 1600), () {
      if (!mounted) return;
      HapticFeedback.lightImpact();
      setState(() {
        _phase = 'coming';
        _step = 1;
      });
      _car.duration = MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(seconds: 5);
      _car.forward(from: 0).whenComplete(() {
        if (!mounted || _phase != 'coming') return;
        HapticFeedback.mediumImpact();
        setState(() => _step = 2);
      });
    });
  }

  Widget _panelBody() {
    if (_phase == 'finding') {
      return KeyedSubtree(
        key: const ValueKey('find'),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TweenAnimationBuilder<double>(
                tween: Tween<double>(begin: 0, end: 1),
                duration: const Duration(milliseconds: 1200),
                builder: (context, v, _) => Transform.scale(
                  scale: 1 + 0.25 * math.sin(v * math.pi),
                  child: Container(width: 64, height: 64, decoration: BoxDecoration(color: const Color(0xFFF59F00).withValues(alpha: 1 - 0.5 * math.sin(v * math.pi)), shape: BoxShape.circle)),
                ),
              ),
              const SizedBox(height: 16),
              const Text('가까운 차를 찾고 있어요', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      );
    }
    if (_phase == 'coming') {
      return Column(
        key: const ValueKey('come'),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(width: 48, height: 48, alignment: Alignment.center, decoration: const BoxDecoration(color: Color(0xFFFFF4DB), shape: BoxShape.circle), child: const Text('🚕', style: TextStyle(fontSize: 24))),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(_step == 2 ? '차가 도착했어요' : '12가 3456 · 흰색', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                    Text('\${_spots[_spot].$1}에서 기다려 주세요', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          LiveTracker(steps: const ['배차 완료', '오는 중', '도착'], current: _step, eta: _step == 2 ? null : '\${_rides[_ride].$2}분', color: const Color(0xFFF59F00), spring: kSpring),
          const SizedBox(height: 12),
          _FBtn(
            label: '취소',
            height: 44,
            color: const Color(0xFFF2F4F6),
            ink: const Color(0xFF4E5968),
            onTap: () {
              _car.stop();
              setState(() {
                _phase = 'pick';
                _step = 0;
              });
            },
          ),
        ],
      );
    }
    return Column(
      key: const ValueKey('pick'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var j = 0; j < _rides.length; j++)
          Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Semantics(
              button: true,
              selected: j == _ride,
              label: '\${_rides[j].$1}, \${_rides[j].$2}분 뒤 도착, \${_fare(_rides[j].$3)}원',
              excludeSemantics: true,
              onTap: () => setState(() => _ride = j),
              child: GestureDetector(
                onTap: () {
                  HapticFeedback.selectionClick();
                  setState(() => _ride = j);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: j == _ride ? Colors.white : const Color(0xFFF7F8FA),
                    border: Border.all(color: j == _ride ? const Color(0xFF191F28) : Colors.transparent, width: 2),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      Text(_rides[j].$4, style: const TextStyle(fontSize: 24)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(_rides[j].$1, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                            Text('\${_rides[j].$2}분 뒤 도착', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                          ],
                        ),
                      ),
                      RollingCounter(value: _fare(_rides[j].$3), suffix: '원', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color(0xFF191F28))),
                    ],
                  ),
                ),
              ),
            ),
          ),
        const SizedBox(height: 6),
        _FBtn(label: '\${_rides[_ride].$1} 부르기', height: 56, color: const Color(0xFFF59F00), ink: Colors.white, onTap: _call),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = _spots[_spot];
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth;
          final h = box.maxHeight;
          _size = box.biggest;
          _place(w, h);
          return Stack(
            children: [
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: _car,
                  builder: (context, _) {
                    final t = Curves.easeInOut.transform(_car.value);
                    return _FMap(
                      view: _view,
                      art: const _FMapArt(),
                      under: null,
                      onTap: null,
                      onPan: () => _phase == 'pick' ? setState(() => _lifted = true) : null,
                      onPanEnd: () => _phase == 'pick' ? _land() : null,
                      marks: [
                        (_dest.$2, _dest.$3, false, _FPin(on: true, icon: '🏁', text: _dest.$1)),
                        if (_phase == 'coming') (s.$2 - 200 + 182 * t, s.$3 - 170 + 162 * t, true, Transform.scale(scale: _view.zoom, child: const Text('🚕', style: TextStyle(fontSize: 26)))),
                      ],
                    );
                  },
                ),
              ),
              // 가운데 고정 핀: 지도를 끄는 동안 들렸다가 놓으면 내려앉는다
              if (_phase == 'pick')
                Positioned(
                  left: 0,
                  right: 0,
                  top: _pinY - 60,
                  child: IgnorePointer(
                    child: Column(
                      children: [
                        AnimatedSlide(
                          offset: Offset(0, _lifted ? -0.3 : 0),
                          duration: const Duration(milliseconds: 380),
                          curve: Curves.elasticOut,
                          child: Column(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                decoration: BoxDecoration(color: const Color(0xFF191F28), borderRadius: BorderRadius.circular(99), boxShadow: const [BoxShadow(color: Color(0x40000000), blurRadius: 10)]),
                                child: Text(_lifted ? '여기서 탈게요' : s.$1, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
                              ),
                              Container(width: 3, height: 20, color: const Color(0xFF191F28)),
                            ],
                          ),
                        ),
                        AnimatedScale(
                          scale: _lifted ? 0.5 : 1,
                          duration: const Duration(milliseconds: 260),
                          child: Container(width: 12, height: 6, decoration: BoxDecoration(color: Colors.black26, borderRadius: BorderRadius.circular(3))),
                        ),
                      ],
                    ),
                  ),
                ),
              Positioned(
                left: 12,
                right: 12,
                top: 8,
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 12, offset: Offset(0, 2))]),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Container(width: 8, height: 8, decoration: const BoxDecoration(color: Color(0xFFF59F00), shape: BoxShape.circle)),
                          const SizedBox(width: 8),
                          Expanded(child: Text(s.$1, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                          if (_phase == 'pick') const Text('지도를 끌어 옮기기', style: TextStyle(fontSize: 12, color: Colors.black38)),
                        ],
                      ),
                      Padding(padding: const EdgeInsets.only(left: 3), child: Container(width: 2, height: 12, color: Colors.black12)),
                      Row(
                        children: [
                          Container(width: 8, height: 8, decoration: BoxDecoration(color: const Color(0xFF191F28), borderRadius: BorderRadius.circular(2))),
                          const SizedBox(width: 8),
                          Text(_dest.$1, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                height: _panel,
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
                    boxShadow: [BoxShadow(color: Color(0x1F000000), blurRadius: 24, offset: Offset(0, -6))],
                  ),
                  child: AnimatedSwitcher(duration: const Duration(milliseconds: 240), child: _panelBody()),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
${VIEW}${MAP}${MAPART}${PIN}${BTN}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 대중교통: 길 고르기 + 길 선이 차례로 그려짐 + 남은 시간 ───────────── */

/** 길 선: 구간마다 차례로 그려진다 (t: 0 → 구간 수) */
const LEGS = `
class _FLegs extends CustomPainter {
  const _FLegs(this.legs, this.t);
  final List<(String, String?, int, List<Offset>)> legs;
  final double t;

  static const color = {'걷기': Color(0xFFADB5BD), '버스': Color(0xFF3B5BDB), '지하철': Color(0xFF2F9E44)};

  @override
  void paint(Canvas canvas, Size size) {
    for (var j = 0; j < legs.length; j++) {
      final k = (t - j).clamp(0.0, 1.0);
      if (k <= 0) continue;
      final l = legs[j];
      final path = Path()..moveTo(l.$4.first.dx, l.$4.first.dy);
      for (final p in l.$4.skip(1)) {
        path.lineTo(p.dx, p.dy);
      }
      final walk = l.$1 == '걷기';
      final paint = Paint()
        ..color = color[l.$1]!
        ..style = PaintingStyle.stroke
        ..strokeWidth = walk ? 6 : 10
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
      for (final m in path.computeMetrics()) {
        final part = m.extractPath(0, m.length * k);
        if (!walk) {
          canvas.drawPath(part, paint);
          continue;
        }
        // 걷는 길은 점선
        for (var d = 0.0; d < m.length * k; d += 14) {
          canvas.drawPath(m.extractPath(d, math.min(d + 2, m.length * k)), paint);
        }
      }
    }
  }

  @override
  bool shouldRepaint(_FLegs old) => old.t != t || old.legs != legs;
}
`;

const transit = () =>
  frame(
    ["rolling-counter"],
    [ASYNC, MATH, PHYSICS],
    stateful(
      `  static const _routes = [
    ('최단 시간', 28, [
      ('걷기', null, 4, [Offset(300, 640), Offset(340, 600)]),
      ('지하철', '2호선', 17, [Offset(340, 600), Offset(340, 430), Offset(500, 430), Offset(660, 300)]),
      ('걷기', null, 7, [Offset(660, 300), Offset(720, 200)]),
    ]),
    ('최소 환승', 34, [
      ('걷기', null, 2, [Offset(300, 640), Offset(300, 600)]),
      ('버스', '간선 101', 30, [Offset(300, 600), Offset(500, 600), Offset(500, 300), Offset(720, 300)]),
      ('걷기', null, 2, [Offset(720, 300), Offset(720, 200)]),
    ]),
    ('덜 걷기', 36, [
      ('버스', '마을 7', 9, [Offset(300, 640), Offset(180, 600), Offset(180, 430)]),
      ('지하철', '5호선', 25, [Offset(180, 430), Offset(500, 430), Offset(500, 200), Offset(720, 200)]),
      ('걷기', null, 2, [Offset(720, 200), Offset(720, 190)]),
    ]),
  ];
  late final _view = _FView(this, 0.7, 2.2);
  late final AnimationController _draw = AnimationController(vsync: this, upperBound: 3, duration: const Duration(milliseconds: 1500))..forward();
  int _r = 0;
  int _stop = 1;
  int _left = 192;
  Timer? _t;
${PLACE("460", "420", "(h - (h * 0.42).roundToDouble()) / 2 + 60")}
  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _left = _left <= 0 ? 420 : _left - 1);
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    _draw.dispose();
    _view.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final route = _routes[_r];
    final legs = route.$3;
    final first = legs.firstWhere((l) => l.$1 != '걷기');
    final end = legs.last.$4.last;
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          final h = box.maxHeight;
          _place(box.maxWidth, h);
          return Stack(
            children: [
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: _draw,
                  builder: (context, _) => _FMap(
                    view: _view,
                    art: const _FMapArt(),
                    under: _FLegs(legs, _draw.value),
                    onTap: null,
                    onPan: null,
                    onPanEnd: null,
                    marks: [
                      (300.0, 640.0, true, Container(width: 16, height: 16, decoration: BoxDecoration(color: const Color(0xFF3B5BDB), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 3)))),
                      (end.dx, end.dy, false, const _FPin(on: true, icon: '🏁', text: '회사')),
                    ],
                  ),
                ),
              ),
              Positioned(
                left: 12,
                right: 12,
                top: 8,
                child: Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), boxShadow: const [BoxShadow(color: Color(0x1F000000), blurRadius: 12, offset: Offset(0, 2))]),
                  child: LayoutBuilder(
                    builder: (context, c) {
                      final seg = c.maxWidth / _routes.length;
                      return Stack(
                        children: [
                          AnimatedPositioned(
                            duration: const Duration(milliseconds: 380),
                            curve: Curves.easeOutBack,
                            left: seg * _r,
                            top: 0,
                            width: seg,
                            height: 40,
                            child: DecoratedBox(decoration: BoxDecoration(color: const Color(0xFF3B5BDB), borderRadius: BorderRadius.circular(10))),
                          ),
                          Row(
                            children: [
                              for (var j = 0; j < _routes.length; j++)
                                Expanded(
                                  child: Semantics(
                                    button: true,
                                    selected: j == _r,
                                    label: _routes[j].$1,
                                    excludeSemantics: true,
                                    onTap: () => _pick(j),
                                    child: GestureDetector(
                                      behavior: HitTestBehavior.opaque,
                                      onTap: () => _pick(j),
                                      child: SizedBox(
                                        height: 40,
                                        child: Center(
                                          child: AnimatedDefaultTextStyle(
                                            duration: const Duration(milliseconds: 200),
                                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: j == _r ? Colors.white : Colors.black45),
                                            child: Text(_routes[j].$1),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ],
                      );
                    },
                  ),
                ),
              ),
              _FSnap(
                h: h,
                stops: [132, (h * 0.42).roundToDouble(), h - 8],
                stop: _stop,
                onStop: (k) => setState(() => _stop = k),
                label: '길 안내 시트',
                head: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        RollingCounter(value: route.$2, suffix: '분', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: Color(0xFF191F28))),
                        const Spacer(),
                        Text('\${first.$2} \${_left ~/ 60}분 \${_left % 60}초 뒤 도착', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFFE03131))),
                      ],
                    ),
                    const SizedBox(height: 8),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(99),
                      child: SizedBox(
                        height: 24,
                        child: Row(
                          children: [
                            for (final (j, l) in legs.indexed)
                              Expanded(
                                flex: l.$3,
                                child: Container(
                                  margin: EdgeInsets.only(left: j == 0 ? 0 : 2),
                                  alignment: Alignment.center,
                                  color: _FLegs.color[l.$1],
                                  child: l.$3 >= 5 ? Text('\${l.$3}분', style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)) : null,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: 8),
                    for (final (j, l) in legs.indexed)
                      IntrinsicHeight(
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Column(
                              children: [
                                Container(margin: const EdgeInsets.only(top: 4), width: 12, height: 12, decoration: BoxDecoration(color: _FLegs.color[l.$1], shape: BoxShape.circle)),
                                if (j < legs.length - 1) Expanded(child: Container(width: 2, color: _FLegs.color[l.$1])),
                              ],
                            ),
                            const SizedBox(width: 12),
                            Padding(
                              padding: const EdgeInsets.only(bottom: 16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('\${l.$1} \${l.$2 ?? ''}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                                  Text('\${l.$3}분', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  void _pick(int j) {
    HapticFeedback.selectionClick();
    setState(() => _r = j);
    _draw.duration = MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 1500);
    _draw.forward(from: 0);
  }
}
${VIEW}${MAP}${MAPART}${PIN}${SNAP}${LEGS}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 산길: 높이 그래프를 훑으면 지도 위 표시가 길을 따라 움직인다 ───────────── */

const TRAILART = `
const _fTrail = [Offset(220, 700), Offset(260, 620), Offset(330, 590), Offset(380, 520), Offset(360, 450), Offset(420, 390), Offset(500, 360), Offset(540, 290), Offset(620, 260), Offset(660, 200), Offset(720, 170)];
const _fElev = [120, 160, 190, 260, 300, 340, 330, 410, 470, 520, 548];

Offset _fAlong(double t) {
  final f = t * (_fTrail.length - 1);
  final i = math.min(_fTrail.length - 2, f.floor());
  return Offset.lerp(_fTrail[i], _fTrail[i + 1], f - i)!;
}

int _fElevAt(double t) {
  final f = t * (_fElev.length - 1);
  final i = math.min(_fElev.length - 2, f.floor());
  return (_fElev[i] + (_fElev[i + 1] - _fElev[i]) * (f - i)).round();
}

/// 등고선 숲 + 산길
class _FHillArt extends StatelessWidget {
  const _FHillArt();

  @override
  Widget build(BuildContext context) {
    return const DecoratedBox(
      decoration: BoxDecoration(
        gradient: RadialGradient(
          center: Alignment(0.5, -0.6),
          radius: 0.9,
          colors: [Color(0xFFA9C99A), Color(0xFFA9C99A), Color(0xFFBFD9AE), Color(0xFFBFD9AE), Color(0xFFD2E5C3), Color(0xFFD2E5C3), Color(0xFFE3EED8)],
          stops: [0, 0.13, 0.13, 0.29, 0.29, 0.47, 0.47],
        ),
      ),
    );
  }
}

class _FTrailLine extends CustomPainter {
  const _FTrailLine();

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()..addPolygon(_fTrail, false);
    Paint line(Color c, double w) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    canvas
      ..drawPath(path, line(Colors.white, 12))
      ..drawPath(path, line(const Color(0xFF2B8A3E), 6));
  }

  @override
  bool shouldRepaint(_FTrailLine old) => false;
}

/// 높이 그래프와 지금 자리 선
class _FElevChart extends CustomPainter {
  const _FElevChart(this.t, this.scrub);
  final double t;
  final bool scrub;

  @override
  void paint(Canvas canvas, Size size) {
    final pts = [for (var j = 0; j < _fElev.length; j++) Offset(j / (_fElev.length - 1) * size.width, size.height - (_fElev[j] - 100) / 480 * size.height)];
    final area = Path()
      ..moveTo(0, size.height)
      ..addPolygon(pts, false)
      ..lineTo(size.width, size.height)
      ..close();
    canvas
      ..drawPath(area, Paint()..color = const Color(0x222B8A3E))
      ..drawPath(
        Path()..addPolygon(pts, false),
        Paint()
          ..color = const Color(0xFF2B8A3E)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5,
      )
      ..drawLine(Offset(t * size.width, 0), Offset(t * size.width, size.height), Paint()
        ..color = scrub ? const Color(0xFFF08C00) : const Color(0xFF1C7ED6)
        ..strokeWidth = 2);
  }

  @override
  bool shouldRepaint(_FElevChart old) => old.t != t || old.scrub != scrub;
}
`;

const trail = () =>
  frame(
    ["slide-to-act"],
    [ASYNC, MATH, PHYSICS],
    stateful(
      `  static const _panel = 250.0;
  late final _view = _FView(this, 0.7, 2.2);
  double _me = 0.18;
  double? _scrub;
  bool _rec = false;
  int _sec = 0;
  Timer? _t;
${PLACE("470", "440", "(h - _panel) / 2 + 10")}
  @override
  void dispose() {
    _t?.cancel();
    _view.dispose();
    super.dispose();
  }

  void _start() {
    setState(() => _rec = true);
    _t?.cancel();
    _t = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() {
        _sec++;
        _me = math.min(1, _me + 0.01);
      });
    });
  }

  void _onChart(double x, double w) {
    final v = (x / w).clamp(0.0, 1.0);
    if (_scrub == null || (v * 10).round() != (_scrub! * 10).round()) HapticFeedback.selectionClick();
    setState(() => _scrub = v);
  }

  @override
  Widget build(BuildContext context) {
    final t = _scrub ?? _me;
    final at = _fAlong(t);
    return SafeArea(
      bottom: false,
      child: LayoutBuilder(
        builder: (context, box) {
          _place(box.maxWidth, box.maxHeight);
          return Stack(
            children: [
              Positioned.fill(
                child: _FMap(
                  view: _view,
                  art: const _FHillArt(),
                  under: const _FTrailLine(),
                  onTap: null,
                  onPan: null,
                  onPanEnd: null,
                  marks: [
                    (720.0, 170.0, false, const _FPin(on: true, icon: '⛰️', text: '정상 548m')),
                    (
                      at.dx,
                      at.dy,
                      true,
                      Container(
                        width: 20,
                        height: 20,
                        decoration: BoxDecoration(
                          color: _scrub == null ? const Color(0xFF1C7ED6) : const Color(0xFFF08C00),
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 3),
                          boxShadow: const [BoxShadow(color: Color(0x40000000), blurRadius: 8)],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                height: _panel,
                child: Container(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
                    boxShadow: [BoxShadow(color: Color(0x1F000000), blurRadius: 24, offset: Offset(0, -6))],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              _scrub != null ? '이 지점은' : (_rec ? '기록 중 \${_sec ~/ 60}:\${(_sec % 60).toString().padLeft(2, '0')}' : '숲길 정상 코스'),
                              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                            ),
                          ),
                          Text('\${(t * 6.2).toStringAsFixed(1)}km · 높이 \${_fElevAt(t)}m', style: const TextStyle(fontSize: 13, color: Colors.black54)),
                        ],
                      ),
                      const SizedBox(height: 8),
                      LayoutBuilder(
                        builder: (context, c) => Semantics(
                          slider: true,
                          label: '높이 그래프, 훑으면 지도에 위치가 보여요',
                          value: '\${_fElevAt(t)}m',
                          child: GestureDetector(
                            onHorizontalDragStart: (d) => _onChart(d.localPosition.dx, c.maxWidth),
                            onHorizontalDragUpdate: (d) => _onChart(d.localPosition.dx, c.maxWidth),
                            onHorizontalDragEnd: (_) => setState(() => _scrub = null),
                            onTapDown: (d) => _onChart(d.localPosition.dx, c.maxWidth),
                            onTapUp: (_) => setState(() => _scrub = null),
                            child: CustomPaint(size: Size(c.maxWidth, 84), painter: _FElevChart(t, _scrub != null)),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      _rec
                          ? _FBtn(
                              label: '기록 멈추기',
                              height: 56,
                              color: const Color(0xFFF2F4F6),
                              ink: const Color(0xFF191F28),
                              onTap: () {
                                HapticFeedback.mediumImpact();
                                _t?.cancel();
                                setState(() => _rec = false);
                              },
                            )
                          : SlideToAct(label: '밀어서 기록 시작', completedLabel: '출발!', spring: kSpring, onCompleted: _start),
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
${VIEW}${MAP}${PIN}${TRAILART}${BTN}`,
      "TickerProviderStateMixin",
    ),
  );

/* ───────────── 음악: 재생 막대를 끌어 올리면 그대로 커져 전체 재생 화면 ───────────── */

const music = () =>
  frame(
    ["double-tap-like", "reorder-list"],
    [ASYNC, MATH, PHYSICS],
    stateful(
      `  static const _shelves = ['출근길에 듣는 노래', '비 오는 날', '집중할 때', '새로 나온 앨범'];
  final List<(String, String, Color, Color, int)> _queue = [
    ('새벽 산책', '잔잔한 밴드', const Color(0xFFE0565B), const Color(0xFF5B1A3A), 214),
    ('비 오는 창가', '오후의 피아노', const Color(0xFF3B82C4), const Color(0xFF16324F), 187),
    ('여름 끝자락', '바다 소년단', const Color(0xFFE8A33D), const Color(0xFF7A3B12), 201),
    ('퇴근길', '도시 산책자', const Color(0xFF3FA37A), const Color(0xFF123B2C), 176),
    ('밤의 정원', '달빛 오케스트라', const Color(0xFF8B5CF6), const Color(0xFF2A1458), 233),
  ];
  // 막대 위쪽 자리: 0 = 전체 화면, _rest = 접힌 막대
  late final AnimationController _y = AnimationController.unbounded(vsync: this, value: 100000)..addListener(() => setState(() {}));
  double _rest = 0;
  bool _open = false;
  int _at = 0;
  bool _playing = false;
  int _sec = 0;
  final Set<String> _liked = {};
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    _y.dispose();
    super.dispose();
  }

  (String, String, Color, Color, int) get _cur => _queue[_at];

  void _tick() {
    _t?.cancel();
    if (!_playing) return;
    _t = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => _sec = (_sec + 1) % _cur.$5);
    });
  }

  void _play(String title) {
    HapticFeedback.lightImpact();
    setState(() {
      _at = _queue.indexWhere((x) => x.$1 == title);
      _sec = 0;
      _playing = true;
    });
    _tick();
  }

  void _toggle() {
    HapticFeedback.lightImpact();
    setState(() => _playing = !_playing);
    _tick();
  }

  void _step(int d) {
    HapticFeedback.selectionClick();
    setState(() {
      _at = (_at + d + _queue.length) % _queue.length;
      _sec = 0;
    });
  }

  void _snap(bool open, [double v = 0]) {
    if (open != _open) HapticFeedback.selectionClick();
    _open = open;
    final to = open ? 0.0 : _rest;
    if (MediaQuery.disableAnimationsOf(context)) {
      _y.value = to;
    } else {
      _y.animateWith(SpringSimulation(kSpring, _y.value, to, v));
    }
  }

  void _like(bool v) => setState(() => v ? _liked.add(_cur.$1) : _liked.remove(_cur.$1));

  static String _clock(int s) => '\${s ~/ 60}:\${(s % 60).toString().padLeft(2, '0')}';

  Widget _home() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 120),
      children: [
        const Text('좋은 아침이에요', style: TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 2.9,
          children: [
            for (var j = 0; j < 4; j++)
              Semantics(
                button: true,
                label: _shelves[j],
                excludeSemantics: true,
                onTap: () => _play(_queue[j].$1),
                child: GestureDetector(
                  onTap: () => _play(_queue[j].$1),
                  child: Container(
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(color: Colors.white12, borderRadius: BorderRadius.circular(6)),
                    child: Row(
                      children: [
                        AspectRatio(aspectRatio: 1, child: DecoratedBox(decoration: _fGrad(_queue[j].$3, _queue[j].$4, 0))),
                        const SizedBox(width: 10),
                        Expanded(child: Text(_shelves[j], maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700, height: 1.2))),
                      ],
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 28),
        const Text('오늘의 추천', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        SizedBox(
          height: 190,
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              for (final x in _queue)
                Semantics(
                  button: true,
                  label: '\${x.$1}, \${x.$2}',
                  excludeSemantics: true,
                  onTap: () => _play(x.$1),
                  child: GestureDetector(
                    onTap: () => _play(x.$1),
                    child: Container(
                      width: 140,
                      margin: const EdgeInsets.only(right: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 140,
                            height: 140,
                            decoration: _fGrad(x.$3, x.$4, 6).copyWith(boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 24, offset: Offset(0, 8))]),
                          ),
                          const SizedBox(height: 8),
                          Text(x.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
                          Text(x.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white60, fontSize: 12)),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _round(String label, IconData icon, VoidCallback onTap, {required bool big}) => Semantics(
        button: true,
        label: label,
        excludeSemantics: true,
        onTap: onTap,
        child: GestureDetector(
          onTap: onTap,
          child: Container(
            width: big ? 64 : 48,
            height: big ? 64 : 48,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: big ? Colors.white : Colors.transparent, shape: BoxShape.circle),
            child: Icon(icon, size: big ? 34 : 32, color: big ? Colors.black : Colors.white),
          ),
        ),
      );

  Widget _full(double fullOpacity) {
    final c = _cur;
    final liked = _liked.contains(c.$1);
    return IgnorePointer(
      ignoring: !_open,
      child: Opacity(
        opacity: fullOpacity,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onVerticalDragStart: (_) => _y.stop(),
              onVerticalDragUpdate: (d) => _y.value = (_y.value + d.delta.dy).clamp(0.0, _rest),
              onVerticalDragEnd: (d) => _snapEnd(d.velocity.pixelsPerSecond.dy),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
                child: Row(
                  children: [
                    IconButton(tooltip: '접기', onPressed: () => _snap(false), icon: const Icon(Icons.keyboard_arrow_down, color: Colors.white)),
                    const Expanded(child: Text('지금 재생 중', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600))),
                    const SizedBox(width: 48),
                  ],
                ),
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
                children: [
                  AspectRatio(
                    aspectRatio: 1,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: DoubleTapLike(
                        liked: liked,
                        semanticLabel: '\${c.$1} 좋아요',
                        onChanged: _like,
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 600),
                          decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [c.$3, c.$4])),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(c.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                            Text(c.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 15)),
                          ],
                        ),
                      ),
                      Semantics(
                        button: true,
                        selected: liked,
                        label: '좋아요',
                        excludeSemantics: true,
                        onTap: () => _like(!liked),
                        child: GestureDetector(
                          onTap: () {
                            HapticFeedback.lightImpact();
                            _like(!liked);
                          },
                          child: TweenAnimationBuilder<double>(
                            key: ValueKey(liked),
                            tween: Tween<double>(begin: liked ? 0.5 : 1, end: 1),
                            duration: const Duration(milliseconds: 460),
                            curve: Curves.elasticOut,
                            builder: (context, v, child) => Transform.scale(scale: v, child: child),
                            child: Text(liked ? '♥' : '♡', style: TextStyle(fontSize: 24, color: liked ? const Color(0xFF1ED760) : Colors.white70)),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(2),
                    child: LinearProgressIndicator(value: _sec / c.$5, minHeight: 4, color: Colors.white, backgroundColor: Colors.white24),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(_clock(_sec), style: const TextStyle(color: Colors.white60, fontSize: 12)),
                      Text(_clock(c.$5), style: const TextStyle(color: Colors.white60, fontSize: 12)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _round('이전 곡', Icons.skip_previous_rounded, () => _step(-1), big: false),
                      const SizedBox(width: 32),
                      _round(_playing ? '멈춤' : '재생', _playing ? Icons.pause_rounded : Icons.play_arrow_rounded, _toggle, big: true),
                      const SizedBox(width: 32),
                      _round('다음 곡', Icons.skip_next_rounded, () => _step(1), big: false),
                    ],
                  ),
                  const SizedBox(height: 32),
                  const Text('다음 곡', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  ReorderList(
                    itemCount: _queue.length,
                    itemKey: (i) => _queue[i].$1,
                    itemLabel: (i) => _queue[i].$1,
                    spacing: 4,
                    borderRadius: 8,
                    handleColor: Colors.white60,
                    spring: kSpring,
                    onReorder: (from, to) => setState(() {
                      final playing = c.$1;
                      _queue.insert(to, _queue.removeAt(from));
                      _at = _queue.indexWhere((x) => x.$1 == playing);
                    }),
                    itemBuilder: (context, i, handle) {
                      final x = _queue[i];
                      final now = x.$1 == c.$1;
                      return Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(color: now ? Colors.white24 : Colors.white10, borderRadius: BorderRadius.circular(8)),
                        child: Row(
                          children: [
                            Container(width: 40, height: 40, decoration: _fGrad(x.$3, x.$4, 4)),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(x.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: now ? const Color(0xFF1ED760) : Colors.white)),
                                  Text(x.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white60, fontSize: 12)),
                                ],
                              ),
                            ),
                            handle,
                          ],
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _snapEnd(double v) => _snap(v.abs() > 500 ? v < 0 : _y.value < _rest / 2, v);

  @override
  Widget build(BuildContext context) {
    final c = _cur;
    return ColoredBox(
      color: const Color(0xFF121212),
      child: SafeArea(
        bottom: false,
        child: LayoutBuilder(
          builder: (context, box) {
            final h = box.maxHeight;
            final rest = math.max(0.0, h - 8 - 60);
            _rest = rest;
            final y = _y.value.clamp(0.0, rest);
            final shrink = rest == 0 ? 1.0 : y / rest; // 1 = 막대, 0 = 전체
            final side = shrink * 8;
            final miniOpacity = ((shrink - 0.75) / 0.25).clamp(0.0, 1.0);
            final fullOpacity = (1 - shrink / 0.45).clamp(0.0, 1.0);
            return Stack(
              children: [
                Positioned.fill(child: _home()),
                Positioned(
                  left: side,
                  right: side,
                  top: y,
                  height: h - y - shrink * 8,
                  child: Container(
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(shrink * 10), boxShadow: const [BoxShadow(color: Color(0x59000000), blurRadius: 24, offset: Offset(0, -4))]),
                    child: Stack(
                      children: [
                        // 앨범 그림 색을 따라 바뀌는 배경
                        Positioned.fill(child: AnimatedContainer(duration: const Duration(milliseconds: 600), color: c.$3)),
                        Positioned.fill(
                          child: Opacity(
                            opacity: 0.55 + 0.45 * (1 - shrink),
                            child: const DecoratedBox(
                              decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x26121212), Color(0xFF121212)], stops: [0, 0.72])),
                            ),
                          ),
                        ),
                        // 접힌 막대: 누르거나 위로 끌면 커진다
                        Positioned(
                          left: 0,
                          right: 0,
                          top: 0,
                          height: 60,
                          child: IgnorePointer(
                            ignoring: _open,
                            child: Opacity(
                              opacity: miniOpacity,
                              child: Semantics(
                                label: '\${c.$1}, \${_playing ? '재생 중' : '멈춤'}',
                                hint: '누르면 크게',
                                onTap: () => _snap(true),
                                child: GestureDetector(
                                  behavior: HitTestBehavior.opaque,
                                  onTap: () => _snap(true),
                                  onVerticalDragStart: (_) => _y.stop(),
                                  onVerticalDragUpdate: (d) => _y.value = (_y.value + d.delta.dy).clamp(0.0, _rest),
                                  onVerticalDragEnd: (d) => _snapEnd(d.velocity.pixelsPerSecond.dy),
                                  child: Stack(
                                    children: [
                                      Padding(
                                        padding: const EdgeInsets.symmetric(horizontal: 10),
                                        child: Row(
                                          children: [
                                            Container(width: 40, height: 40, decoration: _fGrad(c.$3, c.$4, 4)),
                                            const SizedBox(width: 12),
                                            Expanded(
                                              child: Column(
                                                mainAxisAlignment: MainAxisAlignment.center,
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(c.$1, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w700)),
                                                  Text(c.$2, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 12)),
                                                ],
                                              ),
                                            ),
                                            IconButton(
                                              tooltip: _playing ? '멈춤' : '재생',
                                              onPressed: _toggle,
                                              icon: Icon(_playing ? Icons.pause : Icons.play_arrow, color: Colors.white),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Positioned(
                                        left: 8,
                                        right: 8,
                                        bottom: 0,
                                        height: 2,
                                        child: ColoredBox(
                                          color: Colors.white24,
                                          child: FractionallySizedBox(alignment: Alignment.centerLeft, widthFactor: _sec / c.$5, child: const ColoredBox(color: Colors.white)),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                        Positioned.fill(
                          child: ClipRect(
                            child: OverflowBox(alignment: Alignment.topCenter, minHeight: h, maxHeight: h, child: _full(fullOpacity)),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
${GRAD_DIAG}`,
      "SingleTickerProviderStateMixin",
    ),
  );

const FRAMES: Partial<Record<FrameKind, (name: string) => FrameCode>> = {
  game,
  clock,
  match,
  piano,
  tarot,
  lesson,
  donate,
  draw,
  weather,
  booking,
  calendar,
  todo,
  diary,
  scan,
  health,
  diet,
  pills,
  workout,
  golf,
  sleep,
  cooking,
  baby,
  care,
  pet,
  shop,
  grocery,
  order,
  gift,
  waitlist,
  fashion,
  beauty,
  hotspot,
  chat,
  ai,
  market,
  club,
  dating,
  survey,
  jobs,
  school,
  video,
  toon,
  book,
  news,
  photo,
  fandom,
  seats,
  places,
  homes,
  trip,
  ride,
  transit,
  trail,
  music,
};

export const DART_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function dartFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`Flutter 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
