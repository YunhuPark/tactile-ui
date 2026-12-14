// Tactile · Container Transform (버튼·검색창이 전체 화면으로 변신)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·2 — 뚝 끊기는 Navigator.push 대신, 누른 그 요소가 그대로 커지며 새 화면이 된다.
// 모서리는 둥근 → 각진, 내용은 중간에 크로스페이드. 닫으면 원래 자리로 되돌아간다. 열 때 lightImpact.
// 애니메이션 줄이기 설정이면 짧은 페이드로 대신한다.
//
// ContainerTransform(
//   closedBuilder: (context, open) => SearchBar(onTap: open),
//   openBuilder: (context, close) => SearchScreen(onBack: close),
// )
import 'dart:ui' show lerpDouble;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

typedef ContainerBuilder = Widget Function(BuildContext context, VoidCallback action);

class ContainerTransform extends StatefulWidget {
  const ContainerTransform({
    super.key,
    required this.closedBuilder,
    required this.openBuilder,
    this.closedColor = Colors.white,
    this.openColor,
    this.closedRadius = 16,
    this.closedElevation = 0,
    this.duration = const Duration(milliseconds: 420),
    this.tappable = true,
    this.semanticLabel,
  });

  /// 닫힌 모습. 두 번째 인자로 여는 함수를 받는다.
  final ContainerBuilder closedBuilder;

  /// 열린 화면. 두 번째 인자로 닫는 함수를 받는다.
  final ContainerBuilder openBuilder;
  final Color closedColor;

  /// 열린 화면 배경 (기본: scaffoldBackgroundColor).
  final Color? openColor;
  final double closedRadius;
  final double closedElevation;
  final Duration duration;

  /// true 면 닫힌 모습 전체가 탭 영역.
  final bool tappable;

  /// 스크린리더용 이름 (tappable 일 때).
  final String? semanticLabel;

  @override
  State<ContainerTransform> createState() => ContainerTransformState();
}

class ContainerTransformState extends State<ContainerTransform> {
  final _closedKey = GlobalKey();
  bool _hidden = false;

  /// 지금 열려 있는지.
  bool get isOpen => _hidden;

  Future<void> open() async {
    final box = _closedKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize || _hidden) return;
    HapticFeedback.lightImpact();
    final nav = Navigator.of(context);
    final navBox = nav.context.findRenderObject() as RenderBox;
    final rect = box.localToGlobal(Offset.zero, ancestor: navBox) & box.size;
    setState(() => _hidden = true);
    await nav.push(_TransformRoute(
      closedRect: rect,
      closedRadius: widget.closedRadius,
      closedColor: widget.closedColor,
      openColor: widget.openColor ?? Theme.of(context).scaffoldBackgroundColor,
      duration: widget.duration,
      closed: (context) => widget.closedBuilder(context, () {}),
      open: widget.openBuilder,
    ));
    if (mounted) setState(() => _hidden = false);
  }

  @override
  Widget build(BuildContext context) {
    Widget closed = Material(
      key: _closedKey,
      color: widget.closedColor,
      elevation: widget.closedElevation,
      borderRadius: BorderRadius.circular(widget.closedRadius),
      clipBehavior: Clip.antiAlias,
      child: widget.tappable
          ? InkWell(onTap: open, child: widget.closedBuilder(context, open))
          : widget.closedBuilder(context, open),
    );
    if (widget.tappable && widget.semanticLabel != null) {
      closed = Semantics(button: true, label: widget.semanticLabel, onTap: open, excludeSemantics: true, child: closed);
    }
    // 열린 동안 원래 자리는 비워 두어 "그 요소가 날아갔다"는 연속성을 만든다.
    return Opacity(opacity: _hidden ? 0 : 1, child: closed);
  }
}

class _TransformRoute extends PageRoute<void> {
  _TransformRoute({
    required this.closedRect,
    required this.closedRadius,
    required this.closedColor,
    required this.openColor,
    required this.duration,
    required this.closed,
    required this.open,
  });

  final Rect closedRect;
  final double closedRadius;
  final Color closedColor;
  final Color openColor;
  final Duration duration;
  final WidgetBuilder closed;
  final ContainerBuilder open;

  @override
  Color? get barrierColor => null;
  @override
  String? get barrierLabel => null;
  @override
  bool get opaque => false;
  @override
  bool get maintainState => true;
  @override
  Duration get transitionDuration => duration;
  @override
  Duration get reverseTransitionDuration => duration * 0.85;

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) {
    return open(context, () => Navigator.of(context).maybePop());
  }

  @override
  Widget buildTransitions(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
    if (MediaQuery.disableAnimationsOf(context)) {
      return FadeTransition(opacity: animation, child: ColoredBox(color: openColor, child: child));
    }
    return LayoutBuilder(builder: (context, c) {
      final full = Offset.zero & c.biggest;
      return AnimatedBuilder(
        animation: animation,
        builder: (context, _) {
          // 커질 때는 빠르게 출발해 부드럽게 멈추고, 줄어들 때는 그 반대.
          final curve = animation.status == AnimationStatus.reverse ? Curves.fastOutSlowIn.flipped : Curves.fastOutSlowIn;
          final t = curve.transform(animation.value);
          final rect = Rect.lerp(closedRect, full, t)!;
          final radius = lerpDouble(closedRadius, 0, t)!;
          // 닫힌 내용은 앞 30% 동안 사라지고, 열린 내용은 20%~60% 사이에 나타난다.
          final closedOpacity = (1 - animation.value / 0.3).clamp(0.0, 1.0);
          final openOpacity = ((animation.value - 0.2) / 0.4).clamp(0.0, 1.0);
          return Stack(
            children: [
              Positioned.fill(child: IgnorePointer(child: ColoredBox(color: Colors.black.withValues(alpha: 0.12 * t)))),
              Positioned.fromRect(
                rect: rect,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(radius),
                  child: ColoredBox(
                    color: Color.lerp(closedColor, openColor, t)!,
                    child: Stack(
                      children: [
                        // 열린 화면은 처음부터 전체 크기로 배치하고 잘라서 보여 준다(레이아웃이 매 프레임 바뀌지 않도록).
                        Positioned(
                          left: -rect.left,
                          top: -rect.top,
                          width: full.width,
                          height: full.height,
                          child: Opacity(opacity: openOpacity, child: child),
                        ),
                        if (closedOpacity > 0)
                          Positioned(
                            left: 0,
                            top: 0,
                            width: closedRect.width,
                            height: closedRect.height,
                            child: IgnorePointer(child: Opacity(opacity: closedOpacity, child: closed(context))),
                          ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      );
    });
  }
}
