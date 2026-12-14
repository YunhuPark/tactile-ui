// Tactile · Pinch-to-Zoom & Pan Canvas (두 손가락 확대와 탄성 복귀)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손가락 사이 그 지점을 중심으로 확대되고, 한계(1배·최대 배율)나 가장자리를
// 넘으면 고무줄처럼 저항하다 놓는 순간 스프링으로 돌아온다. 한계에 닿으면 selectionClick.
// 두 번 탭하면 그 지점으로 확대 ↔ 원래대로. 스크린리더는 증가·감소 동작으로 확대·축소.
//
// PinchZoom(child: Image.network(product.photo, fit: BoxFit.cover))
import 'dart:ui' show lerpDouble;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class PinchZoom extends StatefulWidget {
  const PinchZoom({
    super.key,
    required this.child,
    this.maxScale = 4,
    this.doubleTapScale = 2.5,
    this.semanticLabel = '이미지',
    this.onScaleChanged,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(maxScale > 1 && doubleTapScale > 1);

  final Widget child;
  final double maxScale;
  final double doubleTapScale;
  final String semanticLabel;
  final ValueChanged<double>? onScaleChanged;
  final SpringDescription spring;

  @override
  State<PinchZoom> createState() => PinchZoomState();
}

class PinchZoomState extends State<PinchZoom> with SingleTickerProviderStateMixin {
  // 0→1 진행으로 (from) → (to) 를 보간하는 복귀 애니메이션.
  late final AnimationController _settle = AnimationController.unbounded(vsync: this)..addListener(_onSettle);
  double _scale = 1;
  Offset _offset = Offset.zero; // 내용 왼쪽 위 모서리의 위치
  Size _size = Size.zero;

  double _startScale = 1;
  Offset _startOffset = Offset.zero;
  Offset _focal = Offset.zero;
  Offset _lastFocal = Offset.zero;
  bool _atLimit = false;
  Offset? _doubleTapAt;

  double _fromScale = 1, _toScale = 1;
  Offset _fromOffset = Offset.zero, _toOffset = Offset.zero;

  /// 지금 배율.
  double get scale => _scale;

  /// 지금 내용의 이동량.
  Offset get offset => _offset;

  @override
  void dispose() {
    _settle.dispose();
    super.dispose();
  }

  // 한계 밖으로 나간 만큼을 줄여서 보여 준다 (고무줄 저항).
  static double _rubber(double value, double min, double max, double k) {
    if (value < min) return min - (min - value) * k;
    if (value > max) return max + (value - max) * k;
    return value;
  }

  // 배율 s 에서 내용이 화면을 벗어나지 않는 이동 범위. 화면보다 작으면 가운데.
  ({double minX, double maxX, double minY, double maxY}) _bounds(double s) {
    final dx = _size.width - _size.width * s;
    final dy = _size.height - _size.height * s;
    return (
      minX: dx < 0 ? dx : dx / 2,
      maxX: dx < 0 ? 0 : dx / 2,
      minY: dy < 0 ? dy : dy / 2,
      maxY: dy < 0 ? 0 : dy / 2,
    );
  }

  Offset _clampOffset(Offset o, double s) {
    final b = _bounds(s);
    return Offset(o.dx.clamp(b.minX, b.maxX), o.dy.clamp(b.minY, b.maxY));
  }

  void _set(double s, Offset o) {
    final changed = s != _scale;
    setState(() {
      _scale = s;
      _offset = o;
    });
    if (changed) widget.onScaleChanged?.call(s);
  }

  void _onSettle() {
    final t = _settle.value;
    _set(lerpDouble(_fromScale, _toScale, t)!, Offset.lerp(_fromOffset, _toOffset, t)!);
  }

  void _animateTo(double s, Offset o, {double velocity = 0}) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _settle.stop();
      _set(s, o);
      return;
    }
    _fromScale = _scale;
    _fromOffset = _offset;
    _toScale = s;
    _toOffset = o;
    _settle.value = 0;
    _settle.animateWith(SpringSimulation(widget.spring, 0, 1, velocity));
  }

  /// [focal] 지점(이 위젯 기준)을 고정한 채 배율 [s] 로 확대한다.
  void zoomTo(double s, {Offset? focal}) {
    final f = focal ?? _size.center(Offset.zero);
    final target = s.clamp(1.0, widget.maxScale);
    final o = f - (f - _offset) * (target / _scale);
    _animateTo(target, _clampOffset(o, target));
  }

  void _onStart(ScaleStartDetails d) {
    _settle.stop();
    _startScale = _scale;
    _startOffset = _offset;
    _focal = d.localFocalPoint;
    _lastFocal = d.localFocalPoint;
    _atLimit = false;
  }

  void _onUpdate(ScaleUpdateDetails d) {
    final raw = _startScale * d.scale;
    final s = _rubber(raw, 1, widget.maxScale, 0.35);
    final over = raw < 1 - 0.02 || raw > widget.maxScale + 0.02;
    if (over && !_atLimit) HapticFeedback.selectionClick();
    _atLimit = over;
    // 손가락 사이의 내용 지점이 손가락을 따라가도록.
    final content = (_focal - _startOffset) / _startScale;
    final o = d.localFocalPoint - content * s;
    final b = _bounds(s);
    _lastFocal = d.localFocalPoint;
    _set(s, Offset(_rubber(o.dx, b.minX, b.maxX, 0.4), _rubber(o.dy, b.minY, b.maxY, 0.4)));
  }

  void _onEnd(ScaleEndDetails d) {
    final s = _scale.clamp(1.0, widget.maxScale);
    // 배율을 되돌릴 때도 마지막 손가락 지점을 중심으로.
    var o = _lastFocal - (_lastFocal - _offset) * (s / _scale);
    // 확대 상태에서 던지면 조금 더 미끄러진다.
    if (s > 1) o += d.velocity.pixelsPerSecond * 0.12;
    _animateTo(s, _clampOffset(o, s));
  }

  void _onDoubleTap() {
    if (_scale > 1.01) {
      _animateTo(1, _clampOffset(Offset.zero, 1));
    } else {
      HapticFeedback.lightImpact();
      zoomTo(widget.doubleTapScale, focal: _doubleTapAt);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pct = (_scale * 100).round();
    return LayoutBuilder(builder: (context, c) {
      _size = c.biggest;
      return Semantics(
        image: true,
        label: widget.semanticLabel,
        value: '$pct%',
        increasedValue: '${(_scale * 1.5).clamp(1.0, widget.maxScale) * 100 ~/ 1}%',
        decreasedValue: '${(_scale / 1.5).clamp(1.0, widget.maxScale) * 100 ~/ 1}%',
        onIncrease: () => zoomTo(_scale * 1.5),
        onDecrease: () => zoomTo(_scale / 1.5),
        child: GestureDetector(
          onScaleStart: _onStart,
          onScaleUpdate: _onUpdate,
          onScaleEnd: _onEnd,
          onDoubleTapDown: (d) => _doubleTapAt = d.localPosition,
          onDoubleTap: _onDoubleTap,
          child: ClipRect(
            child: SizedBox.expand(
              child: Transform.translate(
                offset: _offset,
                child: Transform.scale(scale: _scale, alignment: Alignment.topLeft, child: widget.child),
              ),
            ),
          ),
        ),
      );
    });
  }
}
