// Tactile · Haptic Slider & Stepper (눈금마다 걸리는 슬라이더 · 스테퍼)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 눈금을 지날 때마다 selectionClick, 끝에 닿으면 mediumImpact.
// 끄는 동안 가까운 눈금이 커지고 값 말풍선이 뜬다. 스크린리더는 증가·감소 동작으로 한 눈금씩.
//
// HapticSlider(value: amount, min: 0, max: 100000, step: 5000, onChanged: (v) => setState(() => amount = v),
//              format: (v) => '${v.round()}원')
// HapticStepper(value: count, min: 1, max: 10, onChanged: (v) => setState(() => count = v))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

String _plain(double v) => v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);

class HapticSlider extends StatefulWidget {
  const HapticSlider({
    super.key,
    required this.value,
    required this.onChanged,
    this.min = 0,
    this.max = 100,
    this.step = 10,
    this.format = _plain,
    this.color,
    this.semanticLabel,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(max > min && step > 0);

  final double value;
  final ValueChanged<double>? onChanged;
  final double min;
  final double max;

  /// 눈금 간격. 값은 항상 이 단위로 맞춰진다.
  final double step;
  final String Function(double) format;
  final Color? color;
  final String? semanticLabel;
  final SpringDescription spring;

  @override
  State<HapticSlider> createState() => _HapticSliderState();
}

class _HapticSliderState extends State<HapticSlider> with SingleTickerProviderStateMixin {
  // 손잡이 위치(0..1). 드래그 중엔 손가락을 그대로, 놓으면 눈금으로 스프링.
  late final AnimationController _t = AnimationController.unbounded(vsync: this, value: _frac(widget.value));
  bool _dragging = false;
  double _width = 1;

  int get _ticks => ((widget.max - widget.min) / widget.step).round();
  double _frac(double v) => ((v - widget.min) / (widget.max - widget.min)).clamp(0.0, 1.0);
  double _snap(double frac) => widget.min + (frac * _ticks).round() * widget.step;

  @override
  void didUpdateWidget(HapticSlider old) {
    super.didUpdateWidget(old);
    if (!_dragging && old.value != widget.value) _springTo(_frac(widget.value));
  }

  void _springTo(double target) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _t.value = target;
      return;
    }
    _t.animateWith(SpringSimulation(widget.spring, _t.value, target, 0));
  }

  void _emit(double v) {
    v = v.clamp(widget.min, widget.max);
    if (v == widget.value) return;
    HapticFeedback.selectionClick();
    if (v == widget.min || v == widget.max) HapticFeedback.mediumImpact();
    widget.onChanged?.call(v);
  }

  void _drag(double dx) {
    final f = (dx / _width).clamp(0.0, 1.0);
    _t.value = f;
    _emit(_snap(f));
  }

