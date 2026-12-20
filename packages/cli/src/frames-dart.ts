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

/* ───────────── 게임: 보상 상자를 흔들어 열면 코인이 튄다 ───────────── */

const game = () =>
  frame(
    ["confetti-burst", "rolling-counter"],
    [MATH],
    stateful(
      `  final _confetti = GlobalKey<ConfettiBurstState>();
  late final AnimationController _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 340));
  int _coins = 1240;
  bool _busy = false;
  bool _open = false;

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
                          const Icon(Icons.monetization_on_rounded, color: Color(0xFFFCD34D), size: 20),
                          const SizedBox(width: 6),
                          RollingCounter(value: _coins, style: white.copyWith(fontSize: 16), semanticsLabel: '코인 $_coins개'),
                        ],
                      ),
                    ),
                    const Spacer(),
                    const Text('레벨 12', style: white),
                  ],
                ),
                const SizedBox(height: 28),
                Text(_open ? '+120 코인!' : '오늘의 보상 상자', style: white.copyWith(fontSize: 24)),
                const SizedBox(height: 4),
                Text(_open ? '내일 또 열 수 있어요' : '눌러서 열어 보세요', style: TextStyle(color: Colors.white.withValues(alpha: 0.6))),
                Expanded(
                  child: Center(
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
                  onTap: () => setState(() => _open = false),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    for (final t in ['상점', '가방', '친구']) ...[
                      if (t != '상점') const SizedBox(width: 10),
                      Expanded(
                        child: _FBouncy(
                          label: t,
                          color: Colors.white.withValues(alpha: 0.16),
                          ink: Colors.white,
                          shadow: Colors.black.withValues(alpha: 0.35),
                          onTap: () {},
                        ),
                      ),
                    ],
                  ],
                ),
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
                child: Icon(j == 2 ? Icons.diamond_rounded : Icons.monetization_on_rounded, size: 30, color: j == 2 ? const Color(0xFF67E8F9) : const Color(0xFFFCD34D)),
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
                      Text('\${_two(_now.hour)}:\${_two(_now.minute)}', style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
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
                  color: _state == 'before' ? const Color(0xFF12B886) : const Color(0xFF4263EB),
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
            CircleAvatar(radius: 22, backgroundColor: j == 0 ? const Color(0xFF3B82F6) : const Color(0xFFEF4444)),
            const SizedBox(height: 8),
            Text(_teams[j], style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700)),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    final done = _min >= 90;
    const big = TextStyle(color: Colors.white, fontSize: 48, fontWeight: FontWeight.w900, fontFeatures: [FontFeature.tabularFigures()]);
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
                              child: Row(
                                children: [
                                  ValueFlash(value: _score[0], semanticLabel: '\${_teams[0]} 점수', up: const Color(0xFF22C55E), style: big),
                                  const Text(' : ', style: TextStyle(color: Colors.white30, fontSize: 48, fontWeight: FontWeight.w900)),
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
  ];
  int _sel = 2;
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
                        child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF8CE99A), Color(0xFF2B8A3E)], begin: Alignment.topLeft, end: Alignment.bottomRight))),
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
                            Icon(full ? Icons.park_rounded : Icons.spa_rounded, size: 44, color: const Color(0xFF2B8A3E)),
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
    stateful(`  static const _inks = [Color(0xFF191F28), Color(0xFFE03131), Color(0xFF1C7ED6), Color(0xFF2F9E44), Color(0xFFF59F00)];
  final _undo = UndoSnackbarController();
  final List<_FStroke> _lines = [
    _FStroke(const Color(0xFF1C7ED6), 6, const [Offset(60, 120), Offset(120, 80), Offset(200, 150), Offset(280, 110)]),
    _FStroke(const Color(0xFFF59F00), 10, const [Offset(90, 260), Offset(170, 210), Offset(250, 270)]),
  ];
  final List<_FStroke> _gone = [];
  int _ink = 0;
  double _width = 6;
  double _scale = 1;
  double _startScale = 1;
  int _fingers = 0;
  bool _moved = false;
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
                            _downAt = e.timeStamp;
                          }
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
                            if (d.pointerCount == 1) {
                              setState(() => _lines.add(_FStroke(_inks[_ink], _width, [d.localFocalPoint / _scale])));
                            }
                          },
                          onScaleUpdate: (d) {
                            if (d.focalPointDelta.distance > 1) _moved = true;
                            if (d.pointerCount >= 2) {
                              setState(() => _scale = (_startScale * d.scale).clamp(1.0, 3.0));
                            } else if (_lines.isNotEmpty) {
                              setState(() => _lines.last.points.add(d.localFocalPoint / _scale));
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
                    IconButton(tooltip: '되돌리기', onPressed: _back, icon: const Icon(Icons.undo_rounded)),
                    IconButton(tooltip: '다시 하기', onPressed: _redo, icon: const Icon(Icons.redo_rounded)),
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
                      height: 150,
                      color: Colors.white,
                      format: (v) => '\${v.round()}°',
                      points: [for (var j = 0; j < _temps.length; j++) ChartPoint('\${j * 2}시', _temps[j])],
                      // 점마다 울리는 진동은 차트가 낸다. 여기서는 하늘만 바꾼다
                      onScrub: (i) {
                        if (i != null && i != _at) setState(() => _at = i);
                      },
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
            style: FilledButton.styleFrom(backgroundColor: _color, disabledBackgroundColor: const Color(0xFFD1D6DB), minimumSize: const Size.fromHeight(56)),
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
                        SegmentedButton<bool>(
                          showSelectedIcon: false,
                          segments: const [ButtonSegment(value: true, label: Text('달')), ButtonSegment(value: false, label: Text('주'))],
                          selected: {_month},
                          onSelectionChanged: (v) {
                            HapticFeedback.selectionClick();
                            setState(() => _month = v.first);
                          },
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
                                child: Stack(
                                  alignment: Alignment.centerLeft,
                                  children: [
                                    Text(x.title, style: TextStyle(fontSize: 16, color: x.done ? Colors.black38 : Colors.black87)),
                                    // 취소선이 왼쪽에서 오른쪽으로 그어진다
                                    TweenAnimationBuilder<double>(
                                      tween: Tween(end: x.done ? 1 : 0),
                                      duration: const Duration(milliseconds: 250),
                                      builder: (context, w, _) => FractionallySizedBox(widthFactor: w, child: Container(height: 2, color: Colors.black26)),
                                    ),
                                  ],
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
                filled: true,
                fillColor: Colors.white.withValues(alpha: 0.8),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: const Color(0xFF191F28), minimumSize: const Size.fromHeight(48)),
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
                      gradient: const LinearGradient(colors: [Color(0xFF4ADE80), Color(0xFF166534)]),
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
                  Container(width: 56, height: 56, decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), gradient: const LinearGradient(colors: [Color(0xFF4ADE80), Color(0xFF166534)]))),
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
                      Icon(Icons.flash_auto_rounded, color: Colors.white54, size: 18),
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
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.15), shape: BoxShape.circle),
                        child: const Icon(Icons.cameraswitch_rounded, color: Colors.white, size: 20),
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
};

export const DART_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function dartFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`Flutter 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
