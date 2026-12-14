// Tactile · Shared Element (Hero) Card Transition
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 리스트 카드를 탭하면 눌림 스케일 + lightImpact 후, 상세 화면 헤더로 끊김 없이 확장된다.
//
// 목록:  HeroCard(tag: 'tx-${tx.id}', onTap: () => Navigator.of(context).push(
//          TactilePageRoute(builder: (_) => DetailPage(tx))), child: TxTile(tx))
// 상세:  HeroSurface(tag: 'tx-${tx.id}', radius: 0, child: TxHeader(tx))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

/// Hero 비행 시간을 늘리고 복귀는 짧게. iOS 엣지 스와이프 뒤로가기는 그대로 유지된다.
class TactilePageRoute<T> extends MaterialPageRoute<T> {
  TactilePageRoute({required super.builder, super.settings});

  @override
  Duration get transitionDuration => const Duration(milliseconds: 420);

  @override
  Duration get reverseTransitionDuration => const Duration(milliseconds: 320);
}

/// 눌림 깊이감(0.97) + 가벼운 햅틱.
class TactilePressable extends StatefulWidget {
  const TactilePressable({super.key, required this.child, this.onTap, this.pressedScale = 0.97});

  final Widget child;
  final VoidCallback? onTap;
  final double pressedScale;

  @override
  State<TactilePressable> createState() => _TactilePressableState();
}

class _TactilePressableState extends State<TactilePressable> {
  bool _down = false;

  void _set(bool v) {
    if (_down != v) setState(() => _down = v);
  }

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: enabled ? (_) => _set(true) : null,
      onTapUp: enabled ? (_) => _set(false) : null,
      onTapCancel: enabled ? () => _set(false) : null,
      onTap: enabled
          ? () {
              HapticFeedback.lightImpact();
              widget.onTap!();
            }
          : null,
      child: AnimatedScale(
        scale: _down ? widget.pressedScale : 1,
        duration: Duration(milliseconds: _down ? 90 : 220),
        curve: _down ? Curves.easeOut : Curves.easeOutBack,
        child: widget.child,
      ),
    );
  }
}

RectTween _arcTween(Rect? begin, Rect? end) => MaterialRectCenterArcTween(begin: begin, end: end);

/// 목록 쪽 카드.
class HeroCard extends StatelessWidget {
  const HeroCard({
    super.key,
    required this.tag,
    required this.child,
    this.onTap,
    this.color,
    this.radius = 20,
  });

  final Object tag;
  final Widget child;
  final VoidCallback? onTap;
  final Color? color;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return TactilePressable(
      onTap: onTap,
      child: HeroSurface(tag: tag, color: color, radius: radius, child: child),
    );
  }
}

/// 상세 쪽 헤더(또는 카드 표면). 같은 tag 를 쓴다.
class HeroSurface extends StatelessWidget {
  const HeroSurface({
    super.key,
    required this.tag,
    required this.child,
    this.color,
    this.radius = 20,
  });

  final Object tag;
  final Widget child;
  final Color? color;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Hero(
      tag: tag,
      createRectTween: _arcTween,
      child: Material(
        color: color ?? Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(radius),
        clipBehavior: Clip.antiAlias,
        child: child,
      ),
    );
  }
}
