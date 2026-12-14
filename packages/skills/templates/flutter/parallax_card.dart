// Tactile · Parallax Card Stack (스크롤 시차로 깊이가 생기는 카드)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 4 — 목록을 스크롤하면 카드 속 배경은 느리게, 글자는 살짝 반대로 움직여 입체감이 생긴다.
// 다시 그리기(rebuild) 없이 Flow 의 paint 단계에서만 움직이므로 긴 목록에서도 가볍다.
// 애니메이션 줄이기 설정이면 시차를 끈다. 스크롤 가능한 위젯(ListView 등) 안에서 쓴다.
//
// ListView(children: [
//   for (final p in places)
//     ParallaxCard(height: 220, background: Image.network(p.photo, fit: BoxFit.cover), child: PlaceCaption(p)),
// ])
import 'package:material_ui/material_ui.dart';

class ParallaxCard extends StatelessWidget {
  const ParallaxCard({
    super.key,
    required this.background,
    required this.child,
    this.height = 220,
    this.depth = 0.25,
    this.radius = 24,
    this.margin = const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
    this.onTap,
  });

  /// 느리게 움직이는 뒷 배경 (보통 사진).
  final Widget background;

  /// 앞 내용 (제목 등). 배경과 살짝 반대로 움직인다.
  final Widget child;
  final double height;

  /// 시차 강도. 배경은 카드 높이 × depth 만큼 위아래로 더 그려 두고 그 안에서 움직인다.
  final double depth;
  final double radius;
  final EdgeInsets margin;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    final scrollable = Scrollable.maybeOf(context);
    return Padding(
      padding: margin,
      child: SizedBox(
        height: height,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(radius),
          child: Material(
            type: MaterialType.transparency,
            child: InkWell(
              onTap: onTap,
              child: reduce || scrollable == null
                  ? Stack(fit: StackFit.expand, children: [background, child])
                  : _ParallaxLayers(scrollable: scrollable, depth: depth, background: background, foreground: child),
            ),
          ),
        ),
      ),
    );
  }
}

class _ParallaxLayers extends StatelessWidget {
  const _ParallaxLayers({required this.scrollable, required this.depth, required this.background, required this.foreground});
  final ScrollableState scrollable;
  final double depth;
  final Widget background;
  final Widget foreground;

  @override
  Widget build(BuildContext context) {
    return Flow(
      delegate: _ParallaxDelegate(scrollable: scrollable, cardContext: context, depth: depth),
      children: [
        background,
        foreground,
      ],
    );
  }
}

class _ParallaxDelegate extends FlowDelegate {
  _ParallaxDelegate({required this.scrollable, required this.cardContext, required this.depth})
      : super(repaint: scrollable.position);

  final ScrollableState scrollable;
  final BuildContext cardContext;
  final double depth;

  @override
  BoxConstraints getConstraintsForChild(int i, BoxConstraints constraints) {
    // 배경은 위아래로 여유를 두고 크게, 앞 내용은 카드 크기 그대로.
    if (i == 0) return BoxConstraints.tight(Size(constraints.maxWidth, constraints.maxHeight * (1 + 2 * depth)));
    return BoxConstraints.tight(constraints.biggest);
  }

  @override
  void paintChildren(FlowPaintingContext context) {
    final viewport = scrollable.context.findRenderObject() as RenderBox?;
    final card = cardContext.findRenderObject() as RenderBox?;
    final size = context.size;
    var f = 0.0;
    if (viewport != null && card != null && card.attached && viewport.attached) {
      // 카드 가운데가 화면 위쪽 끝(-1) ~ 가운데(0) ~ 아래쪽 끝(+1) 어디에 있는지.
      final y = card.localToGlobal(size.center(Offset.zero), ancestor: viewport).dy;
      f = ((y / viewport.size.height) * 2 - 1).clamp(-1.0, 1.0);
    }
    final extra = size.height * depth;
    // 카드가 화면 아래쪽에 있을 땐 배경의 아랫부분, 위로 올라갈수록 윗부분을 보여 준다
    // → 배경이 카드(스크롤)보다 느리게 움직이는 것처럼 보인다.
    context.paintChild(0, transform: Matrix4.translationValues(0, -extra - f * extra, 0));
    context.paintChild(1, transform: Matrix4.translationValues(0, f * extra * 0.25, 0));
  }

  @override
  bool shouldRepaint(_ParallaxDelegate oldDelegate) =>
      scrollable != oldDelegate.scrollable || cardContext != oldDelegate.cardContext || depth != oldDelegate.depth;
}
