// Tactile · Rubber-band Pull-to-Refresh (고무줄 당겨서 새로고침)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 당길수록 무거워지는 고무줄 저항, 임계점 mediumImpact,
// 새로고침 끝 lightImpact 후 스프링 복귀. iOS(바운스)·Android(클램프) 스크롤 모두 지원.
//
// RubberBandRefresh(onRefresh: () async => await api.reload(), child: ListView(...))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

class RubberBandRefresh extends StatefulWidget {
  const RubberBandRefresh({
    super.key,
    required this.onRefresh,
    required this.child,
    this.triggerDistance = 72,
    this.maxDistance = 140,
    this.topInset = 0,
    this.color,
    this.semanticLabel = '새로고침',
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final Future<void> Function() onRefresh;

  /// 세로 스크롤 위젯 (ListView · CustomScrollView 등).
  final Widget child;

  /// 이만큼 당긴 채로 놓으면 새로고침.
  final double triggerDistance;

  /// 아무리 당겨도 이 거리에 점점 가까워질 뿐 넘지 않는다(고무줄).
  final double maxDistance;

  /// 화면 맨 위까지 쓰는 목록이면 상태 표시줄 높이(MediaQuery.paddingOf(context).top)를 넘겨 표시가 노치에 가리지 않게 한다.
  final double topInset;
  final Color? color;

  /// 스크린리더의 사용자 지정 동작 이름.
  final String semanticLabel;
  final SpringDescription spring;

  @override
  State<RubberBandRefresh> createState() => RubberBandRefreshState();
}

class RubberBandRefreshState extends State<RubberBandRefresh> with TickerProviderStateMixin {
  // 화면에 보이는 당김 거리(px).
  late final AnimationController _pull = AnimationController.unbounded(vsync: this);
  late final AnimationController _spin =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 800));
  double _raw = 0; // 손가락이 실제로 당긴 거리
  double _scrollOver = 0; // 바운스 스크롤이 스스로 내려간 거리(iOS)
  bool _dragging = false;
  bool _armed = false;
  bool _refreshing = false;

  bool get isRefreshing => _refreshing;

  bool get _reduce => MediaQuery.disableAnimationsOf(context);

  /// 고무줄 곡선: 처음엔 손가락을 거의 따라오다 maxDistance 에 점근.
  double _rubber(double x) {
    final d = widget.maxDistance;
    return (1 - 1 / (x / d + 1)) * d; // 기본값 기준 약 150px 당기면 임계점
  }

  void _springTo(double target) {
    if (_reduce) {
      _pull.value = target;
      return;
    }
    _pull.animateWith(SpringSimulation(widget.spring, _pull.value, target, 0));
  }

  void _show(double distance) {
    _pull.value = distance;
    final over = distance >= widget.triggerDistance;
    if (over && !_armed) {
      _armed = true;
      HapticFeedback.mediumImpact();
    } else if (!over && _armed) {
      _armed = false;
    }
  }

  /// 코드로 새로고침을 시작한다 (스크린리더 동작도 이걸 쓴다).
  Future<void> refresh() async {
    if (_refreshing) return;
    setState(() => _refreshing = true);
    _armed = false;
    _springTo(widget.triggerDistance);
    if (!_reduce) _spin.repeat();
    try {
      await widget.onRefresh();
    } finally {
      if (mounted) {
        _spin.stop();
        HapticFeedback.lightImpact();
        setState(() => _refreshing = false);
        _raw = 0;
        _springTo(0);
      }
    }
  }

  void _release() {
    if (!_dragging) return;
    _dragging = false;
    if (_pull.value >= widget.triggerDistance) {
      refresh();
    } else {
      _armed = false;
      _raw = 0;
      _springTo(0);
    }
  }

  bool _onScroll(ScrollNotification n) {
    if (n.depth != 0 || n.metrics.axis != Axis.vertical || _refreshing) return false;
    final m = n.metrics;

    if (n is ScrollStartNotification && n.dragDetails != null) {
      _dragging = true;
      _raw = 0;
    } else if (n is OverscrollNotification) {
      // Android(클램프): 맨 위에서 더 당기면 overscroll < 0 으로 들어온다.
      if (n.dragDetails != null && (n.overscroll < 0 || _raw > 0)) {
        _dragging = true;
        _raw = math.max(0, _raw - n.overscroll);
        _show(_rubber(_raw));
      }
    } else if (n is ScrollUpdateNotification) {
      if (m.pixels < m.minScrollExtent) {
        // iOS(바운스): 스크롤 뷰가 스스로 내려온다 → 그 거리를 그대로 쓰고, 손을 떼는 순간이 release.
        _scrollOver = m.minScrollExtent - m.pixels;
        if (n.dragDetails != null) {
          _dragging = true;
          _show(math.min(_scrollOver, widget.maxDistance));
        } else {
          _release();
        }
      } else {
        _scrollOver = 0;
        if (_raw > 0 && n.dragDetails != null && (n.scrollDelta ?? 0) > 0) {
          // 당긴 채로 다시 위로 밀면 당김부터 줄인다.
          _raw = math.max(0, _raw - n.scrollDelta!);
          _show(_rubber(_raw));
        }
      }
    } else if (n is ScrollEndNotification) {
      _scrollOver = 0;
      _release();
    }
    return false;
  }

  @override
  void dispose() {
    _pull.dispose();
    _spin.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    return Semantics(
      customSemanticsActions: {CustomSemanticsAction(label: widget.semanticLabel): refresh},
      child: NotificationListener<ScrollNotification>(
        onNotification: _onScroll,
        child: AnimatedBuilder(
          animation: Listenable.merge([_pull, _spin]),
          builder: (context, child) {
            final d = math.max(0.0, _pull.value);
            final progress = (d / widget.triggerDistance).clamp(0.0, 1.0);
            // 바운스 스크롤이 이미 내려온 만큼은 빼고 밀어 내린다(이중 이동 방지).
            final shift = math.max(0.0, d - _scrollOver);
            return Stack(
              children: [
                Transform.translate(offset: Offset(0, shift), child: child),
                Positioned(
                  top: widget.topInset,
                  left: 0,
                  right: 0,
                  height: d,
                  child: IgnorePointer(
                    child: Center(
                      child: Opacity(
                        opacity: progress,
                        child: Transform.rotate(
                          angle: _refreshing ? _spin.value * math.pi * 2 : progress * math.pi,
                          child: CustomPaint(
                            size: const Size.square(26),
                            painter: _PullPainter(progress: _refreshing ? 0.8 : progress, color: color),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
          child: widget.child,
        ),
      ),
    );
  }
}

class _PullPainter extends CustomPainter {
  _PullPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.8
      ..strokeCap = StrokeCap.round;
    // 당길수록 원이 그려지고, 임계점에서 거의 닫힌 원이 된다.
    canvas.drawArc(Offset.zero & size, -math.pi / 2, progress * math.pi * 1.8, false, paint);
  }

  @override
  bool shouldRepaint(_PullPainter old) => old.progress != progress || old.color != color;
}
