// Tactile · Double Tap Like (두 번 눌러 좋아요)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 두 번 누른 바로 그 자리에서 하트가 스프링으로 튀어 오른 뒤 떠오르며 사라진다(mediumImpact).
// 두 번 누르기는 켜기만 한다(실수로 꺼지지 않게). 끄기와 스크린리더는 오른쪽 아래 하트 버튼이 맡는다.
//
// DoubleTapLike(liked: liked, onChanged: (v) => setState(() => liked = v), child: Image.network(url, fit: BoxFit.cover))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class DoubleTapLike extends StatefulWidget {
  const DoubleTapLike({
    super.key,
    required this.liked,
    required this.onChanged,
    required this.child,
    this.color = const Color(0xFFFF4D5E),
    this.heartSize = 104,
    this.semanticLabel = '좋아요',
    this.spring = const SpringDescription(mass: 1, stiffness: 420, damping: 16),
  });

  final bool liked;
  final ValueChanged<bool> onChanged;
  final Widget child;

  /// 켜진 하트 버튼의 색.
  final Color color;

  /// 튀어 오르는 하트의 크기.
  final double heartSize;
  final String semanticLabel;

  /// 하트가 튀는 스프링. 감쇠가 작아 한 번 출렁인다.
  final SpringDescription spring;

  @override
  State<DoubleTapLike> createState() => _DoubleTapLikeState();
}

class _DoubleTapLikeState extends State<DoubleTapLike> with SingleTickerProviderStateMixin {
  late final AnimationController _button = AnimationController.unbounded(vsync: this, value: 1);
  final List<(int, Offset)> _hearts = [];
  Offset _at = Offset.zero;
  int _next = 0;

  void _like() {
    HapticFeedback.mediumImpact();
    setState(() => _hearts.add((_next++, _at)));
    if (!widget.liked) widget.onChanged(true);
  }

  void _toggle() {
    if (widget.liked) {
      HapticFeedback.selectionClick();
    } else {
      HapticFeedback.mediumImpact();
    }
    widget.onChanged(!widget.liked);
  }

  @override
  void didUpdateWidget(DoubleTapLike oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.liked == widget.liked || MediaQuery.disableAnimationsOf(context)) return;
    _button.animateWith(SpringSimulation(widget.spring, widget.liked ? 0.4 : 0.8, 1, 0));
  }

  @override
  void dispose() {
    _button.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final half = widget.heartSize / 2;
    return ClipRect(
      child: Stack(
        fit: StackFit.passthrough,
        children: [
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onDoubleTapDown: (d) => _at = d.localPosition,
            onDoubleTap: _like,
            child: widget.child,
          ),
          for (final (id, at) in _hearts)
            Positioned(
              key: ValueKey(id),
              left: at.dx - half,
              top: at.dy - half,
              child: IgnorePointer(
                child: ExcludeSemantics(
                  child: _Heart(
                    size: widget.heartSize,
                    tilt: (id % 3 - 1) * 0.2,
                    spring: widget.spring,
                    onGone: () {
                      if (mounted) setState(() => _hearts.removeWhere((h) => h.$1 == id));
                    },
                  ),
                ),
              ),
            ),
          Positioned(
            right: 12,
            bottom: 12,
            child: Semantics(
              container: true,
              button: true,
              toggled: widget.liked,
              label: widget.semanticLabel,
              onTap: _toggle,
              child: ExcludeSemantics(
                child: GestureDetector(
                  onTap: _toggle,
                  child: Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.3), shape: BoxShape.circle),
                    child: ScaleTransition(
                      scale: _button,
                      child: Icon(
                        widget.liked ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                        size: 26,
                        color: widget.liked ? widget.color : Colors.white,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// 1초를 산다: 튀어 올라 잠깐 머문 뒤, 떠오르며 흐려진다.
class _Heart extends StatefulWidget {
  const _Heart({required this.size, required this.tilt, required this.spring, required this.onGone});

  final double size;
  final double tilt;
  final SpringDescription spring;
  final VoidCallback onGone;

  @override
  State<_Heart> createState() => _HeartState();
}

class _HeartState extends State<_Heart> with SingleTickerProviderStateMixin {
  late final AnimationController _life = AnimationController(vsync: this, duration: const Duration(seconds: 1));
  late final SpringSimulation _grow = SpringSimulation(widget.spring, 0, 1, 0);

  @override
  void initState() {
    super.initState();
    _life.forward().whenComplete(widget.onGone);
  }

  @override
  void dispose() {
    _life.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return AnimatedBuilder(
      animation: _life,
      builder: (context, child) {
        final t = _life.value;
        final leave = Curves.easeIn.transform(((t - 0.65) / 0.35).clamp(0.0, 1.0));
        return Opacity(
          opacity: 1 - leave,
          child: reduce
              ? child
              : Transform.translate(
                  offset: Offset(0, -70 * leave),
                  child: Transform.rotate(
                    angle: widget.tilt,
                    child: Transform.scale(scale: _grow.x(t) + 0.15 * leave, child: child),
                  ),
                ),
        );
      },
      child: Icon(
        Icons.favorite_rounded,
        size: widget.size,
        color: Colors.white,
        shadows: const [Shadow(color: Color(0x59000000), blurRadius: 18, offset: Offset(0, 6))],
      ),
    );
  }
}
