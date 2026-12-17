// Tactile · Reorder List (잡아서 순서 바꾸기)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 손잡이를 잡으면 떠오르고(mediumImpact), 자리를 바꿀 때마다 selectionClick, 놓으면 스프링으로 안착.
// 손잡이만 잡으므로 스크롤·밀기·길게 누르기와 부딪히지 않는다. 스크린리더는 '위로/아래로 옮기기' 동작으로 바꾼다.
//
// ReorderList(
//   itemCount: rows.length,
//   itemKey: (i) => rows[i].id,
//   onReorder: (from, to) => setState(() => rows.insert(to, rows.removeAt(from))),
//   itemBuilder: (context, i, handle) => ListTile(title: Text(rows[i].title), trailing: handle),
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';

class ReorderList extends StatefulWidget {
  const ReorderList({
    super.key,
    required this.itemCount,
    required this.itemKey,
    required this.itemBuilder,
    required this.onReorder,
    this.itemLabel,
    this.spacing = 8,
    this.borderRadius = 20,
    this.handleColor,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final int itemCount;

  /// 줄마다 겹치지 않는 값(id). 순서가 바뀌어도 같은 줄은 같은 값이어야 한다.
  final Object Function(int index) itemKey;

  /// handle 을 줄 안 원하는 자리(보통 오른쪽 끝)에 놓는다.
  final Widget Function(BuildContext context, int index, Widget handle) itemBuilder;

  /// to 는 옮긴 뒤의 자리. `rows.insert(to, rows.removeAt(from))` 그대로 쓰면 된다.
  final void Function(int from, int to) onReorder;

  /// 스크린리더가 읽을 줄 이름.
  final String Function(int index)? itemLabel;
  final double spacing;

  /// 떠오를 때 그림자 모서리.
  final double borderRadius;
  final Color? handleColor;
  final SpringDescription spring;

  @override
  State<ReorderList> createState() => ReorderListState();
}

class ReorderListState extends State<ReorderList> with SingleTickerProviderStateMixin {
  final _boxes = <Object, GlobalKey>{};
  late final AnimationController _drag = AnimationController.unbounded(vsync: this);
  List<double> _heights = const [];
  int? _from;
  int _to = 0;
  bool _settling = false;

  double _topOf(int i) {
    var y = 0.0;
    for (var j = 0; j < i; j++) {
      y += _heights[j] + widget.spacing;
    }
    return y;
  }

  /// 끌고 있는 줄에게 자리를 내주느라 비켜선 거리
  double _shiftOf(int i) {
    final from = _from;
    if (from == null || i == from) return 0;
    final step = _heights[from] + widget.spacing;
    if (i > from && i <= _to) return -step;
    if (i < from && i >= _to) return step;
    return 0;
  }

  void _start(int i) {
    if (_from != null) return; // 앞의 줄이 안착하는 중
    _heights = [
      for (var j = 0; j < widget.itemCount; j++) _boxes[widget.itemKey(j)]?.currentContext?.size?.height ?? 0,
    ];
    HapticFeedback.mediumImpact();
    _drag.value = 0;
    setState(() {
      _from = i;
      _to = i;
      _settling = false;
    });
  }

  void _update(int i, double dy) {
    final from = _from;
    if (from == null || from != i || _settling) return;
    final last = widget.itemCount - 1;
    final lowest = _topOf(last) + _heights[last] - _topOf(from) - _heights[from];
    _drag.value = (_drag.value + dy).clamp(-_topOf(from), lowest);

    // 끌고 있는 줄의 앞쪽 가장자리가 이웃의 가운데를 넘으면 자리를 바꾼다.
    final top = _topOf(from) + _drag.value;
    final bottom = top + _heights[from];
    var to = from;
    for (var j = from + 1; j <= last; j++) {
      if (bottom > _topOf(j) + _heights[j] / 2) to = j;
    }
    for (var j = from - 1; j >= 0; j--) {
      if (top < _topOf(j) + _heights[j] / 2) to = j;
    }
    if (to != _to) {
      HapticFeedback.selectionClick();
      setState(() => _to = to);
    }
  }

  void _end(int i, double velocity) {
    final from = _from;
    if (from == null || from != i || _settling) return;
    HapticFeedback.lightImpact();
    if (MediaQuery.disableAnimationsOf(context)) {
      _commit();
      return;
    }
    // 옮겨 간 자리까지의 거리
    var target = 0.0;
    for (var j = from + 1; j <= _to; j++) {
      target += _heights[j] + widget.spacing;
    }
    for (var j = _to; j < from; j++) {
      target -= _heights[j] + widget.spacing;
    }
    _settling = true;
    _drag
        .animateWith(SpringSimulation(widget.spring, _drag.value, target, velocity.clamp(-1500.0, 1500.0)))
        .whenComplete(() {
      if (mounted && _settling) _commit();
    });
  }

  void _commit() {
    final from = _from;
    final to = _to;
    if (from == null) return;
    _drag.value = 0;
    setState(() {
      _from = null;
      _settling = false;
    });
    if (from != to) widget.onReorder(from, to);
  }

  void _nudge(int i, int by) {
    if (_from != null) return;
    HapticFeedback.selectionClick();
    widget.onReorder(i, i + by);
  }

  @override
  void didUpdateWidget(ReorderList oldWidget) {
    super.didUpdateWidget(oldWidget);
    // 끄는 동안 줄이 지워지거나 새로고침되면 끌기를 멈춘다.
    if (oldWidget.itemCount != widget.itemCount && _from != null) {
      _from = null;
      _settling = false;
      _drag.stop();
    }
  }

  @override
  void dispose() {
    _drag.dispose();
    super.dispose();
  }

  Widget _handle(BuildContext context, int i) {
    final name = widget.itemLabel?.call(i);
    return Semantics(
      container: true,
      label: name == null ? '순서 바꾸기' : '$name 순서 바꾸기',
      customSemanticsActions: {
        if (i > 0) const CustomSemanticsAction(label: '위로 옮기기'): () => _nudge(i, -1),
        if (i < widget.itemCount - 1) const CustomSemanticsAction(label: '아래로 옮기기'): () => _nudge(i, 1),
      },
      child: RawGestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        gestures: {
          _GrabRecognizer: GestureRecognizerFactoryWithHandlers<_GrabRecognizer>(
            () => _GrabRecognizer(debugOwner: this),
            (r) => r
              ..onStart = ((_) => _start(i))
              ..onUpdate = ((d) => _update(i, d.primaryDelta ?? 0))
              ..onEnd = ((d) => _end(i, d.primaryVelocity ?? 0)),
          ),
        },
        child: SizedBox(
          width: 44,
          height: 44,
          child: Icon(
            Icons.drag_handle_rounded,
            color: widget.handleColor ?? Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.35),
          ),
        ),
      ),
    );
  }

