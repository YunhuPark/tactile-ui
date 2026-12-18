// Tactile · Progress Ring (목표까지 차오르는 링)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 목표까지 온 만큼 링이 스프링으로 차오르고, 값이 바뀌면 이어서 차오른다.
// 목표(100%)를 처음 넘는 순간에만 heavyImpact 로 달성을 알린다(다시 내려갔다 넘으면 또 한 번).
//
// ProgressRing(progress: steps / goal, semanticLabel: '걸음 목표', size: 120,
//   child: Text('$steps'))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class ProgressRing extends StatefulWidget {
  const ProgressRing({
    super.key,
    required this.progress,
    required this.semanticLabel,
    this.size = 96,
    this.strokeWidth,
    this.color,
    this.trackColor,
    this.child,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  /// 0~1. 1을 넘으면 꽉 찬 링으로 보인다.
  final double progress;

  /// 스크린리더가 읽을 이름. 값은 '72%'처럼 함께 읽힌다.
  final String semanticLabel;
  final double size;

  /// null 이면 size 의 1/10.
  final double? strokeWidth;

  /// null 이면 테마의 primary.
  final Color? color;
  final Color? trackColor;

  /// 링 가운데. null 이면 퍼센트를 보여 준다.
  final Widget? child;
  final SpringDescription spring;

  @override
  State<ProgressRing> createState() => _ProgressRingState();
}

class _ProgressRingState extends State<ProgressRing> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController.unbounded(vsync: this);
  late bool _reached = widget.progress >= 1;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 처음 그려질 때 0에서 차오른다. (MediaQuery 를 읽어야 해서 initState 가 아니라 여기서)
    if (!_started) {
      _started = true;
      _springTo(widget.progress);
    }
  }

  @override
  void didUpdateWidget(ProgressRing old) {
    super.didUpdateWidget(old);
    if (old.progress == widget.progress) return;
    final reached = widget.progress >= 1;
    if (reached && !_reached) HapticFeedback.heavyImpact();
    _reached = reached;
    _springTo(widget.progress);
  }

  void _springTo(double target) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = target;
      return;
    }
    _c.animateWith(SpringSimulation(widget.spring, _c.value, target, _c.velocity));
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final stroke = widget.strokeWidth ?? math.max(4.0, (widget.size / 10).roundToDouble());
    final pct = (widget.progress.clamp(0.0, 1.0) * 100).round();
    return Semantics(
      container: true,
      label: widget.semanticLabel,
      value: '$pct%',
      child: ExcludeSemantics(
        child: SizedBox(
          width: widget.size,
          height: widget.size,
          child: AnimatedBuilder(
            animation: _c,
            builder: (context, child) => CustomPaint(
              painter: ProgressRingPainter(
                value: _c.value.clamp(0.0, 1.0),
                color: color,
                trackColor: widget.trackColor ?? Colors.black.withValues(alpha: 0.08),
                strokeWidth: stroke,
              ),
              child: child,
            ),
            child: Center(
              child: widget.child ?? Text('$pct%', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            ),
          ),
        ),
      ),
    );
  }
}

/// 링 그리기. value 는 0~1.
class ProgressRingPainter extends CustomPainter {
  const ProgressRingPainter({
    required this.value,
    required this.color,
    required this.trackColor,
    required this.strokeWidth,
  });

  final double value;
  final Color color;
  final Color trackColor;
  final double strokeWidth;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final r = (math.min(size.width, size.height) - strokeWidth) / 2;
    final c = rect.center;
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..strokeCap = StrokeCap.round;
    canvas.drawCircle(c, r, paint..color = trackColor);
    if (value <= 0) return;
    canvas.drawArc(
      Rect.fromCircle(center: c, radius: r),
      -math.pi / 2,
      2 * math.pi * value,
      false,
      paint..color = color,
    );
  }

  @override
  bool shouldRepaint(ProgressRingPainter old) =>
      old.value != value || old.color != color || old.trackColor != trackColor || old.strokeWidth != strokeWidth;
}
