// Tactile · Confetti & Particle Burst (중력 파티클 축하)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 송금 완료·목표 달성 순간 heavyImpact 와 함께 종이 조각이 중력·공기저항을 받아 흩어진다.
// 터치를 막지 않고(IgnorePointer), 애니메이션 줄이기 설정이면 터뜨리지 않고 햅틱만.
//
// final confetti = GlobalKey<ConfettiBurstState>();
// ConfettiBurst(key: confetti, child: page)   →   confetti.currentState!.burst();   // 화면 위쪽 가운데에서
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

class ConfettiBurst extends StatefulWidget {
  const ConfettiBurst({
    super.key,
    required this.child,
    this.count = 90,
    this.colors = const [Color(0xFF3182F6), Color(0xFFFF6F0F), Color(0xFF7C5CFF), Color(0xFF16C784), Color(0xFFFFC53D)],
    this.gravity = 1400,
    this.duration = const Duration(milliseconds: 2400),
  });

  final Widget child;
  final int count;
  final List<Color> colors;

  /// px/s². 클수록 빨리 떨어진다.
  final double gravity;
  final Duration duration;

  @override
  State<ConfettiBurst> createState() => ConfettiBurstState();
}

class _Particle {
  _Particle(this.pos, this.vel, this.color, this.size, this.spin, this.round);
  Offset pos;
  Offset vel;
  final Color color;
  final Size size;
  final double spin;
  final bool round;
  double angle = 0;
}

class ConfettiBurstState extends State<ConfettiBurst> with SingleTickerProviderStateMixin {
  final _particles = <_Particle>[];
  final _rand = math.Random();
  late final Ticker _ticker = createTicker(_tick);
  Duration _last = Duration.zero;

  /// 지금 날고 있는 조각 수 (테스트·디버그용).
  int get activeParticles => _particles.length;

  /// [origin] 은 이 위젯 기준 좌표. 생략하면 위쪽 1/3 가운데.
  void burst({Offset? origin}) {
    HapticFeedback.heavyImpact();
    if (MediaQuery.disableAnimationsOf(context)) return;
    final box = context.size ?? const Size(375, 812);
    final o = origin ?? Offset(box.width / 2, box.height / 3);
    for (var i = 0; i < widget.count; i++) {
      // 위쪽 부채꼴(-160°~-20°)로 튀어 오른다.
      final a = -math.pi / 2 + (_rand.nextDouble() - 0.5) * math.pi * 0.8;
      final speed = 500 + _rand.nextDouble() * 700;
      _particles.add(_Particle(
        o,
        Offset(math.cos(a) * speed, math.sin(a) * speed),
        widget.colors[_rand.nextInt(widget.colors.length)],
        Size(6 + _rand.nextDouble() * 6, 8 + _rand.nextDouble() * 8),
        (_rand.nextDouble() - 0.5) * 16,
        _rand.nextDouble() < 0.25,
      ));
    }
    // 연속으로 터뜨려도 수명 계산이 새로 시작되도록 티커를 다시 켠다.
    if (_ticker.isActive) _ticker.stop();
    _last = Duration.zero;
    _ticker.start();
  }

  void _tick(Duration elapsed) {
    final dt = (elapsed - _last).inMicroseconds / 1e6;
    _last = elapsed;
    final h = context.size?.height ?? 812;
    for (final p in _particles) {
      // 공기저항: 속도에 비례해 줄고, 가벼운 종이라 종단속도가 낮다.
      p.vel = Offset(p.vel.dx * math.pow(0.35, dt), p.vel.dy * math.pow(0.55, dt) + widget.gravity * dt);
      p.pos += p.vel * dt;
      p.angle += p.spin * dt;
    }
    _particles.removeWhere((p) => p.pos.dy > h + 40);
    if (_particles.isEmpty || elapsed > widget.duration * 2) {
      _particles.clear();
      _ticker.stop();
    }
    setState(() {});
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.passthrough,
      children: [
        widget.child,
        if (_particles.isNotEmpty)
          Positioned.fill(
            child: IgnorePointer(
              child: ExcludeSemantics(
                child: CustomPaint(painter: _ConfettiPainter(_particles)),
              ),
            ),
          ),
      ],
    );
  }
}

class _ConfettiPainter extends CustomPainter {
  _ConfettiPainter(this.particles);
  final List<_Particle> particles;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    for (final p in particles) {
      paint.color = p.color;
      canvas.save();
      canvas.translate(p.pos.dx, p.pos.dy);
      canvas.rotate(p.angle);
      if (p.round) {
        canvas.drawCircle(Offset.zero, p.size.width / 2, paint);
      } else {
        // 종이가 뒤집히는 느낌: 세로 길이가 회전에 따라 줄었다 늘었다.
        final flip = math.cos(p.angle * 1.7).abs() * 0.8 + 0.2;
        canvas.drawRect(Rect.fromCenter(center: Offset.zero, width: p.size.width, height: p.size.height * flip), paint);
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(_ConfettiPainter old) => true;
}
