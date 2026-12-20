// 분야별 첫 화면 — Flutter. 각 화면은 _Frame 위젯 하나와 _F 로 시작하는 보조 위젯으로 이뤄진다.
// 앱 뼈대(app_shell.dart) 끝에 붙고, 뼈대의 kBrand · kSpring · kBackground 를 그대로 쓴다.
// 기법은 같은 폴더의 Tactile 템플릿을 불러 쓰고(motions 에 적은 것), 템플릿이 없는 손맛은 여기서 직접 그린다.

import type { FrameKind } from "./frames.js";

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
                  child: Opacity(opacity: t.clamp(0, 1), child: child),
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

const FRAMES: Partial<Record<FrameKind, (name: string) => FrameCode>> = {
  game,
  clock,
};

export const DART_FRAME_KINDS = Object.keys(FRAMES) as FrameKind[];

export function dartFrame(kind: FrameKind, name: string): FrameCode {
  const f = FRAMES[kind];
  if (!f) throw new Error(`Flutter 분야 화면이 없습니다: ${kind}`);
  return f(name);
}
