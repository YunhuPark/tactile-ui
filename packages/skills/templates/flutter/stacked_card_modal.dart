// Tactile · Stacked Card Sheet Modal (뒤 화면이 물러나는 카드형 모달)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 2·3·4 — 모달이 스프링으로 올라오는 동안 뒤 화면은 살짝 작아지며 모서리가 둥글어진다.
// 아래로 끌면 손가락을 따라 내려가고(뒤 화면도 함께 돌아옴), 놓을 때 속도·거리로 닫을지 정한다.
// 열 때 lightImpact, 닫힘 임계점에서 mediumImpact. 스크린리더는 손잡이의 '닫기' 버튼으로 닫는다.
//
// 뒤 화면 효과를 쓰려면 물러날 페이지를 감싼다 (Navigator 전체가 아니라 페이지 — 모달까지 작아지지 않게):
// MaterialApp(home: StackedCardScope(child: HomePage()))
// showStackedCardModal(context: context, builder: (context) => const EditProfile());
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

/// 뒤 화면을 감싸 모달이 열린 정도(0..1)에 맞춰 물러나게 한다.
class StackedCardScope extends StatefulWidget {
  const StackedCardScope({super.key, required this.child, this.radius = 12, this.backdrop = Colors.black});
  final Widget child;
  final double radius;
  final Color backdrop;

  static _Progress? _of(BuildContext context) =>
      context.getInheritedWidgetOfExactType<_ScopeData>()?.progress;

  @override
  State<StackedCardScope> createState() => _StackedCardScopeState();
}

// 페이지가 먼저 사라진 뒤 라우트가 정리될 수 있어, 정리된 뒤에는 값을 무시한다.
class _Progress extends ValueNotifier<double> {
  _Progress() : super(0);
  bool _alive = true;

  void set(double v) {
    if (_alive) value = v;
  }

  @override
  void dispose() {
    _alive = false;
    super.dispose();
  }
}

class _StackedCardScopeState extends State<StackedCardScope> {
  final _progress = _Progress();

  @override
  void dispose() {
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    return _ScopeData(
      progress: _progress,
      child: ColoredBox(
        color: widget.backdrop,
        child: ValueListenableBuilder<double>(
          valueListenable: _progress,
          child: widget.child,
          builder: (context, v, child) {
            // 닫혀 있을 때도 같은 틀을 지킨다. 틀이 바뀌면 뒤 화면이 새로 만들어져 입력·스크롤이 사라진다.
            final t = math.max(0.0, v);
            return Transform.translate(
              offset: Offset(0, (top * 0.5) * t),
              child: Transform.scale(
                scale: 1 - 0.07 * t,
                alignment: Alignment.topCenter,
                child: ClipRRect(
                  clipBehavior: t == 0 ? Clip.none : Clip.antiAlias,
                  borderRadius: BorderRadius.circular(widget.radius * t),
                  child: child,
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _ScopeData extends InheritedWidget {
  const _ScopeData({required this.progress, required super.child});
  final _Progress progress;
  @override
  bool updateShouldNotify(_ScopeData oldWidget) => progress != oldWidget.progress;
}

/// 카드형 모달을 연다. 닫힐 때 pop 값이 돌아온다.
Future<T?> showStackedCardModal<T>({
  required BuildContext context,
  required WidgetBuilder builder,
  String closeLabel = '닫기',
  SpringDescription spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
}) {
  return Navigator.of(context).push<T>(_StackedCardRoute<T>(
    builder: builder,
    closeLabel: closeLabel,
    spring: spring,
    scope: StackedCardScope._of(context),
  ));
}

class _StackedCardRoute<T> extends PopupRoute<T> {
  _StackedCardRoute({required this.builder, required this.spring, this.closeLabel = '닫기', this.scope});

  final WidgetBuilder builder;
  final SpringDescription spring;
  final String closeLabel;
  final _Progress? scope;
  bool _reduce = false;

  @override
  Color? get barrierColor => Colors.black38;
  @override
  bool get barrierDismissible => true;
  @override
  String? get barrierLabel => closeLabel;
  @override
  Duration get transitionDuration => const Duration(milliseconds: 420);

  /// 끌어서 닫기에서 직접 움직이는 진행 컨트롤러.
  AnimationController get _drag => controller!;

  void _sync() => scope?.set(animation!.value);

  @override
  void install() {
    super.install();
    animation!.addListener(_sync);
  }

  @override
  TickerFuture didPush() {
    final future = super.didPush();
    HapticFeedback.lightImpact();
    _reduce = navigator != null && MediaQuery.maybeDisableAnimationsOf(navigator!.context) == true;
    if (_reduce) {
      controller!.value = 1;
    } else {
      // 기본 직선 진행 대신 스프링으로 올라온다.
      controller!.animateWith(SpringSimulation(spring, controller!.value, 1, 0));
    }
    return future;
  }

  double _popVelocity = 0;

  @override
  bool didPop(T? result) {
    final popped = super.didPop(result);
    if (_reduce) {
      controller!.value = 0;
    } else {
      controller!.animateBackWith(SpringSimulation(spring, controller!.value, 0, _popVelocity));
    }
    return popped;
  }

  @override
  void dispose() {
    animation?.removeListener(_sync);
    scope?.set(0);
    super.dispose();
  }

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) {
    return _Sheet(route: this, child: builder(context));
  }

  @override
  Widget buildTransitions(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
    return AnimatedBuilder(
      animation: animation,
      child: child,
      builder: (context, child) => FractionalTranslation(translation: Offset(0, 1 - animation.value), child: child),
    );
  }
}

class _Sheet extends StatefulWidget {
  const _Sheet({required this.route, required this.child});
  final _StackedCardRoute route;
  final Widget child;

  @override
  State<_Sheet> createState() => _SheetState();
}

class _SheetState extends State<_Sheet> {
  bool _armed = false;

  AnimationController get _c => widget.route._drag;

  double get _height => context.size?.height ?? 600;

  void _onUpdate(DragUpdateDetails d) {
    _c.value = (_c.value - d.delta.dy / _height).clamp(0.0, 1.0);
    final armed = _c.value < 0.7;
    if (armed && !_armed) HapticFeedback.mediumImpact();
    _armed = armed;
  }

  void _onEnd(DragEndDetails d) {
    final v = d.velocity.pixelsPerSecond.dy;
    _armed = false;
    if (v > 700 || (_c.value < 0.7 && v > -300)) {
      widget.route._popVelocity = -v / _height;
      Navigator.of(context).pop();
    } else {
      _c.animateWith(SpringSimulation(widget.route.spring, _c.value, 1, -v / _height));
    }
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    return Padding(
      padding: EdgeInsets.only(top: top + 10),
      child: Material(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          children: [
            // 손잡이 줄: 끌어서 닫기 + 스크린리더 '닫기' 버튼
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onVerticalDragUpdate: _onUpdate,
              onVerticalDragEnd: _onEnd,
              child: Semantics(
                button: true,
                label: widget.route.closeLabel,
                onTap: () => Navigator.of(context).pop(),
                excludeSemantics: true,
                child: SizedBox(
                  height: 28,
                  width: double.infinity,
                  child: Center(
                    child: Container(
                      width: 36,
                      height: 5,
                      decoration: BoxDecoration(color: const Color(0x33000000), borderRadius: BorderRadius.circular(3)),
                    ),
                  ),
                ),
              ),
            ),
            Expanded(child: widget.child),
          ],
        ),
      ),
    );
  }
}
