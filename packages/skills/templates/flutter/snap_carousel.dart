// Tactile · Snap Carousel (옆으로 넘기는 사진)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 다음 장이 살짝 보여 더 있다는 걸 알 수 있고, 한 장씩 스프링으로 걸리며 selectionClick.
// 아래 점은 손가락을 따라 늘어났다 줄어든다. 스크린리더는 '늘리기/줄이기' 동작으로 넘긴다.
//
// SnapCarousel(height: 180, itemCount: photos.length, itemBuilder: (context, i) => Image.network(photos[i], fit: BoxFit.cover))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class SnapCarousel extends StatefulWidget {
  const SnapCarousel({
    super.key,
    required this.itemCount,
    required this.itemBuilder,
    this.height = 200,
    this.viewportFraction = 0.88,
    this.spacing = 10,
    this.borderRadius = 24,
    this.color,
    this.onChanged,
    this.semanticLabel = '사진',
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final int itemCount;
  final IndexedWidgetBuilder itemBuilder;
  final double height;

  /// 한 장이 차지하는 너비 비율. 1 보다 작아야 다음 장이 보인다.
  final double viewportFraction;
  final double spacing;
  final double borderRadius;

  /// 지금 보는 장의 점 색.
  final Color? color;
  final ValueChanged<int>? onChanged;
  final String semanticLabel;
  final SpringDescription spring;

  @override
  State<SnapCarousel> createState() => SnapCarouselState();
}

class SnapCarouselState extends State<SnapCarousel> {
  late final PageController _pages = PageController(viewportFraction: widget.viewportFraction);
  int _index = 0;

  int get index => _index;

  double get _page => _pages.hasClients && _pages.position.haveDimensions ? _pages.page ?? 0 : _index.toDouble();

  void _go(int i) {
    if (i < 0 || i >= widget.itemCount) return;
    if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(i);
    } else {
      _pages.animateToPage(i, duration: const Duration(milliseconds: 320), curve: Curves.easeOutCubic);
    }
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  Widget _slide(BuildContext context, int i) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return AnimatedBuilder(
      animation: _pages,
      builder: (context, child) {
        // 가운데에서 멀어질수록 조금 작아진다.
        final far = reduce ? 0.0 : (_page - i).abs().clamp(0.0, 1.0);
        return Transform.scale(scale: 1 - far * 0.06, child: child);
      },
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: widget.spacing / 2),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(widget.borderRadius),
          child: widget.itemBuilder(context, i),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final last = widget.itemCount - 1;
    String say(int i) => '${i + 1} / ${widget.itemCount}';
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Semantics(
          container: true,
          label: widget.semanticLabel,
          value: say(_index),
          increasedValue: _index < last ? say(_index + 1) : null,
          decreasedValue: _index > 0 ? say(_index - 1) : null,
          onIncrease: _index < last ? () => _go(_index + 1) : null,
          onDecrease: _index > 0 ? () => _go(_index - 1) : null,
          child: SizedBox(
            height: widget.height,
            child: PageView.builder(
              controller: _pages,
              physics: _SpringPagePhysics(widget.spring),
              itemCount: widget.itemCount,
              onPageChanged: (i) {
                HapticFeedback.selectionClick();
                setState(() => _index = i);
                widget.onChanged?.call(i);
              },
              itemBuilder: _slide,
            ),
          ),
        ),
        const SizedBox(height: 12),
        ExcludeSemantics(
          child: AnimatedBuilder(
            animation: _pages,
            builder: (context, _) => Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < widget.itemCount; i++)
                  _Dot(
                    near: 1 - (_page - i).abs().clamp(0.0, 1.0),
                    active: widget.color ?? scheme.primary,
                    rest: scheme.onSurface.withValues(alpha: 0.16),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// near: 1 이면 지금 보는 장, 0 이면 먼 장.
class _Dot extends StatelessWidget {
  const _Dot({required this.near, required this.active, required this.rest});

  final double near;
  final Color active;
  final Color rest;

  @override
  Widget build(BuildContext context) => Container(
        width: 6 + 14 * near,
        height: 6,
        margin: const EdgeInsets.symmetric(horizontal: 3),
        decoration: BoxDecoration(color: Color.lerp(rest, active, near), borderRadius: BorderRadius.circular(3)),
      );
}

/// 한 장씩 걸리되, 걸리는 힘을 브랜드 스프링으로 바꾼다.
class _SpringPagePhysics extends PageScrollPhysics {
  const _SpringPagePhysics(this._spring, {super.parent});

  final SpringDescription _spring;

  @override
  _SpringPagePhysics applyTo(ScrollPhysics? ancestor) => _SpringPagePhysics(_spring, parent: buildParent(ancestor));

  @override
  SpringDescription get spring => _spring;
}
