// Tactile · Rolling Counter (Odometer)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1 — 숫자를 즉시 교체하지 말고 자릿수별로 굴린다.
//
// RollingCounter(value: balance, suffix: '원', style: TextStyle(fontSize: 32))
import 'dart:async';

import 'package:material_ui/material_ui.dart';

class RollingCounter extends StatelessWidget {
  const RollingCounter({
    super.key,
    required this.value,
    this.style,
    this.prefix = '',
    this.suffix = '',
    this.grouping = true,
    this.duration = const Duration(milliseconds: 700),
    this.stagger = const Duration(milliseconds: 35),
    this.curve = Curves.easeOutCubic,
    this.semanticsLabel,
  });

  final int value;
  final TextStyle? style;
  final String prefix;
  final String suffix;

  /// 세 자리마다 쉼표.
  final bool grouping;
  final Duration duration;

  /// 왼쪽 자리부터 이만큼씩 늦게 출발 → 오른쪽 자리가 마지막에 멈춘다.
  final Duration stagger;
  final Curve curve;
  final String? semanticsLabel;

  static bool _isDigit(String c) => c.codeUnitAt(0) >= 48 && c.codeUnitAt(0) <= 57;

  static String format(int v, {bool grouping = true}) {
    final s = v.abs().toString();
    final b = StringBuffer(v < 0 ? '-' : '');
    for (var i = 0; i < s.length; i++) {
      if (grouping && i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return b.toString();
  }

  @override
  Widget build(BuildContext context) {
    final base = DefaultTextStyle.of(context).style.merge(style).copyWith(
      fontFeatures: const [FontFeature.tabularFigures()],
    );
    final painter = TextPainter(
      text: TextSpan(text: '0', style: base),
      textDirection: TextDirection.ltr,
      textScaler: MediaQuery.textScalerOf(context),
    )..layout();
    final digitSize = painter.size;
    painter.dispose();

    final reduce = MediaQuery.disableAnimationsOf(context);
    final text = format(value, grouping: grouping);
    final chars = text.split('');
    final totalDigits = chars.where(_isDigit).length;

    final children = <Widget>[];
    var seen = 0;
    for (final c in chars) {
      if (!_isDigit(c)) {
        children.add(Text(c, style: base));
        continue;
      }
      final posFromRight = totalDigits - 1 - seen;
      children.add(_RollingDigit(
        // 오른쪽 기준 키 → 자릿수가 늘어도 기존 자리가 상태를 유지한다.
        key: ValueKey<int>(posFromRight),
        digit: int.parse(c),
        size: digitSize,
        style: base,
        duration: reduce ? Duration.zero : duration,
        delay: reduce ? Duration.zero : stagger * seen,
        curve: curve,
      ));
      seen++;
    }

    return Semantics(
      label: semanticsLabel ?? '$prefix$text$suffix',
      excludeSemantics: true,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (prefix.isNotEmpty) Text(prefix, style: base),
          ...children,
          if (suffix.isNotEmpty) Text(suffix, style: base),
        ],
      ),
    );
  }
}

class _RollingDigit extends StatefulWidget {
  const _RollingDigit({
    super.key,
    required this.digit,
    required this.size,
    required this.style,
    required this.duration,
    required this.delay,
    required this.curve,
  });

  final int digit;
  final Size size;
  final TextStyle style;
  final Duration duration;
  final Duration delay;
  final Curve curve;

  @override
  State<_RollingDigit> createState() => _RollingDigitState();
}

class _RollingDigitState extends State<_RollingDigit> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: widget.duration, value: 1);
  late double _from = widget.digit.toDouble();
  late double _to = _from;
  Timer? _timer;

  double get _current => _from + (_to - _from) * widget.curve.transform(_c.value);

  @override
  void didUpdateWidget(covariant _RollingDigit old) {
    super.didUpdateWidget(old);
    _c.duration = widget.duration;
    if (old.digit == widget.digit) return;
    _from = _current;
    _to = widget.digit.toDouble();
    _timer?.cancel();
    if (widget.duration == Duration.zero) {
      _c.value = 1;
      return;
    }
    _c.value = 0;
    _timer = Timer(widget.delay, () {
      if (mounted) _c.forward(from: 0);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final h = widget.size.height;
    return SizedBox(
      width: widget.size.width,
      height: h,
      child: ClipRect(
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, child) =>
              Transform.translate(offset: Offset(0, -_current * h), child: child),
          child: OverflowBox(
            alignment: Alignment.topCenter,
            minHeight: h * 10,
            maxHeight: h * 10,
            child: Column(
              children: [
                for (var i = 0; i < 10; i++)
                  SizedBox(height: h, child: Center(child: Text('$i', style: widget.style))),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
