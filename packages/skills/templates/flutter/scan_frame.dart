// Tactile · Scan Frame (카메라 찾기 틀)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 카메라 위에 얹는 찾기 틀. 찾는 동안 네 모서리가 숨 쉬듯 오므렸다 펴지고 빛줄이 오르내린다.
// 찾으면 모서리가 스프링으로 조여지며 색이 바뀌고 mediumImpact. 스크린리더에는 상태 문장을 읽어 준다.
// 동작 줄이기면 빛줄·숨쉬기 없이 모서리만 바뀐다. 카메라 화면은 child 로 넘긴다.
//
// ScanFrame(found: _found, hint: '잎을 틀 안에 맞춰 주세요', foundLabel: '몬스테라 같아요', child: CameraPreview(...))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class ScanFrame extends StatefulWidget {
  const ScanFrame({
    super.key,
    required this.found,
    this.hint = '틀 안에 맞춰 주세요',
    this.foundLabel = '찾았어요',
    this.height = 260,
    this.color,
    this.child,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final bool found;
  final String hint;
  final String foundLabel;
  final double height;
  final Color? color;
  final Widget? child;
  final SpringDescription spring;

  @override
  State<ScanFrame> createState() => _ScanFrameState();
}

class _ScanFrameState extends State<ScanFrame> with TickerProviderStateMixin {
  static const _loose = 34.0;
  static const _tight = 22.0;
  late final AnimationController _sweep = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400));
  late final AnimationController _inset = AnimationController.unbounded(vsync: this, value: widget.found ? _tight : _loose);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncSweep();
  }

  @override
  void didUpdateWidget(ScanFrame old) {
    super.didUpdateWidget(old);
    if (widget.found != old.found) {
      if (widget.found) HapticFeedback.mediumImpact();
      final target = widget.found ? _tight : _loose;
      if (MediaQuery.disableAnimationsOf(context)) {
        _inset.value = target;
      } else {
        _inset.animateWith(SpringSimulation(widget.spring, _inset.value, target, _inset.velocity));
      }
    }
    _syncSweep();
  }

  void _syncSweep() {
    final run = !widget.found && !MediaQuery.disableAnimationsOf(context);
    if (run && !_sweep.isAnimating) {
      _sweep.repeat();
    } else if (!run && _sweep.isAnimating) {
      _sweep.stop();
    }
  }

  @override
  void dispose() {
    _sweep.dispose();
    _inset.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final searching = !widget.found && !MediaQuery.disableAnimationsOf(context);
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: widget.height,
        child: ColoredBox(
          color: const Color(0xFF0F1620),
          child: Stack(
            children: [
              if (widget.child != null) Positioned.fill(child: widget.child!),
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: Listenable.merge([_sweep, _inset]),
                  builder: (context, _) {
                    // 한 바퀴에 빛줄은 위→아래→위, 모서리는 두 번 숨 쉰다
                    final v = _sweep.value;
                    final breathe = searching ? 4 * math.sin(v * math.pi * 4).abs() : 0.0;
                    return CustomPaint(
                      painter: _FramePainter(
                        inset: _inset.value + breathe,
                        color: widget.found ? color : Colors.white.withValues(alpha: 0.9),
                        line: searching ? 0.18 + 0.64 * (1 - (2 * v - 1).abs()) : null,
                        lineColor: color,
                      ),
                    );
                  },
                ),
              ),
              Positioned(
                left: 0,
                right: 0,
                bottom: 12,
                child: Center(
                  child: Semantics(
                    container: true,
                    liveRegion: true,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: widget.found ? color : Colors.black.withValues(alpha: 0.45),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        widget.found ? widget.foundLabel : widget.hint,
                        style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600),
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

class _FramePainter extends CustomPainter {
  _FramePainter({required this.inset, required this.color, required this.line, required this.lineColor});

  final double inset;
  final Color color;

  /// 빛줄 높이(0~1). null 이면 그리지 않는다
  final double? line;
  final Color lineColor;

  @override
  void paint(Canvas canvas, Size size) {
    const arm = 36.0;
    const r = 14.0;
    final p = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round;
    final l = inset, t = inset, rgt = size.width - inset, b = size.height - inset;
    // 네 모서리를 ㄱ 자로 그린다
    for (final c in [
      [Offset(l, t + arm), Offset(l, t + r), Offset(l + r, t), Offset(l + arm, t), Offset(l, t)],
      [Offset(rgt - arm, t), Offset(rgt - r, t), Offset(rgt, t + r), Offset(rgt, t + arm), Offset(rgt, t)],
      [Offset(l, b - arm), Offset(l, b - r), Offset(l + r, b), Offset(l + arm, b), Offset(l, b)],
      [Offset(rgt - arm, b), Offset(rgt - r, b), Offset(rgt, b - r), Offset(rgt, b - arm), Offset(rgt, b)],
    ]) {
      final path = Path()
        ..moveTo(c[0].dx, c[0].dy)
        ..lineTo(c[1].dx, c[1].dy)
        ..quadraticBezierTo(c[4].dx, c[4].dy, c[2].dx, c[2].dy)
        ..lineTo(c[3].dx, c[3].dy);
      canvas.drawPath(path, p);
    }
    if (line != null) {
      final y = size.height * line!;
      final glow = Paint()
        ..color = lineColor.withValues(alpha: 0.6)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);
      final rect = Rect.fromLTWH(40, y - 1, size.width - 80, 2);
      canvas.drawRect(rect.inflate(2), glow);
      canvas.drawRRect(RRect.fromRectAndRadius(rect, const Radius.circular(1)), Paint()..color = lineColor);
    }
  }

  @override
  bool shouldRepaint(_FramePainter old) => old.inset != inset || old.color != color || old.line != line || old.lineColor != lineColor;
}