  Widget _row(BuildContext context, int i) {
    final lifted = i == _from;
    return Padding(
      key: ValueKey(widget.itemKey(i)),
      padding: EdgeInsets.only(bottom: i < widget.itemCount - 1 ? widget.spacing : 0),
      child: AnimatedBuilder(
        animation: _drag,
        builder: (context, child) => Transform.translate(offset: Offset(0, i == _from ? _drag.value : 0), child: child),
        child: _Shift(
          target: _shiftOf(i),
          jump: _from == null,
          spring: widget.spring,
          child: AnimatedScale(
            scale: lifted ? 1.03 : 1,
            duration: const Duration(milliseconds: 160),
            curve: Curves.easeOut,
            child: AnimatedContainer(
              key: _boxes.putIfAbsent(widget.itemKey(i), GlobalKey.new),
              duration: const Duration(milliseconds: 160),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(widget.borderRadius),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: lifted ? 0.16 : 0),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: widget.itemBuilder(context, i, _handle(context, i)),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) =>
      _LiftColumn(lifted: _from, children: [for (var i = 0; i < widget.itemCount; i++) _row(context, i)]);
}

/// 손잡이에 손이 닿는 순간 바로 끌기를 가져온다(스크롤·길게 누르기보다 먼저).
class _GrabRecognizer extends VerticalDragGestureRecognizer {
  _GrabRecognizer({super.debugOwner});

  @override
  void addAllowedPointer(PointerDownEvent event) {
    super.addAllowedPointer(event);
    resolve(GestureDisposition.accepted);
  }
}

/// 비켜서는 거리를 스프링으로 따라간다. 순서가 확정되는 순간(jump)에는 바로 제자리.
class _Shift extends StatefulWidget {
  const _Shift({required this.target, required this.jump, required this.spring, required this.child});

  final double target;
  final bool jump;
  final SpringDescription spring;
  final Widget child;

  @override
  State<_Shift> createState() => _ShiftState();
}

class _ShiftState extends State<_Shift> with SingleTickerProviderStateMixin {
  late final AnimationController _y = AnimationController.unbounded(vsync: this, value: widget.target);

  @override
  void didUpdateWidget(_Shift oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.target == widget.target) return;
    if (widget.jump || MediaQuery.disableAnimationsOf(context)) {
      _y.value = widget.target;
    } else {
      _y.animateWith(SpringSimulation(widget.spring, _y.value, widget.target, _y.velocity));
    }
  }

  @override
  void dispose() {
    _y.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _y,
        builder: (context, child) => Transform.translate(offset: Offset(0, _y.value), child: child),
        child: widget.child,
      );
}

/// 끌고 있는 줄을 맨 위에 그리는 Column.
class _LiftColumn extends Column {
  const _LiftColumn({required this.lifted, required super.children})
      : super(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch);

  final int? lifted;

  @override
  RenderFlex createRenderObject(BuildContext context) =>
      _RenderLiftColumn(lifted: lifted, textDirection: Directionality.maybeOf(context));

  @override
  void updateRenderObject(BuildContext context, covariant _RenderLiftColumn renderObject) {
    super.updateRenderObject(context, renderObject);
    renderObject.lifted = lifted;
  }
}

class _RenderLiftColumn extends RenderFlex {
  _RenderLiftColumn({required int? lifted, super.textDirection})
      : _lifted = lifted,
        super(
          direction: Axis.vertical,
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
        );

  int? _lifted;
  set lifted(int? value) {
    if (_lifted == value) return;
    _lifted = value;
    markNeedsPaint();
  }

  @override
  void defaultPaint(PaintingContext context, Offset offset) {
    RenderBox? top;
    var i = 0;
    for (var child = firstChild; child != null; child = childAfter(child)) {
      if (i == _lifted) {
        top = child;
      } else {
        context.paintChild(child, (child.parentData! as FlexParentData).offset + offset);
      }
      i++;
    }
    if (top != null) context.paintChild(top, (top.parentData! as FlexParentData).offset + offset);
  }
}
