// Tactile · Collapsing Sliver Header + Skeleton Shimmer
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 큰 타이틀이 스크롤에 따라 상단 내비게이션 바 타이틀로 축소·고정된다.
// 규칙 5 — 로딩은 콘텐츠 모양의 Skeleton 으로.
//
// CustomScrollView(slivers: [
//   const CollapsingSliverHeader(title: '내 자산', subtitle: '하늘뱅크 통장'),
//   SliverList(...),
// ])
import 'dart:ui' show lerpDouble;

import 'package:material_ui/material_ui.dart';

class CollapsingSliverHeader extends StatelessWidget {
  const CollapsingSliverHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.trailing,
    this.expandedHeight = 120,
    this.backgroundColor,
  });

  final String title;
  final String? subtitle;
  final Widget? trailing;
  final double expandedHeight;
  final Color? backgroundColor;

  @override
  Widget build(BuildContext context) {
    return SliverPersistentHeader(
      pinned: true,
      delegate: _HeaderDelegate(
        title: title,
        subtitle: subtitle,
        trailing: trailing,
        topPadding: MediaQuery.paddingOf(context).top,
        expandedHeight: expandedHeight,
        backgroundColor: backgroundColor ?? Theme.of(context).colorScheme.surface,
      ),
    );
  }
}

/// 접힌 상단 바 높이
const _collapsedHeight = 52.0;

class _HeaderDelegate extends SliverPersistentHeaderDelegate {
  _HeaderDelegate({
    required this.title,
    required this.subtitle,
    required this.trailing,
    required this.topPadding,
    required this.expandedHeight,
    required this.backgroundColor,
  });

  final String title;
  final String? subtitle;
  final Widget? trailing;
  final double topPadding;
  final double expandedHeight;
  final Color backgroundColor;

  @override
  double get maxExtent => topPadding + expandedHeight;

  @override
  double get minExtent => topPadding + _collapsedHeight;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    final t = (shrinkOffset / (maxExtent - minExtent)).clamp(0.0, 1.0);
    final theme = Theme.of(context);
    final onBg = theme.colorScheme.onSurface;

    return Material(
      color: backgroundColor,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Padding(
            padding: EdgeInsets.only(top: topPadding),
            child: Stack(
              children: [
                Align(
                  alignment: Alignment.lerp(Alignment.bottomLeft, Alignment.center, t)!,
                  child: Padding(
                    padding: EdgeInsets.lerp(
                        const EdgeInsets.fromLTRB(20, 0, 20, 12), EdgeInsets.zero, t)!,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (subtitle != null)
                          ClipRect(
                            child: Align(
                              alignment: Alignment.topLeft,
                              heightFactor: 1 - t,
                              child: Opacity(
                                opacity: (1 - t / 0.45).clamp(0.0, 1.0),
                                child: Padding(
                                  padding: const EdgeInsets.only(bottom: 2),
                                  child: Text(
                                    subtitle!,
                                    style: TextStyle(fontSize: 14, height: 1.5, color: onBg.withValues(alpha: 0.5)),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        Text(
                          title,
                          style: TextStyle(
                            fontSize: lerpDouble(30, 17, t),
                            fontWeight: FontWeight.w700,
                            letterSpacing: lerpDouble(-0.6, -0.34, t),
                            height: 1.25,
                            color: onBg,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                if (trailing != null)
                  Positioned(
                    right: 8,
                    top: 0,
                    height: _collapsedHeight,
                    child: Center(child: trailing),
                  ),
              ],
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            height: 1,
            child: ColoredBox(color: onBg.withValues(alpha: 0.1 * t)),
          ),
        ],
      ),
    );
  }

  @override
  bool shouldRebuild(covariant _HeaderDelegate old) =>
      old.title != title ||
      old.subtitle != subtitle ||
      old.trailing != trailing ||
      old.topPadding != topPadding ||
      old.expandedHeight != expandedHeight ||
      old.backgroundColor != backgroundColor;
}

/// 콘텐츠 모양을 흉내 내는 시머 플레이스홀더.
class Skeleton extends StatefulWidget {
  const Skeleton({super.key, this.width, this.height = 16, this.radius = 8});

  final double? width;
  final double height;
  final double radius;

  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton> with SingleTickerProviderStateMixin {
  // 연속 루프라 선형 진행이 허용되는 예외.
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.stop();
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
    final on = Theme.of(context).colorScheme.onSurface;
    final base = on.withValues(alpha: 0.07);
    final hi = on.withValues(alpha: 0.15);
    return AnimatedBuilder(
      animation: _c,
      builder: (context, _) {
        final x = -2.0 + 4.0 * _c.value;
        return Container(
          width: widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(widget.radius),
            gradient: LinearGradient(
              begin: Alignment(x - 1, 0),
              end: Alignment(x + 1, 0),
              colors: [base, hi, base],
              stops: const [0.3, 0.5, 0.7],
            ),
          ),
        );
      },
    );
  }
}
