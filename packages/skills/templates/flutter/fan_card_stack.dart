// Tactile · Fan Card Stack (부채꼴로 펼쳐서 고르는 카드 스택)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4·6 — 겹쳐 쌓인 카드를 탭하면 카드마다 시차를 둔 스프링으로
// 부채꼴로 벌어지고, 하나를 고르면 선택 카드가 앞으로 오며 다시 접힌다.
// 펼침·접힘은 lightImpact, 선택은 selectionClick + 콜백으로 두 가지 신호를 준다(R6).
// 스와이프로 넘기는 Physics Card Deck 과 달리 "펼쳐서 고르기" 전용이다.
//
// FanCardStack<String>(items: cards, selected: picked, labelOf: (c) => c,
//   builder: (c, card) => MyCard(card), onSelect: (i) => setState(() => picked = i))
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

class FanCardStack<T> extends StatefulWidget {
  const FanCardStack({
    super.key,
    required this.items,
    required this.builder,
    required this.labelOf,
    required this.onSelect,
    this.selected = 0,
    this.cardWidth = 220,
    this.cardHeight = 300,
    this.maxSpreadDegrees = 56,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(items.length >= 2, 'items 는 두 장 이상이어야 합니다');

  final List<T> items;
  final Widget Function(BuildContext context, T item) builder;

  /// 스크린리더가 읽을 카드 이름.
  final String Function(T item) labelOf;

  /// 펼친 상태에서 카드를 골랐을 때만 불린다. 접기만 하면 불리지 않는다.
  final ValueChanged<int> onSelect;

  /// 접힌 상태에서 맨 앞에 오는 카드 번호.
  final int selected;
  final double cardWidth;
  final double cardHeight;

  /// 부채꼴 전체 각도 상한(도). 카드가 많아도 이 이상 벌어지지 않는다.
  final double maxSpreadDegrees;
  final SpringDescription spring;

  @override
  State<FanCardStack<T>> createState() => _FanCardStackState<T>();
}

class _FanCardStackState<T> extends State<FanCardStack<T>> with TickerProviderStateMixin {
  bool _expanded = false;

  // 카드마다 0(접힘)~1(펼침) 스프링. 중심에서 먼 카드일수록 느슨하게 걸어
  // 바깥 카드가 늦게 따라오는 시차를 만든다.
  late List<AnimationController> _t = _makeControllers();

  List<AnimationController> _makeControllers() => [
        for (var i = 0; i < widget.items.length; i++) AnimationController.unbounded(vsync: this),
      ];

  @override
  void didUpdateWidget(FanCardStack<T> oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.items.length != widget.items.length) {
      for (final c in _t) {
        c.dispose();
      }
      _t = _makeControllers();
      for (final c in _t) {
        c.value = _expanded ? 1 : 0;
      }
    }
  }

  @override
  void dispose() {
    for (final c in _t) {
      c.dispose();
    }
    super.dispose();
  }

  bool get _reduce => MediaQuery.disableAnimationsOf(context);

  void _drive(bool expanded) {
    final target = expanded ? 1.0 : 0.0;
    final center = (widget.items.length - 1) / 2;
    for (var i = 0; i < _t.length; i++) {
      if (_reduce) {
        _t[i].value = target;
        continue;
      }
      final dist = (i - center).abs();
      final stiffness = widget.spring.stiffness * (1 - 0.09 * dist).clamp(0.5, 1.0);
      _t[i].animateWith(SpringSimulation(
        SpringDescription(mass: widget.spring.mass, stiffness: stiffness, damping: widget.spring.damping),
        _t[i].value,
        target,
        _t[i].velocity,
      ));
    }
  }

  void _expand() {
    if (_expanded) return;
    HapticFeedback.lightImpact();
    setState(() => _expanded = true);
    _drive(true);
    SemanticsService.sendAnnouncement(View.of(context), '카드 ${widget.items.length}장이 펼쳐졌어요', Directionality.of(context));
  }

  void _collapse() {
    if (!_expanded) return;
    HapticFeedback.lightImpact();
    setState(() => _expanded = false);
    _drive(false);
  }

  void _pick(int i) {
    if (i == widget.selected) {
      _collapse(); // 이미 고른 카드를 다시 누르면 선택 없이 접힌다
      return;
    }
    HapticFeedback.selectionClick();
    setState(() => _expanded = false);
    _drive(false);
    widget.onSelect(i);
    SemanticsService.sendAnnouncement(View.of(context), '${widget.labelOf(widget.items[i])} 선택됨', Directionality.of(context));
  }

  /// 그리는 순서. 접히면 선택 카드가 맨 앞, 펼치면 가운데 카드가 맨 앞이라
  /// 양쪽 카드의 윗부분이 가려지지 않고 눌린다.
  List<int> _paintOrder() {
    final center = (widget.items.length - 1) / 2;
    final order = [for (var i = 0; i < widget.items.length; i++) i];
    if (_expanded) {
      order.sort((a, b) => (b - center).abs().compareTo((a - center).abs()));
    } else {
      order.sort((a, b) => (b - widget.selected).abs().compareTo((a - widget.selected).abs()));
    }
    return order;
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.items.length;
    final center = (n - 1) / 2;
    // 카드가 많아도 전체 각도는 상한을 넘지 않는다.
    final stepDeg = math.min(14.0, widget.maxSpreadDegrees / math.max(1, n - 1));
    final spreadX = math.min(46.0, 190 / math.max(1, n - 1));
    final width = widget.cardWidth + 140;
    final height = widget.cardHeight + 48;

    return SizedBox(
      width: width,
      height: height,
      child: AnimatedBuilder(
        animation: Listenable.merge(_t),
        builder: (context, _) {
          return Stack(
            clipBehavior: Clip.none,
            children: [
              // 바깥(빈 자리) 탭: 접혀 있으면 펼치고, 펼쳐 있으면 선택 없이 접는다.
              Positioned.fill(
                child: Semantics(
                  container: true,
                  button: true,
                  label: _expanded ? '접기' : null,
                  onTap: _expanded ? _collapse : _expand,
                  child: ExcludeSemantics(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: _expanded ? _collapse : _expand,
                    ),
                  ),
                ),
              ),
              for (final i in _paintOrder()) _card(i, center, stepDeg, spreadX, width, height),
              if (!_expanded)
                // 접힌 상태에서는 스택 전체가 하나의 버튼으로 읽힌다.
                Positioned.fill(
                  child: Semantics(
                    container: true,
                    button: true,
                    label:
                        '카드 $n장, 현재 ${widget.labelOf(widget.items[widget.selected])} 선택됨. 눌러서 펼치기',
                    onTap: _expand,
                    child: ExcludeSemantics(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: _expand,
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _card(int i, double center, double stepDeg, double spreadX, double width, double height) {
    final t = _t[i].value.clamp(0.0, 1.15);
    final offset = i - center;
    final depth = (i - widget.selected).abs();
    // 접힘: 선택 카드 기준으로 살짝 어긋난 더미. 펼침: 부채꼴 각도 + 옆 이동.
    final angleDeg = (i - widget.selected) * 1.4 * (1 - t) + offset * stepDeg * t;
    final dx = offset * spreadX * t + (i - widget.selected) * 3.0 * (1 - t);
    final dy = offset.abs() * 12 * t + depth * 4.0 * (1 - t);
    return Positioned(
      left: (width - widget.cardWidth) / 2,
      bottom: 24,
      width: widget.cardWidth,
      height: widget.cardHeight,
      child: Transform.translate(
        offset: Offset(dx, dy),
        child: Transform.rotate(
          angle: angleDeg * math.pi / 180,
          alignment: Alignment.bottomCenter,
          child: Semantics(
            container: true,
            button: _expanded,
            selected: i == widget.selected,
            label: widget.labelOf(widget.items[i]),
            onTap: _expanded ? () => _pick(i) : null,
            child: ExcludeSemantics(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: _expanded ? () => _pick(i) : _expand,
                child: widget.builder(context, widget.items[i]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
