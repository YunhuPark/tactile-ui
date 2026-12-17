// Tactile · Slide to Act (밀어서 송금/결제)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 3·4 — 임계점 mediumImpact, 완료 heavyImpact, 실패 시 스프링 복귀.
//
// SlideToAct(label: '밀어서 송금하기', onCompleted: () async => await api.send())
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class SlideToAct extends StatefulWidget {
  const SlideToAct({
    super.key,
    required this.label,
    required this.onCompleted,
    this.completedLabel = '완료',
    this.color,
    this.height = 64,
    this.threshold = 0.9,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final String label;
  final String completedLabel;

  /// 예외를 던지면 손잡이가 처음 자리로 돌아간다.
  final FutureOr<void> Function() onCompleted;
  final Color? color;
  final double height;

  /// 0–1. 이 지점을 넘긴 채로 손을 떼면 완료.
  final double threshold;
  final SpringDescription spring;

  @override
  State<SlideToAct> createState() => SlideToActState();
}

class SlideToActState extends State<SlideToAct> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this);
  bool _armed = false;
  bool _done = false;
  double _maxDx = 1;

  /// 완료 상태를 풀고 썸을 처음 위치로 되돌린다.
  void reset() {
    setState(() {
      _done = false;
      _armed = false;
    });
    _c.animateWith(SpringSimulation(widget.spring, _c.value, 0, 0));
  }

  Future<void> _complete() async {
    if (_done) return;
    setState(() => _done = true);
    await _c.animateTo(1, duration: const Duration(milliseconds: 160), curve: Curves.easeOutCubic);
    HapticFeedback.heavyImpact();
    try {
      await widget.onCompleted();
    } catch (_) {
      if (mounted) reset(); // 실패하면 손잡이가 처음 자리로 돌아간다
    }
  }

  void _onUpdate(DragUpdateDetails d) {
    if (_done) return;
    _c.value = (_c.value + d.primaryDelta! / _maxDx).clamp(0.0, 1.0);
    final over = _c.value >= widget.threshold;
    if (over && !_armed) {
      _armed = true;
      HapticFeedback.mediumImpact();
    } else if (!over && _armed) {
      _armed = false;
    }
  }

  void _onEnd(DragEndDetails d) {
    if (_done) return;
    if (_c.value >= widget.threshold) {
      _complete();
    } else {
      final v = (d.primaryVelocity ?? 0) / _maxDx;
      _c.animateWith(SpringSimulation(widget.spring, _c.value, 0, v));
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final h = widget.height;
    const pad = 4.0;
    final thumb = h - pad * 2;
    final radius = BorderRadius.circular(h / 2);

    return LayoutBuilder(builder: (context, constraints) {
      _maxDx = (constraints.maxWidth - thumb - pad * 2).clamp(1.0, double.infinity);
      return Semantics(
        button: true,
        label: widget.label,
        onTap: _done ? null : _complete,
        // 안쪽 라벨 Text 가 합쳐져 "밀어서 결제, 밀어서 결제" 로 두 번 읽히지 않게 한다.
        excludeSemantics: true,
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) {
            final p = _c.value;
            final dx = p * _maxDx;
            return Container(
              height: h,
              decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: radius),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Positioned(
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: dx + thumb + pad * 2,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.25 + 0.75 * p),
                        borderRadius: radius,
                      ),
                    ),
                  ),
                  Center(
                    child: Opacity(
                      opacity: (1 - p * 1.6).clamp(0.0, 1.0),
                      child: Text(
                        widget.label,
                        style: TextStyle(color: color, fontSize: 16, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                  if (_done)
                    Center(
                      child: Opacity(
                        opacity: ((p - 0.85) / 0.15).clamp(0.0, 1.0),
                        child: Text(
                          widget.completedLabel,
                          style: const TextStyle(
                              color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  Positioned(
                    left: pad + dx,
                    top: pad,
                    width: thumb,
                    height: thumb,
                    child: GestureDetector(
                      onHorizontalDragUpdate: _onUpdate,
                      onHorizontalDragEnd: _onEnd,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.14),
                              blurRadius: 10,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Icon(
                          _done ? Icons.check_rounded : Icons.arrow_forward_rounded,
                          color: color,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        ),
      );
    });
  }
}
