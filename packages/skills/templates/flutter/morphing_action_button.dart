// Tactile · Morphing Action Button ([결제하기] → 로딩 → ✓ 완료)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 버튼이 원으로 줄어들며 진행 중임을 보여 주고(빈 대기 없음),
// 완료 heavyImpact + 체크 그리기, 실패 시 좌우로 흔들고 원래 버튼으로 복귀.
//
// MorphingActionButton(label: '결제하기', onPressed: () async => await api.pay())
import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

enum MorphState { idle, loading, success, failure }

class MorphingActionButton extends StatefulWidget {
  const MorphingActionButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.successLabel = '완료',
    this.failureLabel = '다시 시도해 주세요',
    this.color,
    this.labelColor = Colors.white,
    this.height = 56,
    this.resetAfter,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final String label;

  /// 예외를 던지면 실패로 처리한다.
  final FutureOr<void> Function()? onPressed;
  final String successLabel;
  final String failureLabel;
  final Color? color;

  /// 글자와 도는 표시의 색. 밝은 버튼이면 어두운 색으로.
  final Color labelColor;
  final double height;

  /// 성공 후 이 시간이 지나면 처음 버튼으로 돌아간다. null 이면 완료 상태 유지.
  final Duration? resetAfter;
  final SpringDescription spring;

  @override
  State<MorphingActionButton> createState() => MorphingActionButtonState();
}

class MorphingActionButtonState extends State<MorphingActionButton> with TickerProviderStateMixin {
  // 0 = 가로로 꽉 찬 버튼, 1 = 원.
  late final AnimationController _morph = AnimationController.unbounded(vsync: this);
  late final AnimationController _spin =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
  late final AnimationController _check =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 320));
  late final AnimationController _shake =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  MorphState _state = MorphState.idle;
  Timer? _resetTimer;

  MorphState get state => _state;

  bool get _reduce => MediaQuery.disableAnimationsOf(context);

  void _springMorph(double target) {
    if (_reduce) {
      _morph.value = target;
      return;
    }
    _morph.animateWith(SpringSimulation(widget.spring, _morph.value, target, 0));
  }

  /// 처음 버튼 상태로 되돌린다.
  void reset() {
    _resetTimer?.cancel();
    _spin.stop();
    _check.value = 0;
    setState(() => _state = MorphState.idle);
    _springMorph(0);
  }

  Future<void> _press() async {
    if (_state != MorphState.idle || widget.onPressed == null) return;
    HapticFeedback.lightImpact();
    setState(() => _state = MorphState.loading);
    _springMorph(1);
    if (!_reduce) _spin.repeat();
    try {
      await widget.onPressed!();
      if (!mounted) return;
      _spin.stop();
      HapticFeedback.heavyImpact();
      setState(() => _state = MorphState.success);
      if (_reduce) {
        _check.value = 1;
      } else {
        _check.forward(from: 0);
      }
      if (widget.resetAfter != null) {
        _resetTimer = Timer(widget.resetAfter!, () {
          if (mounted) reset();
        });
      }
    } catch (_) {
      if (!mounted) return;
      _spin.stop();
      HapticFeedback.mediumImpact();
      setState(() => _state = MorphState.failure);
      _springMorph(0);
      if (!_reduce) await _shake.forward(from: 0);
      await Future<void>.delayed(const Duration(milliseconds: 900));
      if (mounted && _state == MorphState.failure) setState(() => _state = MorphState.idle);
    }
  }

  @override
  void dispose() {
    _resetTimer?.cancel();
    _morph.dispose();
    _spin.dispose();
    _check.dispose();
    _shake.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final base = widget.color ?? scheme.primary;
    final color = _state == MorphState.failure ? scheme.error : base;
    final h = widget.height;
    final semantic = switch (_state) {
      MorphState.idle => widget.label,
      MorphState.loading => '${widget.label} 진행 중',
      MorphState.success => widget.successLabel,
      MorphState.failure => widget.failureLabel,
    };

    return Semantics(
      button: true,
      liveRegion: true,
      enabled: _state == MorphState.idle && widget.onPressed != null,
      label: semantic,
      onTap: _state == MorphState.idle ? _press : null,
      excludeSemantics: true,
      child: LayoutBuilder(builder: (context, constraints) {
        final full = constraints.maxWidth.isFinite ? constraints.maxWidth : 320.0;
        return AnimatedBuilder(
          animation: Listenable.merge([_morph, _spin, _check, _shake]),
          builder: (context, _) {
            final t = _morph.value;
            final width = (full - (full - h) * t).clamp(h * 0.9, full);
            final shakeDx = math.sin(_shake.value * math.pi * 6) * 10 * (1 - _shake.value);
            return Center(
              child: Transform.translate(
                offset: Offset(shakeDx, 0),
                child: GestureDetector(
                  excludeFromSemantics: true,
                  onTap: _press,
                  child: Container(
                    width: width,
                    height: h,
                    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(h / 2)),
                    alignment: Alignment.center,
                    child: _content(t, h),
                  ),
                ),
              ),
            );
          },
        );
      }),
    );
  }

  Widget _content(double t, double h) {
    final ink = _state == MorphState.failure ? Colors.white : widget.labelColor;
    final style = TextStyle(color: ink, fontSize: 16, fontWeight: FontWeight.w700);
    switch (_state) {
      case MorphState.idle:
      case MorphState.failure:
        return Opacity(
          opacity: (1 - t * 2).clamp(0.0, 1.0),
          child: Text(
            _state == MorphState.failure ? widget.failureLabel : widget.label,
            style: style,
            maxLines: 1,
            overflow: TextOverflow.fade,
            softWrap: false,
          ),
        );
      case MorphState.loading:
        return Opacity(
          opacity: ((t - 0.5) * 2).clamp(0.0, 1.0),
          child: Transform.rotate(
            angle: _spin.value * math.pi * 2,
            child: CustomPaint(size: Size.square(h * 0.42), painter: _ArcPainter(ink)),
          ),
        );
      case MorphState.success:
        return CustomPaint(size: Size.square(h * 0.44), painter: _CheckPainter(_check.value, ink));
    }
  }
}

class _ArcPainter extends CustomPainter {
  _ArcPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(Offset.zero & size, 0, math.pi * 1.4, false, paint);
  }

  @override
  bool shouldRepaint(_ArcPainter old) => old.color != color;
}

class _CheckPainter extends CustomPainter {
  _CheckPainter(this.progress, this.color);
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width * 0.12, size.height * 0.54)
      ..lineTo(size.width * 0.4, size.height * 0.8)
      ..lineTo(size.width * 0.9, size.height * 0.22);
    final metric = path.computeMetrics().first;
    canvas.drawPath(
      metric.extractPath(0, metric.length * progress),
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(_CheckPainter old) => old.progress != progress;
}