  @override
  void dispose() {
    _t.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final enabled = widget.onChanged != null;
    final next = (widget.value + widget.step).clamp(widget.min, widget.max);
    final prev = (widget.value - widget.step).clamp(widget.min, widget.max);
    return Semantics(
      slider: true,
      label: widget.semanticLabel,
      value: widget.format(widget.value),
      increasedValue: widget.format(next),
      decreasedValue: widget.format(prev),
      onIncrease: enabled ? () => _emit(next) : null,
      onDecrease: enabled ? () => _emit(prev) : null,
      excludeSemantics: true,
      child: LayoutBuilder(builder: (context, c) {
        const knob = 28.0;
        _width = c.maxWidth - knob;
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onHorizontalDragStart: enabled
              ? (d) {
                  setState(() => _dragging = true);
                  _t.stop();
                  _drag(d.localPosition.dx - knob / 2);
                }
              : null,
          onHorizontalDragUpdate: enabled ? (d) => _drag(d.localPosition.dx - knob / 2) : null,
          onHorizontalDragEnd: enabled
              ? (_) {
                  setState(() => _dragging = false);
                  _springTo(_frac(widget.value));
                }
              : null,
          onTapUp: enabled
              ? (d) {
                  final f = ((d.localPosition.dx - knob / 2) / _width).clamp(0.0, 1.0);
                  _emit(_snap(f));
                }
              : null,
          child: SizedBox(
            height: 76,
            child: AnimatedBuilder(
              animation: _t,
              builder: (context, _) {
                final x = _t.value * _width;
                return Stack(
                  clipBehavior: Clip.none,
                  children: [
                    // 눈금: 손잡이 근처일수록 커진다.
                    Positioned(
                      left: knob / 2,
                      right: knob / 2,
                      top: 50,
                      height: 14,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          for (var i = 0; i <= _ticks; i++)
                            _Tick(near: _dragging ? (1 - ((i / _ticks) - _t.value).abs() * _ticks / 2).clamp(0.0, 1.0) : 0),
                        ],
                      ),
                    ),
                    Positioned(
                      left: knob / 2,
                      right: knob / 2,
                      top: 34,
                      height: 6,
                      child: DecoratedBox(
                        decoration: BoxDecoration(color: const Color(0x33787880), borderRadius: BorderRadius.circular(3)),
                      ),
                    ),
                    Positioned(
                      left: knob / 2,
                      width: x,
                      top: 34,
                      height: 6,
                      child: DecoratedBox(
                        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
                      ),
                    ),
                    Positioned(
                      left: x,
                      top: 23,
                      child: AnimatedScale(
                        scale: _dragging ? 1.15 : 1,
                        duration: const Duration(milliseconds: 120),
                        child: Container(
                          width: knob,
                          height: knob,
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                            color: Colors.white,
                            boxShadow: [BoxShadow(color: Color(0x33000000), blurRadius: 6, offset: Offset(0, 2))],
                          ),
                        ),
                      ),
                    ),
                    // 값 말풍선
                    Positioned(
                      left: x + knob / 2 - 40,
                      width: 80,
                      top: 0,
                      child: AnimatedOpacity(
                        opacity: _dragging ? 1 : 0,
                        duration: const Duration(milliseconds: 120),
                        child: Center(
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(8)),
                            child: Text(
                              widget.format(widget.value),
                              maxLines: 1,
                              style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        );
      }),
    );
  }
}

class _Tick extends StatelessWidget {
  const _Tick({required this.near});
  final double near;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 2,
      height: 6 + 8 * near,
      decoration: BoxDecoration(
        color: Color.lerp(const Color(0x4D787880), const Color(0xCC787880), near),
        borderRadius: BorderRadius.circular(1),
      ),
    );
  }
}

/// − 값 + 스테퍼. 숫자가 위아래로 굴러 바뀌고, 끝에 닿으면 버튼이 흐려지며 mediumImpact.
class HapticStepper extends StatelessWidget {
  const HapticStepper({
    super.key,
    required this.value,
    required this.onChanged,
    this.min = 0,
    this.max = 99,
    this.step = 1,
    this.semanticLabel,
  });

  final int value;
  final ValueChanged<int>? onChanged;
  final int min;
  final int max;
  final int step;
  final String? semanticLabel;

  void _set(int v) {
    v = v.clamp(min, max);
    if (v == value) {
      HapticFeedback.mediumImpact(); // 더는 못 간다
      return;
    }
    HapticFeedback.selectionClick();
    onChanged?.call(v);
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    Widget button(IconData icon, String label, int target, bool enabled) => Semantics(
          button: true,
          enabled: enabled,
          label: '${semanticLabel ?? ''} $label'.trim(),
          excludeSemantics: true,
          child: IconButton(
            onPressed: onChanged == null ? null : () => _set(target),
            icon: AnimatedOpacity(opacity: enabled ? 1 : 0.3, duration: const Duration(milliseconds: 150), child: Icon(icon)),
          ),
        );
    return Container(
      decoration: BoxDecoration(color: const Color(0x0D000000), borderRadius: BorderRadius.circular(14)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          button(Icons.remove_rounded, '빼기', value - step, value > min),
          SizedBox(
            width: 44,
            child: Semantics(
              liveRegion: true,
              label: semanticLabel,
              value: '$value',
              child: ClipRect(
                child: AnimatedSwitcher(
                  duration: Duration(milliseconds: reduce ? 0 : 180),
                  transitionBuilder: (child, anim) {
                    final up = (child.key as ValueKey<int>).value == value;
                    return SlideTransition(
                      position: Tween(begin: Offset(0, up ? 0.8 : -0.8), end: Offset.zero).animate(anim),
                      child: FadeTransition(opacity: anim, child: child),
                    );
                  },
                  child: Text(
                    '$value',
                    key: ValueKey(value),
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ),
          ),
          button(Icons.add_rounded, '더하기', value + step, value < max),
        ],
      ),
    );
  }
}
