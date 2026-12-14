// Tactile · Swipeable Action Row (밀어서 삭제·보관)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 3·4 — 왼쪽으로 밀면 액션이 스프링으로 걸리고, 끝까지 밀면(전체 스와이프)
// 첫 번째 액션 실행: 임계점 mediumImpact, 실행 heavyImpact. 스크린리더는 사용자 지정 동작으로 실행.
//
// SwipeActionRow(
//   actions: [SwipeAction(label: '삭제', icon: Icons.delete_rounded, color: Colors.red, onTap: remove)],
//   child: ListTile(title: Text('메시지')),
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

class SwipeAction {
  const SwipeAction({required this.label, required this.icon, required this.color, required this.onTap});

  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;
}

class SwipeActionRow extends StatefulWidget {
  const SwipeActionRow({
    super.key,
    required this.child,
    required this.actions,
    this.actionWidth = 76,
    this.fullSwipe = true,
    this.fullSwipeThreshold = 0.6,
    this.backgroundColor,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(actions.length > 0);

  final Widget child;

  /// 오른쪽 끝에서부터 놓인다. 첫 번째가 전체 스와이프로 실행되는 주 액션(보통 삭제).
  final List<SwipeAction> actions;
  final double actionWidth;
  final bool fullSwipe;

  /// 행 너비 대비 이만큼 넘게 밀고 놓으면 첫 번째 액션 실행.
  final double fullSwipeThreshold;
  final Color? backgroundColor;
  final SpringDescription spring;

  @override
  State<SwipeActionRow> createState() => SwipeActionRowState();
}

class SwipeActionRowState extends State<SwipeActionRow> with TickerProviderStateMixin {
  // 행이 왼쪽으로 밀린 거리(px, 0 이하).
  late final AnimationController _dx = AnimationController.unbounded(vsync: this);
  // 0 = 액션이 너비를 나눠 가짐, 1 = 전체 스와이프 구간(첫 액션이 전부 차지).
  late final AnimationController _full =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 160));
  double _width = 1;
  bool _armed = false;

  double get _open => -widget.actionWidth * widget.actions.length;
  bool get isOpen => _dx.value <= _open + 1;

  void _springTo(double target, [double velocity = 0]) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _dx.value = target;
      return;
    }
    _dx.animateWith(SpringSimulation(widget.spring, _dx.value, target, velocity));
  }

  void open() => _springTo(_open);
  void close() {
    _full.reverse();
    _springTo(0);
  }

  void _run(SwipeAction a) {
    HapticFeedback.heavyImpact();
    a.onTap();
  }

  void _onUpdate(DragUpdateDetails d) {
    var next = _dx.value + d.primaryDelta!;
    // 오른쪽으로는 고무줄처럼 조금만, 왼쪽 끝을 넘어서도 저항.
    if (next > 0) next = _dx.value + d.primaryDelta! * 0.2;
    if (!widget.fullSwipe && next < _open) next = _dx.value + d.primaryDelta! * 0.25;
    _dx.value = next.clamp(-_width, 24.0);

    if (!widget.fullSwipe) return;
    final over = -_dx.value >= _width * widget.fullSwipeThreshold;
    if (over && !_armed) {
      _armed = true;
      _full.forward();
      HapticFeedback.mediumImpact();
    } else if (!over && _armed) {
      _armed = false;
      _full.reverse();
    }
  }

  void _onEnd(DragEndDetails d) {
    final v = d.primaryVelocity ?? 0;
    if (widget.fullSwipe && _armed) {
      _armed = false;
      _springTo(-_width, v);
      _run(widget.actions.first);
      return;
    }
    final shouldOpen = v < -400 || (v <= 400 && _dx.value < _open / 2);
    _springTo(shouldOpen ? _open : 0, v);
  }

  @override
  void dispose() {
    _dx.dispose();
    _full.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      customSemanticsActions: {
        for (final a in widget.actions) CustomSemanticsAction(label: a.label): () => _run(a),
      },
      child: LayoutBuilder(builder: (context, constraints) {
        _width = constraints.maxWidth;
        return ClipRect(
          child: AnimatedBuilder(
            animation: Listenable.merge([_dx, _full]),
            builder: (context, child) {
              final reveal = (-_dx.value).clamp(0.0, _width);
              final n = widget.actions.length;
              final f = Curves.easeOut.transform(_full.value);
              // 전체 스와이프 구간에 들어서면 나머지 액션이 f 에 맞춰 0 으로 접힌다.
              double widthOf(int i) => reveal / n * (1 - f);
              return Stack(
                children: [
                  // 액션: 드러난 너비를 나눠 갖고, 전체 스와이프 구간에선 첫 액션이 전부 차지한다.
                  Positioned(
                    top: 0,
                    bottom: 0,
                    right: 0,
                    width: reveal,
                    child: Row(
                      children: [
                        // 첫 액션은 남는 너비를 전부(Expanded) 가져가 반올림 오차로 넘치지 않는다.
                        for (var i = 0; i < widget.actions.length; i++)
                          if (i == 0)
                            Expanded(child: _button(i))
                          else
                            SizedBox(width: widthOf(i), child: _button(i)),
                      ],
                    ),
                  ),
                  Transform.translate(offset: Offset(_dx.value, 0), child: child),
                ],
              );
            },
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onHorizontalDragUpdate: _onUpdate,
              onHorizontalDragEnd: _onEnd,
              onTap: () {
                if (_dx.value != 0) close(); // 열린 행을 탭하면 닫힌다
              },
              excludeFromSemantics: true,
              child: ColoredBox(
                color: widget.backgroundColor ?? Theme.of(context).colorScheme.surface,
                child: widget.child,
              ),
            ),
          ),
        );
      }),
    );
  }
}

extension on SwipeActionRowState {
  Widget _button(int i) => _ActionButton(
        action: widget.actions[i],
        onTap: () {
          _run(widget.actions[i]);
          close();
        },
      );
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({required this.action, required this.onTap});

  final SwipeAction action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      excludeFromSemantics: true,
      child: ColoredBox(
        color: action.color,
        child: ClipRect(
          child: OverflowBox(
            maxWidth: double.infinity,
            alignment: Alignment.centerLeft,
            child: SizedBox(
              width: 76,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(action.icon, color: Colors.white, size: 22),
                  const SizedBox(height: 4),
                  Text(action.label,
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
