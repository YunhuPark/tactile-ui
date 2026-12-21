// Tactile · Interactive Scrubbing Chart (문지르면 따라오는 차트)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 손가락을 대면 세로 가이드·점·툴팁이 따라오고 데이터 점마다 selectionClick,
// 최고·최저점에선 lightImpact. 처음 나타날 때 선이 그려지고(빈 차트 없음), 스크린리더는 점 단위로 이동.
//
// ScrubbingChart(
//   points: [ChartPoint('월', 4200), ChartPoint('화', 6100), ...],
//   format: (v) => '${v.round()}보',
// )
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class ChartPoint {
  const ChartPoint(this.label, this.value);
  final String label;
  final double value;
}

String _plain(double v) => v == v.roundToDouble() ? '${v.round()}' : v.toStringAsFixed(1);

class ScrubbingChart extends StatefulWidget {
  const ScrubbingChart({
    super.key,
    required this.points,
    this.format = _plain,
    this.color,
    this.height = 200,
    this.onScrub,
    this.semanticLabel = '차트',
  }) : assert(points.length >= 2);

  final List<ChartPoint> points;
  final String Function(double) format;
  final Color? color;
  final double height;

  /// 문지르는 점이 바뀔 때마다(놓으면 null). 위쪽 큰 숫자를 같이 바꾸는 데 쓴다.
  final ValueChanged<int?>? onScrub;
  final String semanticLabel;

  @override
  State<ScrubbingChart> createState() => ScrubbingChartState();
}

class ScrubbingChartState extends State<ScrubbingChart> with SingleTickerProviderStateMixin {
  late final AnimationController _draw =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 900));
  int? _index;

  int? get index => _index;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _draw.value = 1;
    } else if (!_draw.isAnimating && _draw.value == 0) {
      _draw.forward();
    }
  }

  @override
  void didUpdateWidget(ScrubbingChart oldWidget) {
    super.didUpdateWidget(oldWidget);
    // 부모가 다시 그려지며 같은 내용의 새 목록을 넘겨도 선을 처음부터 다시 그리지 않는다
    if (!_same(oldWidget.points, widget.points) && !MediaQuery.disableAnimationsOf(context)) _draw.forward(from: 0);
  }

  static bool _same(List<ChartPoint> a, List<ChartPoint> b) {
    if (identical(a, b)) return true;
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i].label != b[i].label || a[i].value != b[i].value) return false;
    }
    return true;
  }

  void _select(int? i) {
    if (i == _index) return;
    if (i != null) {
      final values = widget.points.map((p) => p.value);
      final v = widget.points[i].value;
      if (v == values.reduce(math.max) || v == values.reduce(math.min)) {
        HapticFeedback.lightImpact();
      } else {
        HapticFeedback.selectionClick();
      }
    }
    setState(() => _index = i);
    widget.onScrub?.call(i);
  }

  void _scrubAt(double dx, double width) {
    final n = widget.points.length;
    _select(((dx / width) * (n - 1)).round().clamp(0, n - 1));
  }

  @override
  void dispose() {
    _draw.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final pts = widget.points;
    final i = _index;
    final last = pts.length - 1;
    final cur = i ?? last;
    return Semantics(
      label: widget.semanticLabel,
      value: '${pts[cur].label} ${widget.format(pts[cur].value)}',
      increasedValue: cur < last ? '${pts[cur + 1].label} ${widget.format(pts[cur + 1].value)}' : null,
      decreasedValue: cur > 0 ? '${pts[cur - 1].label} ${widget.format(pts[cur - 1].value)}' : null,
      onIncrease: cur < last ? () => _select(cur + 1) : null,
      onDecrease: cur > 0 ? () => _select(cur - 1) : null,
      excludeSemantics: true,
      child: LayoutBuilder(builder: (context, c) {
        final w = c.maxWidth;
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          excludeFromSemantics: true,
          onHorizontalDragStart: (d) => _scrubAt(d.localPosition.dx, w),
          onHorizontalDragUpdate: (d) => _scrubAt(d.localPosition.dx, w),
          onHorizontalDragEnd: (_) => _select(null),
          onTapDown: (d) => _scrubAt(d.localPosition.dx, w),
          onTapUp: (_) => _select(null),
          onTapCancel: () => _select(null),
          child: SizedBox(
            height: widget.height,
            child: AnimatedBuilder(
              animation: _draw,
              builder: (context, _) => CustomPaint(
                size: Size(w, widget.height),
                painter: _ChartPainter(
                  values: [for (final p in pts) p.value],
                  progress: Curves.easeOutCubic.transform(_draw.value),
                  index: i,
                  color: color,
                  label: i == null ? null : '${pts[i].label} · ${widget.format(pts[i].value)}',
                ),
              ),
            ),
          ),
        );
      }),
    );
  }
}

