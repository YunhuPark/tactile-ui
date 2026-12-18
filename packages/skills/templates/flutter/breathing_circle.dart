// Tactile · Breathing Circle (숨쉬기 원)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 들이쉴 때 천천히 커지고 내쉴 때 작아지는 원.
// 숨은 시간을 따라야 하므로 스프링 대신 정해진 시간의 부드러운 곡선을 쓴다.
// 들이쉬기 시작에 lightImpact, 내쉬기 시작에 selectionClick — 눈을 감아도 손으로 박자를 안다.
// 동작 줄이기면 원은 그대로 두고 글자와 진동만 바뀐다. 멈추면 작은 원으로 돌아간다.
//
// BreathingCircle(running: _on, onCycle: (n) => setState(() => _count = n))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class BreathingCircle extends StatefulWidget {
  const BreathingCircle({
    super.key,
    required this.running,
    this.inhale = const Duration(seconds: 4),
    this.exhale = const Duration(seconds: 6),
    this.size = 180,
    this.color,
    this.inhaleLabel = '들이쉬기',
    this.exhaleLabel = '내쉬기',
    this.onCycle,
  });

  final bool running;
  final Duration inhale;
  final Duration exhale;
  final double size;
  final Color? color;
  final String inhaleLabel;
  final String exhaleLabel;

  /// 한 번 들이쉬고 내쉴 때마다 몇 번째인지 알려 준다.
  final ValueChanged<int>? onCycle;

  @override
  State<BreathingCircle> createState() => _BreathingCircleState();
}

class _BreathingCircleState extends State<BreathingCircle> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this);
  bool? _inhaling; // null = 멈춤
  int _cycles = 0;
  int _run = 0; // 멈췄다 다시 시작하면 이전 박자를 버린다

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (widget.running && _inhaling == null && _run == 0) {
      // 처음 그리는 중에는 setState 를 부를 수 없어 다음 프레임에 시작한다.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && widget.running && _inhaling == null) _start();
      });
    }
  }

  @override
  void didUpdateWidget(BreathingCircle old) {
    super.didUpdateWidget(old);
    if (widget.running && !old.running) _start();
    if (!widget.running && old.running) _stopBreathing();
  }

  bool get _reduce => MediaQuery.disableAnimationsOf(context);

  Future<void> _start() async {
    final run = ++_run;
    _cycles = 0;
    while (mounted && run == _run) {
      setState(() => _inhaling = true);
      HapticFeedback.lightImpact();
      await _to(1, widget.inhale);
      if (!mounted || run != _run) return;
      setState(() => _inhaling = false);
      HapticFeedback.selectionClick();
      await _to(0, widget.exhale);
      if (!mounted || run != _run) return;
      _cycles++;
      widget.onCycle?.call(_cycles);
    }
  }

  /// 원을 target 으로 옮긴다. 동작 줄이기면 원은 그대로 두고 시간만 기다린다.
  Future<void> _to(double target, Duration d) async {
    if (_reduce) {
      await Future<void>.delayed(d);
      return;
    }
    try {
      await _c.animateTo(target, duration: d, curve: Curves.easeInOut).orCancel;
    } on TickerCanceled {
      // 멈추거나 화면을 떠나면 그대로 끝낸다.
    }
  }

  void _stopBreathing() {
    _run++;
    setState(() => _inhaling = null);
    if (_reduce) {
      _c.value = 0;
    } else {
      _c.animateTo(0, duration: const Duration(milliseconds: 600), curve: Curves.easeOut);
    }
  }

  @override
  void dispose() {
    _run++;
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final label = _inhaling == null ? '' : (_inhaling! ? widget.inhaleLabel : widget.exhaleLabel);
    return SizedBox(
      width: widget.size,
      height: widget.size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          AnimatedBuilder(
            animation: _c,
            builder: (context, _) {
              final scale = 0.55 + 0.45 * _c.value;
              return Stack(
                alignment: Alignment.center,
                children: [
                  Transform.scale(
                    scale: scale,
                    child: Container(
                      decoration: BoxDecoration(shape: BoxShape.circle, color: color.withValues(alpha: 0.12 + 0.18 * _c.value)),
                    ),
                  ),
                  Transform.scale(
                    scale: scale,
                    child: Padding(
                      padding: EdgeInsets.all(widget.size * 0.18),
                      child: Container(decoration: BoxDecoration(shape: BoxShape.circle, color: color.withValues(alpha: 0.9))),
                    ),
                  ),
                ],
              );
            },
          ),
          Semantics(
            container: true,
            liveRegion: true,
            child: Text(label, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }
}
