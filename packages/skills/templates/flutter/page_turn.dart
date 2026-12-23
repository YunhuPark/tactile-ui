// Tactile · Page Turn (책장 넘기기)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 오른쪽을 누르거나 왼쪽으로 밀면 왼쪽 모서리를 축으로 종이가 원근을 준 채 넘어가고,
// 왼쪽을 누르거나 오른쪽으로 밀면 앞 장이 돌아온다. 넘길 때마다 selectionClick.
// 첫·마지막 장에서 더 넘기면 살짝 버티다 돌아온다(lightImpact). 동작 줄이기면 넘기지 않고 장만 바뀐다.
// 스크린리더는 위·아래로 쓸어 장을 넘긴다.
//
// PageTurn(pages: chapters, semanticLabel: '아침 산책', onPage: (i) => save(i))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class PageTurn extends StatefulWidget {
  const PageTurn({
    super.key,
    required this.pages,
    this.semanticLabel = '책',
    this.height = 300,
    this.initialPage = 0,
    this.onPage,
    this.style,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final List<String> pages;
  final String semanticLabel;
  final double height;
  final int initialPage;
  final ValueChanged<int>? onPage;
  final TextStyle? style;
  final SpringDescription spring;

  @override
  State<PageTurn> createState() => _PageTurnState();
}

class _PageTurnState extends State<PageTurn> with TickerProviderStateMixin {
  late int _i = widget.initialPage;
  int? _from; // 넘어가는 중인 장
  int _dir = 1;
  late final AnimationController _c = AnimationController.unbounded(vsync: this, value: 1);
  late final AnimationController _nudge = AnimationController(vsync: this, duration: const Duration(milliseconds: 350));

  void _turn(int d) {
    final n = _i + d;
    if (n < 0 || n >= widget.pages.length) {
      HapticFeedback.lightImpact();
      _dir = d;
      if (!MediaQuery.disableAnimationsOf(context)) _nudge.forward(from: 0);
      return;
    }
    HapticFeedback.selectionClick();
    setState(() {
      _from = _i;
      _i = n;
      _dir = d;
    });
    widget.onPage?.call(n);
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
      _from = null;
      return;
    }
    _c.value = 0;
    _c.animateWith(SpringSimulation(widget.spring, 0, 1, 0)).whenCompleteOrCancel(() {
      if (mounted) setState(() => _from = null);
    });
  }

  @override
  void dispose() {
    _c.dispose();
    _nudge.dispose();
    super.dispose();
  }

  Widget _page(int i) => Container(
        decoration: BoxDecoration(
          color: const Color(0xFFFFFDF7),
          borderRadius: const BorderRadius.horizontal(left: Radius.circular(6), right: Radius.circular(18)),
          boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.12), blurRadius: 20, offset: const Offset(0, 8))],
        ),
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 36),
        child: Stack(
          clipBehavior: Clip.none,
          fit: StackFit.expand,
          children: [
            Text(widget.pages[i], style: const TextStyle(fontSize: 16, height: 1.85, color: Color(0xFF2B2B2B)).merge(widget.style)),
            Positioned(
              left: 0,
              right: 0,
              bottom: -24,
              child: Text(
                '${i + 1} / ${widget.pages.length}',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.black.withValues(alpha: 0.4)),
              ),
            ),
          ],
        ),
      );

  /// 왼쪽 모서리를 축으로 돌린 장. angle 이 90도를 넘으면 뒷면이라 그리지 않는다.
  Widget _turning(int i, double angle) {
    if (angle.abs() >= math.pi / 2) return const SizedBox.shrink();
    return Transform(
      alignment: Alignment.centerLeft,
      transform: Matrix4.identity()
        ..setEntry(3, 2, 0.0009)
        ..rotateY(angle),
      child: _page(i),
    );
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.pages.length;
    return Semantics(
      container: true,
      label: '${widget.semanticLabel}, ${_i + 1}/$n쪽',
      value: widget.pages[_i],
      increasedValue: _i + 1 < n ? '${_i + 2}쪽' : null,
      decreasedValue: _i > 0 ? '$_i쪽' : null,
      onIncrease: _i + 1 < n ? () => _turn(1) : null,
      onDecrease: _i > 0 ? () => _turn(-1) : null,
      child: ExcludeSemantics(
        child: LayoutBuilder(
          builder: (context, box) => GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTapUp: (d) {
              if (d.localPosition.dx > box.maxWidth * 2 / 3) _turn(1);
              if (d.localPosition.dx < box.maxWidth / 4) _turn(-1);
            },
            onHorizontalDragEnd: (d) {
              final v = d.primaryVelocity ?? 0;
              if (v < -200) _turn(1);
              if (v > 200) _turn(-1);
            },
            child: SizedBox(
              height: widget.height,
              child: AnimatedBuilder(
                animation: Listenable.merge([_c, _nudge]),
                builder: (context, _) {
                  final t = _c.value;
                  const flat = 1.75; // 약 100도: 다 넘어간 각도
                  final shake = math.sin(_nudge.value * math.pi) * 10 * -_dir;
                  final from = _from;
                  return Transform.translate(
                    offset: Offset(shake, 0),
                    child: Stack(
                      fit: StackFit.expand,
                      children: from == null
                          ? [_page(_i)]
                          : _dir > 0
                              // 앞으로: 새 장이 아래, 지금 장이 넘어간다
                              ? [_page(_i), _turning(from, -flat * t)]
                              // 뒤로: 지금 장이 아래, 앞 장이 되돌아온다
                              : [_page(from), _turning(_i, -flat * (1 - t))],
                    ),
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
