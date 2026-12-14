// Tactile · Physics Card Deck (좌우로 넘기는 카드 스택)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 끄는 만큼 카드가 기울고, 좋아요/패스 도장이 진해진다.
// 임계점을 넘기면 mediumImpact, 던지면 손을 뗀 속도 그대로 날아가며 뒤 카드가 스프링으로 올라온다.
// 버튼·스크린리더 동작으로도 같은 결정을 내릴 수 있다.
//
// final deck = GlobalKey<SwipeCardDeckState<Profile>>();
// SwipeCardDeck<Profile>(key: deck, items: profiles, builder: (c, p) => ProfileCard(p),
//   onSwipe: (p, dir) => dir == SwipeDirection.right ? like(p) : pass(p))
// deck.currentState!.swipe(SwipeDirection.right);   // 하단 버튼에서
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

enum SwipeDirection { left, right }

class SwipeCardDeck<T> extends StatefulWidget {
  const SwipeCardDeck({
    super.key,
    required this.items,
    required this.builder,
    required this.onSwipe,
    this.onEmpty,
    this.likeLabel = '좋아요',
    this.passLabel = '패스',
    this.threshold = 0.35,
    this.visible = 3,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final List<T> items;
  final Widget Function(BuildContext context, T item) builder;
  final void Function(T item, SwipeDirection direction) onSwipe;
  final VoidCallback? onEmpty;
  final String likeLabel;
  final String passLabel;

  /// 카드 너비 대비 이만큼 넘게 끌고 놓으면 넘어간다.
  final double threshold;

  /// 뒤에 겹쳐 보이는 카드 수(맨 앞 포함).
  final int visible;
  final SpringDescription spring;

  @override
  State<SwipeCardDeck<T>> createState() => SwipeCardDeckState<T>();
}

class SwipeCardDeckState<T> extends State<SwipeCardDeck<T>> with TickerProviderStateMixin {
  late final AnimationController _x = AnimationController.unbounded(vsync: this);
  late final AnimationController _y = AnimationController.unbounded(vsync: this);
  int _index = 0;
  bool _armed = false;
  bool _flying = false;
  Size _size = const Size(320, 440);

  int get index => _index;
  T? get current => _index < widget.items.length ? widget.items[_index] : null;

  bool get _reduce => MediaQuery.disableAnimationsOf(context);

  /// 버튼이나 코드로 넘긴다.
  Future<void> swipe(SwipeDirection dir) => _fly(dir, dir == SwipeDirection.right ? 1400 : -1400);

  void _onUpdate(DragUpdateDetails d) {
    if (_flying) return;
    _x.value += d.delta.dx;
    _y.value += d.delta.dy;
    final over = _x.value.abs() > _size.width * widget.threshold;
    if (over != _armed) {
      _armed = over;
      if (over) HapticFeedback.mediumImpact();
    }
  }

  void _onEnd(DragEndDetails d) {
    if (_flying) return;
    final v = d.velocity.pixelsPerSecond;
    final fling = v.dx.abs() > 900 && v.dx.sign == _x.value.sign;
    if (_armed || fling) {
      _fly(_x.value >= 0 ? SwipeDirection.right : SwipeDirection.left, v.dx);
    } else {
      _armed = false;
      _springBack(v);
    }
  }

  void _springBack(Offset v) {
    if (_reduce) {
      _x.value = 0;
      _y.value = 0;
      return;
    }
    _x.animateWith(SpringSimulation(widget.spring, _x.value, 0, v.dx));
    _y.animateWith(SpringSimulation(widget.spring, _y.value, 0, v.dy));
  }

  Future<void> _fly(SwipeDirection dir, double vx) async {
    final item = current;
    if (item == null || _flying) return;
    _flying = true;
    _armed = false;
    HapticFeedback.heavyImpact();
    final sign = dir == SwipeDirection.right ? 1.0 : -1.0;
    final target = sign * (_size.width * 1.6);
    if (!_reduce) {
      // 속도를 이어받되, 너무 느리면 최소 속도로 날린다.
      final speed = math.max(vx.abs(), 1400.0) * sign;
      final ms = ((target - _x.value) / speed * 1000).abs().clamp(140, 420).round();
      await Future.wait([
        _x.animateTo(target, duration: Duration(milliseconds: ms), curve: Curves.easeOut),
        _y.animateTo(_y.value + 40, duration: Duration(milliseconds: ms)),
      ]);
    }
    if (!mounted) return;
    widget.onSwipe(item, dir);
    setState(() {
      _index++;
      _x.value = 0;
      _y.value = 0;
      _flying = false;
    });
    if (_index >= widget.items.length) widget.onEmpty?.call();
  }

  @override
  void dispose() {
    _x.dispose();
    _y.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final left = widget.items.length - _index;
    return LayoutBuilder(builder: (context, c) {
      _size = c.biggest;
      return AnimatedBuilder(
        animation: Listenable.merge([_x, _y]),
        builder: (context, _) {
          final drag = (_x.value / (_size.width * widget.threshold)).clamp(-1.0, 1.0);
          final lift = drag.abs(); // 앞 카드를 끌수록 뒤 카드가 올라온다
          return Stack(
            clipBehavior: Clip.none,
            children: [
              for (var k = math.min(widget.visible, left) - 1; k >= 0; k--) _card(context, k, drag, lift),
            ],
          );
        },
      );
    });
  }

  Widget _card(BuildContext context, int depth, double drag, double lift) {
    final item = widget.items[_index + depth];
    final child = widget.builder(context, item);
    if (depth > 0) {
      final d = depth - lift.clamp(0.0, 1.0);
      return Positioned.fill(
        child: IgnorePointer(
          child: ExcludeSemantics(
            child: Transform.translate(
              offset: Offset(0, 14.0 * d),
              child: Transform.scale(scale: 1 - 0.05 * d, child: child),
            ),
          ),
        ),
      );
    }
    final rotation = (_x.value / _size.width) * 0.35;
    return Positioned.fill(
      child: Semantics(
        customSemanticsActions: {
          CustomSemanticsAction(label: widget.likeLabel): () => swipe(SwipeDirection.right),
          CustomSemanticsAction(label: widget.passLabel): () => swipe(SwipeDirection.left),
        },
        child: GestureDetector(
          onPanUpdate: _onUpdate,
          onPanEnd: _onEnd,
          child: Transform.translate(
            offset: Offset(_x.value, _y.value),
            child: Transform.rotate(
              angle: rotation,
              alignment: const Alignment(0, 1.6), // 손목 아래쪽을 축으로 기운다
              child: Stack(
                fit: StackFit.expand,
                children: [
                  child,
                  _Stamp(label: widget.likeLabel, color: const Color(0xFF16C784), opacity: drag.clamp(0.0, 1.0), left: true),
                  _Stamp(label: widget.passLabel, color: const Color(0xFFF04452), opacity: (-drag).clamp(0.0, 1.0), left: false),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Stamp extends StatelessWidget {
  const _Stamp({required this.label, required this.color, required this.opacity, required this.left});
  final String label;
  final Color color;
  final double opacity;
  final bool left;

  @override
  Widget build(BuildContext context) {
    if (opacity == 0) return const SizedBox.shrink();
    return Positioned(
      top: 28,
      left: left ? 24 : null,
      right: left ? null : 24,
      child: ExcludeSemantics(
        child: Opacity(
          opacity: opacity,
          child: Transform.rotate(
            angle: left ? -0.25 : 0.25,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                border: Border.all(color: color, width: 3),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(label, style: TextStyle(color: color, fontSize: 26, fontWeight: FontWeight.w900)),
            ),
          ),
        ),
      ),
    );
  }
}
