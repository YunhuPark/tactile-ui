// Tactile · Expandable Tile (펼치고 접기)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 누른 자리에서 스프링으로 펼쳐져 보던 위치를 잃지 않는다. 여닫을 때 selectionClick.
// 접힌 내용은 스크린리더가 읽지 않고, 펼침/접힘 상태를 알려 준다.
//
// ExpandableTile(title: Text('배송은 얼마나 걸리나요?'), child: Text('보통 이틀 안에 도착해요.'))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class ExpandableTile extends StatefulWidget {
  const ExpandableTile({
    super.key,
    required this.title,
    required this.child,
    this.initiallyExpanded = false,
    this.onChanged,
    this.color,
    this.borderRadius = 16,
    this.minHeight = 56,
    this.padding = const EdgeInsets.symmetric(horizontal: 16),
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final Widget title;

  /// 펼쳤을 때 보이는 내용.
  final Widget child;
  final bool initiallyExpanded;
  final ValueChanged<bool>? onChanged;
  final Color? color;
  final double borderRadius;

  /// 접혔을 때 높이. 누르기 쉽도록 48 이상을 권한다.
  final double minHeight;
  final EdgeInsets padding;
  final SpringDescription spring;

  @override
  State<ExpandableTile> createState() => ExpandableTileState();
}

class ExpandableTileState extends State<ExpandableTile> with SingleTickerProviderStateMixin {
  late bool _open = widget.initiallyExpanded;
  // 0 = 접힘, 1 = 펼침. 스프링이 1 을 살짝 넘을 수 있다.
  late final AnimationController _c = AnimationController.unbounded(vsync: this, value: _open ? 1 : 0);

  bool get isOpen => _open;

  void toggle() {
    HapticFeedback.selectionClick();
    setState(() => _open = !_open);
    final target = _open ? 1.0 : 0.0;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = target;
    } else {
      // 다 접히면 다시 그려 안쪽 내용을 트리에서 뺀다(스크린리더가 읽지 않게).
      _c.animateWith(SpringSimulation(widget.spring, _c.value, target, _c.velocity)).whenComplete(() {
        if (mounted && !_open) setState(() => _c.value = 0);
      });
    }
    widget.onChanged?.call(_open);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final closed = !_open && !_c.isAnimating;
    return Material(
      color: widget.color ?? scheme.surface,
      borderRadius: BorderRadius.circular(widget.borderRadius),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          MergeSemantics(
            child: Semantics(
              button: true,
              expanded: _open,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: toggle,
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: widget.minHeight),
                  child: Padding(
                    padding: widget.padding,
                    child: Row(
                      children: [
                        Expanded(child: widget.title),
                        const SizedBox(width: 12),
                        AnimatedBuilder(
                          animation: _c,
                          builder: (context, child) => Transform.rotate(angle: _c.value * math.pi, child: child),
                          child: Icon(Icons.expand_more_rounded, color: scheme.onSurface.withValues(alpha: 0.4)),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          if (!closed)
            AnimatedBuilder(
              animation: _c,
              builder: (context, child) => ClipRect(
                child: Align(
                  alignment: Alignment.topLeft,
                  heightFactor: math.max(0.0, _c.value),
                  child: Opacity(opacity: _c.value.clamp(0.0, 1.0), child: child),
                ),
              ),
              child: Padding(
                padding: EdgeInsets.fromLTRB(widget.padding.left, 0, widget.padding.right, 18),
                child: widget.child,
              ),
            ),
        ],
      ),
    );
  }
}
