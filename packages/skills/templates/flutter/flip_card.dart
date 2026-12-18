// Tactile · 3D Flip Card (눌러서 뒤집는 카드)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 카드를 누르면 원근을 준 채 세로축으로 스프링 회전해 뒷면이 나온다.
// 뒷면은 미리 반 바퀴 돌려 두어 거울상으로 보이지 않는다. 뒤집을 때 lightImpact.
// 동작 줄이기면 회전 없이 면만 바뀐다.
//
// FlipCard(semanticLabel: '오늘의 카드', front: CardBack(), back: Result())
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class FlipCard extends StatefulWidget {
  const FlipCard({
    super.key,
    required this.front,
    required this.back,
    required this.semanticLabel,
    this.flipped,
    this.onFlip,
    this.height = 180,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final Widget front;
  final Widget back;
  final String semanticLabel;

  /// 주면 바깥에서 앞뒤를 정한다. null 이면 스스로 기억한다.
  final bool? flipped;
  final ValueChanged<bool>? onFlip;
  final double height;
  final SpringDescription spring;

  @override
  State<FlipCard> createState() => _FlipCardState();
}

class _FlipCardState extends State<FlipCard> with SingleTickerProviderStateMixin {
  late bool _own = widget.flipped ?? false;
  bool get _flipped => widget.flipped ?? _own;

  // 0 = 앞면, 1 = 뒷면
  late final AnimationController _c = AnimationController.unbounded(vsync: this, value: _flipped ? 1 : 0);

  @override
  void didUpdateWidget(FlipCard old) {
    super.didUpdateWidget(old);
    if (widget.flipped != null && old.flipped != widget.flipped) _springTo(widget.flipped! ? 1 : 0);
  }

  void _springTo(double target) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = target;
      return;
    }
    _c.animateWith(SpringSimulation(widget.spring, _c.value, target, _c.velocity));
  }

  void _flip() {
    HapticFeedback.lightImpact();
    final next = !_flipped;
    if (widget.flipped == null) {
      setState(() => _own = next);
      _springTo(next ? 1 : 0);
    }
    widget.onFlip?.call(next);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      button: true,
      toggled: _flipped,
      label: '${widget.semanticLabel}, ${_flipped ? '뒷면' : '앞면'}. 눌러서 뒤집기',
      onTap: _flip,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: _flip,
        child: SizedBox(
          height: widget.height,
          child: AnimatedBuilder(
            animation: _c,
            builder: (context, _) {
              final angle = _c.value * math.pi;
              // 반 바퀴를 넘으면 뒷면을 보여 준다. 뒷면은 미리 반 바퀴 돌려 거울상을 피한다.
              final showBack = _c.value > 0.5;
              return Transform(
                alignment: Alignment.center,
                transform: Matrix4.identity()
                  ..setEntry(3, 2, 0.0011) // 원근
                  ..rotateY(angle),
                child: ExcludeSemantics(
                  child: showBack
                      ? Transform(
                          alignment: Alignment.center,
                          transform: Matrix4.rotationY(math.pi),
                          child: KeyedSubtree(key: const ValueKey('back'), child: widget.back),
                        )
                      : KeyedSubtree(key: const ValueKey('front'), child: widget.front),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
