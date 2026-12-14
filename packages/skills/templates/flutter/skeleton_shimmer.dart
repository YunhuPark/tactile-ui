// Tactile · Skeleton Shimmer Loading (내용 모양을 닮은 로딩 자리)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 2·5 — 빙글빙글 스피너 대신, 곧 나타날 내용과 같은 모양의 자리에 빛이 흐른다.
// 화면 전체의 shimmer 가 한 줄기 빛으로 이어지도록 하나의 Shimmer 아래에 여러 SkeletonBox 를 둔다.
// 내용이 오면 자리를 크로스페이드로 바꾼다. 애니메이션 줄이기 설정이면 빛은 멈춘 채로 둔다.
//
// SkeletonSwitcher(
//   loading: items == null,
//   skeleton: const Shimmer(child: Column(children: [SkeletonBox(height: 120), SizedBox(height: 12), SkeletonText(lines: 3)])),
//   child: FeedList(items),
// )
import 'package:material_ui/material_ui.dart';

class Shimmer extends StatefulWidget {
  const Shimmer({
    super.key,
    required this.child,
    this.base = const Color(0xFFE9ECF1),
    this.highlight = const Color(0xFFF7F8FA),
    this.period = const Duration(milliseconds: 1400),
    this.semanticLabel = '불러오는 중',
  });

  final Widget child;
  final Color base;
  final Color highlight;

  /// 빛 한 줄기가 지나가는 시간.
  final Duration period;
  final String semanticLabel;

  @override
  State<Shimmer> createState() => _ShimmerState();
}

class _ShimmerState extends State<Shimmer> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: widget.period);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.stop();
      _c.value = 0.5;
    } else if (!_c.isAnimating) {
      _c.repeat();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: widget.semanticLabel,
      liveRegion: true,
      excludeSemantics: true,
      child: AnimatedBuilder(
        animation: _c,
        child: widget.child,
        builder: (context, child) {
          // 빛은 화면 왼쪽 밖(-1)에서 오른쪽 밖(+2)까지 비스듬히 흐른다.
          final t = -1.0 + 3.0 * _c.value;
          return ShaderMask(
            blendMode: BlendMode.srcATop,
            shaderCallback: (rect) => LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [widget.base, widget.highlight, widget.base],
              stops: [
                (t - 0.25).clamp(0.0, 1.0),
                t.clamp(0.0, 1.0),
                (t + 0.25).clamp(0.0, 1.0),
              ],
            ).createShader(rect),
            child: child,
          );
        },
      ),
    );
  }
}

/// 사각형 자리. Shimmer 아래에서 쓰면 빛이 흐른다.
class SkeletonBox extends StatelessWidget {
  const SkeletonBox({super.key, this.width, this.height = 16, this.radius = 10, this.circle = false});
  final double? width;
  final double height;
  final double radius;
  final bool circle;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: circle ? height : width,
      height: height,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: circle ? null : BorderRadius.circular(radius),
        shape: circle ? BoxShape.circle : BoxShape.rectangle,
      ),
    );
  }
}

/// 문단 자리. 마지막 줄은 짧게 끊어 진짜 글처럼 보이게 한다.
class SkeletonText extends StatelessWidget {
  const SkeletonText({super.key, this.lines = 3, this.lineHeight = 14, this.gap = 10, this.lastLineFactor = 0.6});
  final int lines;
  final double lineHeight;
  final double gap;
  final double lastLineFactor;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      final w = c.maxWidth.isFinite ? c.maxWidth : 240.0;
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < lines; i++) ...[
            if (i > 0) SizedBox(height: gap),
            SkeletonBox(width: i == lines - 1 && lines > 1 ? w * lastLineFactor : w, height: lineHeight, radius: lineHeight / 2),
          ],
        ],
      );
    });
  }
}

/// 로딩 자리 ↔ 실제 내용을 크로스페이드(+살짝 떠오름)로 바꾼다.
class SkeletonSwitcher extends StatelessWidget {
  const SkeletonSwitcher({
    super.key,
    required this.loading,
    required this.skeleton,
    required this.child,
    this.duration = const Duration(milliseconds: 320),
  });

  final bool loading;
  final Widget skeleton;
  final Widget child;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return AnimatedSwitcher(
      duration: reduce ? Duration.zero : duration,
      switchInCurve: Curves.easeOutCubic,
      switchOutCurve: Curves.easeIn,
      layoutBuilder: (current, previous) => Stack(
        alignment: Alignment.topCenter,
        children: [...previous, current ?? const SizedBox.shrink()],
      ),
      transitionBuilder: (child, animation) => FadeTransition(
        opacity: animation,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.02), end: Offset.zero).animate(animation),
          child: child,
        ),
      ),
      child: KeyedSubtree(key: ValueKey(loading), child: loading ? skeleton : child),
    );
  }
}
