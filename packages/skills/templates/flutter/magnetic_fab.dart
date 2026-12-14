// Tactile · Magnetic Floating Action Button (가장자리에 달라붙는 플로팅 버튼)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손가락을 따라오다 놓으면 던진 속도를 이어받아 가까운 좌우 가장자리로
// 스프링처럼 달라붙는다(selectionClick). 탭은 lightImpact. 스크린리더는 위치 옮기기 동작 제공.
//
// Stack(children: [
//   page,
//   MagneticFab(onPressed: compose, semanticLabel: '새 글', child: const Icon(Icons.edit_rounded)),
// ])
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

class MagneticFab extends StatefulWidget {
  const MagneticFab({
    super.key,
    required this.child,
    required this.onPressed,
    required this.semanticLabel,
    this.size = 56,
    this.margin = 16,
    this.color,
    this.initialRight = true,
    this.initialBottom = 32,
    this.spring = const SpringDescription(mass: 1, stiffness: 400, damping: 22),
  });

  final Widget child;
  final VoidCallback onPressed;
  final String semanticLabel;
  final double size;

  /// 가장자리에서 띄울 거리.
  final double margin;
  final Color? color;
  final bool initialRight;
  final double initialBottom;
  final SpringDescription spring;

  @override
  State<MagneticFab> createState() => MagneticFabState();
}

class MagneticFabState extends State<MagneticFab> with TickerProviderStateMixin {
  late final AnimationController _x = AnimationController.unbounded(vsync: this);
  late final AnimationController _y = AnimationController.unbounded(vsync: this);
  Size _area = Size.zero;
  bool _placed = false;
  bool _dragging = false;

  /// 지금 붙어 있는 쪽.
  bool get onRight => _x.value + widget.size / 2 > _area.width / 2;

  double get _left => widget.margin;
  double get _right => _area.width - widget.size - widget.margin;
  double get _top => MediaQuery.paddingOf(context).top + widget.margin;
  double get _bottom => _area.height - widget.size - widget.margin - MediaQuery.paddingOf(context).bottom;

  void _place(Size area) {
    _area = area;
    if (_placed) {
      // 화면 크기가 바뀌면 같은 쪽 가장자리를 유지한다.
      _x.value = onRight ? _right : _left;
      _y.value = _y.value.clamp(_top, _bottom);
      return;
    }
    _placed = true;
    _x.value = widget.initialRight ? _right : _left;
    _y.value = (area.height - widget.size - widget.initialBottom - MediaQuery.paddingOf(context).bottom).clamp(_top, _bottom);
  }

  /// 좌·우 가장자리로 옮긴다 (스크린리더 동작에서도 사용).
  void dockTo({required bool right, Offset velocity = Offset.zero}) {
    HapticFeedback.selectionClick();
    final tx = right ? _right : _left;
    final ty = _y.value.clamp(_top, _bottom);
    if (MediaQuery.disableAnimationsOf(context)) {
      _x.value = tx;
      _y.value = ty;
      return;
    }
    _x.animateWith(SpringSimulation(widget.spring, _x.value, tx, velocity.dx));
    _y.animateWith(SpringSimulation(widget.spring, _y.value, ty, velocity.dy));
  }

  void _onStart(DragStartDetails d) {
    _x.stop();
    _y.stop();
    setState(() => _dragging = true);
  }

  void _onUpdate(DragUpdateDetails d) {
    _x.value = (_x.value + d.delta.dx).clamp(-widget.size / 2, _area.width - widget.size / 2);
    _y.value = (_y.value + d.delta.dy).clamp(_top - widget.margin, _bottom + widget.margin);
  }

  void _onEnd(DragEndDetails d) {
    setState(() => _dragging = false);
    final v = d.velocity.pixelsPerSecond;
    // 옆으로 세게 던지면 그쪽으로, 아니면 가까운 쪽으로.
    final right = v.dx.abs() > 600 ? v.dx > 0 : _x.value + widget.size / 2 > _area.width / 2;
    dockTo(right: right, velocity: v);
  }

  @override
  void dispose() {
    _x.dispose();
    _y.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    return Positioned.fill(
      child: LayoutBuilder(builder: (context, c) {
        _place(c.biggest);
        return Stack(
          children: [
            AnimatedBuilder(
              animation: Listenable.merge([_x, _y]),
              builder: (context, child) => Positioned(left: _x.value, top: _y.value, child: child!),
              child: Semantics(
                button: true,
                label: widget.semanticLabel,
                onTap: widget.onPressed,
                customSemanticsActions: {
                  const CustomSemanticsAction(label: '왼쪽으로 옮기기'): () => dockTo(right: false),
                  const CustomSemanticsAction(label: '오른쪽으로 옮기기'): () => dockTo(right: true),
                },
                excludeSemantics: true,
                child: GestureDetector(
                  excludeFromSemantics: true,
                  onPanStart: _onStart,
                  onPanUpdate: _onUpdate,
                  onPanEnd: _onEnd,
                  onTap: () {
                    HapticFeedback.lightImpact();
                    widget.onPressed();
                  },
                  child: AnimatedScale(
                    scale: _dragging ? 1.12 : 1,
                    duration: const Duration(milliseconds: 140),
                    child: Container(
                      width: widget.size,
                      height: widget.size,
                      decoration: BoxDecoration(
                        color: color,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: color.withValues(alpha: _dragging ? 0.45 : 0.3),
                            blurRadius: _dragging ? 24 : 12,
                            offset: Offset(0, _dragging ? 10 : 4),
                          ),
                        ],
                      ),
                      child: IconTheme(data: const IconThemeData(color: Colors.white, size: 26), child: Center(child: widget.child)),
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      }),
    );
  }
}
