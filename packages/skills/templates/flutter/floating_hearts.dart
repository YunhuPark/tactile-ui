// Tactile · Floating Hearts (떠오르는 하트)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 응원 버튼을 누를 때마다 하트가 떠올라 좌우로 흔들리며 사라진다.
// 빨리 누를수록 하트가 겹쳐 오르고, 한 번에 최대 maxHearts 개까지만 그린다. 누를 때마다 lightImpact.
// 동작 줄이기면 하트가 떠오르지 않고 버튼만 살짝 커졌다 돌아온다.
//
// FloatingHearts(count: _cheers, semanticLabel: '응원하기', onTap: () => setState(() => _cheers++))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class FloatingHearts extends StatefulWidget {
  const FloatingHearts({
    super.key,
    required this.count,
    required this.onTap,
    required this.semanticLabel,
    this.color = const Color(0xFFF04452),
    this.height = 160,
    this.maxHearts = 14,
    this.rise = const Duration(milliseconds: 1400),
  });

  final int count;
  final VoidCallback onTap;
  final String semanticLabel;
  final Color color;

  /// 하트가 떠오르는 높이. 버튼 위로 이만큼 공간을 비워 둔다.
  final double height;
  final int maxHearts;
  final Duration rise;

  @override
  State<FloatingHearts> createState() => _FloatingHeartsState();
}

class _Heart {
  _Heart(this.id, this.controller);
  final int id;
  final AnimationController controller;
  double get r => (id * 0.618) % 1; // 황금비로 돌려 가며 고르게 퍼뜨린다
}

class _FloatingHeartsState extends State<FloatingHearts> with TickerProviderStateMixin {
  final _hearts = <_Heart>[];
  int _seq = 0;
  late final AnimationController _pop = AnimationController(vsync: this, duration: const Duration(milliseconds: 180));

  void _tap() {
    HapticFeedback.lightImpact();
    widget.onTap();
    if (MediaQuery.disableAnimationsOf(context)) {
      _pop.forward(from: 0).then((_) => _pop.reverse());
      return;
    }
    final c = AnimationController(vsync: this, duration: widget.rise);
    final h = _Heart(++_seq, c);
    setState(() {
      _hearts.add(h);
      while (_hearts.length > widget.maxHearts) {
        _hearts.removeAt(0).controller.dispose();
      }
    });
    c.forward().whenCompleteOrCancel(() {
      if (!mounted || !_hearts.contains(h)) return;
      setState(() => _hearts.remove(h));
      c.dispose();
    });
  }

  @override
  void dispose() {
    for (final h in _hearts) {
      h.controller.dispose();
    }
    _pop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const button = 56.0;
    return SizedBox(
      width: button + 80,
      height: widget.height + button,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.bottomCenter,
        children: [
          for (final h in _hearts)
            Positioned.fill(
              key: ValueKey(h.id),
              child: IgnorePointer(
                child: ExcludeSemantics(
                  child: AnimatedBuilder(
                    animation: h.controller,
                    builder: (context, _) {
                      final v = h.controller.value;
                      final t = Curves.easeOut.transform(v);
                      final sway = (h.r > 0.5 ? 14.0 : -14.0) * math.sin(v * math.pi * 2);
                      return Align(
                        alignment: Alignment.bottomCenter,
                        child: Transform.translate(
                          offset: Offset((h.r - 0.5) * 36 + sway, -(button / 2 + widget.height * t)),
                          child: Opacity(
                            // 마지막 40% 동안 사라진다.
                            opacity: (1 - (v - 0.6) / 0.4).clamp(0.0, 1.0),
                            child: Transform.scale(
                              scale: 0.4 + 0.6 * t,
                              child: Text('♥', style: TextStyle(color: widget.color, fontSize: 18 + h.r * 10)),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            ),
          Semantics(
            container: true,
            button: true,
            label: '${widget.semanticLabel}, ${widget.count}번',
            onTap: _tap,
            excludeSemantics: true,
            child: AnimatedBuilder(
              animation: _pop,
              builder: (context, child) => Transform.scale(scale: 1 + 0.12 * _pop.value, child: child),
              child: GestureDetector(
                onTap: _tap,
                child: Container(
                  width: button,
                  height: button,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: widget.color,
                    shape: BoxShape.circle,
                    boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.12), blurRadius: 16, offset: const Offset(0, 6))],
                  ),
                  child: const Text('♥', style: TextStyle(color: Colors.white, fontSize: 26)),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