class _ChartPainter extends CustomPainter {
  _ChartPainter({required this.values, required this.progress, required this.index, required this.color, this.label});
  final List<double> values;
  final double progress;
  final int? index;
  final Color color;
  final String? label;

  static const _top = 34.0; // 툴팁 자리
  static const _bottom = 8.0;

  Offset _at(int i, Size size) {
    final lo = values.reduce(math.min), hi = values.reduce(math.max);
    final span = hi - lo == 0 ? 1 : hi - lo;
    final x = size.width * i / (values.length - 1);
    final y = _top + (size.height - _top - _bottom) * (1 - (values[i] - lo) / span);
    return Offset(x, y);
  }

  @override
  void paint(Canvas canvas, Size size) {
    final pts = [for (var i = 0; i < values.length; i++) _at(i, size)];
    // 부드러운 곡선 (중점 기준 2차 베지어)
    final line = Path()..moveTo(pts.first.dx, pts.first.dy);
    for (var i = 1; i < pts.length; i++) {
      final mid = Offset((pts[i - 1].dx + pts[i].dx) / 2, (pts[i - 1].dy + pts[i].dy) / 2);
      line.quadraticBezierTo(pts[i - 1].dx, pts[i - 1].dy, mid.dx, mid.dy);
    }
    line.lineTo(pts.last.dx, pts.last.dy);

    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * progress, size.height));
    final area = Path.from(line)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();
    canvas.drawPath(
      area,
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [color.withValues(alpha: 0.22), color.withValues(alpha: 0)],
        ).createShader(Offset.zero & size),
    );
    // 문지르는 동안 선택점 오른쪽은 흐리게.
    final dim = index == null ? null : pts[index!].dx;
    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round
      ..color = color;
    if (dim == null) {
      canvas.drawPath(line, stroke);
    } else {
      canvas.save();
      canvas.clipRect(Rect.fromLTWH(0, 0, dim, size.height));
      canvas.drawPath(line, stroke);
      canvas.restore();
      canvas.save();
      canvas.clipRect(Rect.fromLTWH(dim, 0, size.width - dim, size.height));
      canvas.drawPath(line, stroke..color = color.withValues(alpha: 0.3));
      canvas.restore();
    }
    canvas.restore();

    if (index == null) return;
    final p = pts[index!];
    canvas.drawLine(Offset(p.dx, _top - 4), Offset(p.dx, size.height),
        Paint()
          ..color = const Color(0x33000000)
          ..strokeWidth = 1);
    canvas.drawCircle(p, 7, Paint()..color = Colors.white);
    canvas.drawCircle(p, 5, Paint()..color = color);

    if (label == null) return;
    final tp = TextPainter(
      text: TextSpan(text: label, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
      textDirection: TextDirection.ltr,
    )..layout();
    final bw = tp.width + 16;
    final left = (p.dx - bw / 2).clamp(0.0, size.width - bw);
    final r = RRect.fromRectAndRadius(Rect.fromLTWH(left, 0, bw, 24), const Radius.circular(8));
    canvas.drawRRect(r, Paint()..color = const Color(0xE6191F28));
    tp.paint(canvas, Offset(left + 8, 12 - tp.height / 2));
  }

  @override
  bool shouldRepaint(_ChartPainter old) =>
      old.progress != progress || old.index != index || old.values != values || old.color != color;
}
