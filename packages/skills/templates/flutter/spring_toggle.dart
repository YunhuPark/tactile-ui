// Tactile · Spring Toggle (탄성 토글 스위치)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 상태 전환은 살짝 튕기는(overshoot) 스프링, 전환마다 selectionClick.
//
// SpringToggle(value: on, onChanged: (v) => setState(() => on = v))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class SpringToggle extends StatefulWidget {
  const SpringToggle({
    super.key,
    required this.value,
    required this.onChanged,
    this.activeColor,
    this.width = 52,
    this.height = 32,
    this.semanticLabel,
    this.spring = const SpringDescription(mass: 1, stiffness: 400, damping: 18),
  });

  final bool value;

  /// null 이면 비활성(회색, 입력 무시).
  final ValueChanged<bool>? onChanged;
  final Color? activeColor;
  final double width;
  final double height;
  final String? semanticLabel;

  /// 기본값은 Bouncy(400/18) — 토글은 살짝 튕겨야 "눌렸다"는 느낌이 산다.
  final SpringDescription spring;

  @override
  State<SpringToggle> createState() => _SpringToggleState();
}

class _SpringToggleState extends State<SpringToggle> with SingleTickerProviderStateMixin {
  // 0 = off, 1 = on. 스프링이 1 을 살짝 넘었다가 돌아오도록 unbounded.
  late final AnimationController _c =
      AnimationController.unbounded(vsync: this, value: widget.value ? 1 : 0);
  bool _pressed = false;
  double _travel = 1;

  bool get _enabled => widget.onChanged != null;

  @override
  void didUpdateWidget(SpringToggle old) {
    super.didUpdateWidget(old);
    if (old.value != widget.value) _springTo(widget.value ? 1 : 0);
  }

  void _springTo(double target, [double velocity = 0]) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = target;
      return;
    }
    _c.animateWith(SpringSimulation(widget.spring, _c.value, target, velocity));
  }

  void _set(bool next) {
    if (!_enabled) return;
    if (next == widget.value) {
      _springTo(next ? 1 : 0);
      return;
    }
    HapticFeedback.selectionClick();
    widget.onChanged!(next);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final active = widget.activeColor ?? scheme.primary;
    final off = scheme.onSurface.withValues(alpha: 0.16);
    const pad = 3.0;
    final knob = widget.height - pad * 2;
    _travel = widget.width - knob - pad * 2;

    return Semantics(
      toggled: widget.value,
      enabled: _enabled,
      label: widget.semanticLabel,
      onTap: _enabled ? () => _set(!widget.value) : null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true, // 위 Semantics 가 토글 역할을 맡는다
        onTapDown: _enabled ? (_) => setState(() => _pressed = true) : null,
        onTapCancel: () => setState(() => _pressed = false),
        onTapUp: _enabled
            ? (_) {
                setState(() => _pressed = false);
                _set(!widget.value);
              }
            : null,
        onHorizontalDragStart: _enabled ? (_) => setState(() => _pressed = true) : null,
        onHorizontalDragUpdate: _enabled
            ? (d) => _c.value = (_c.value + d.primaryDelta! / _travel).clamp(0.0, 1.0)
            : null,
        onHorizontalDragEnd: _enabled
            ? (d) {
                setState(() => _pressed = false);
                final v = (d.primaryVelocity ?? 0) / _travel;
                final next = v.abs() > 2 ? v > 0 : _c.value >= 0.5;
                if (next == widget.value) {
                  _springTo(next ? 1 : 0, v);
                } else {
                  _set(next);
                }
              }
            : null,
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) {
            final t = _c.value;
            final fill = Color.lerp(off, active, t.clamp(0.0, 1.0))!;
            // 누르는 동안 손잡이가 옆으로 살짝 늘어난다(스쿼시).
            final stretch = _pressed ? knob * 0.22 : 0.0;
            final left = pad + (t * _travel).clamp(-pad, _travel + pad) - (t > 0.5 ? stretch : 0);
            return Opacity(
              opacity: _enabled ? 1 : 0.45,
              child: Container(
                width: widget.width,
                height: widget.height,
                decoration: BoxDecoration(color: fill, borderRadius: BorderRadius.circular(widget.height / 2)),
                child: Stack(
                  children: [
                    Positioned(
                      left: left,
                      top: pad,
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 120),
                        curve: Curves.easeOut,
                        width: knob + stretch,
                        height: knob,
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(knob / 2),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withValues(alpha: 0.18), blurRadius: 6, offset: const Offset(0, 2)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
