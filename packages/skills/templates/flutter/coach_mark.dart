// Tactile · Coach Mark (처음 온 사람 안내 말풍선)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 화면을 어둡게 하고 한 곳만 비춘 뒤 말풍선으로 알려 준다. 비추는 자리는 다음 곳으로
// 스프링을 타고 옮겨 간다(selectionClick, 끝나면 lightImpact). 언제든 건너뛸 수 있고, 뒤로 가기로도 닫힌다.
// 한 번 본 사람에게 또 뜨지 않도록, 봤는지를 앱에서 저장해 visible 을 정한다.
//
// final searchKey = GlobalKey();   // 비출 위젯에 key: searchKey 를 단다
// CoachMarkHost(
//   visible: showGuide,
//   onDone: () => setState(() => showGuide = false),
//   steps: [CoachStep(target: searchKey, title: '찾을 게 있나요?', text: '이름으로 바로 찾을 수 있어요.')],
//   child: const HomePage(),
// )
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class CoachStep {
  const CoachStep({required this.target, required this.title, required this.text});

  /// 비출 위젯에 단 키.
  final GlobalKey target;
  final String title;
  final String text;
}

class CoachMarkHost extends StatefulWidget {
  const CoachMarkHost({
    super.key,
    required this.visible,
    required this.steps,
    required this.onDone,
    required this.child,
    this.color,
    this.nextLabel = '다음',
    this.skipLabel = '건너뛰기',
    this.doneLabel = '알겠어요',
    this.holePadding = 6,
    this.holeRadius = 18,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final bool visible;
  final List<CoachStep> steps;

  /// 끝까지 봤거나 건너뛰었을 때. 여기서 visible 을 false 로 바꾼다.
  final VoidCallback onDone;
  final Widget child;

  /// '다음' 글자 색.
  final Color? color;
  final String nextLabel;
  final String skipLabel;
  final String doneLabel;

  /// 비추는 자리가 위젯보다 이만큼 넓다.
  final double holePadding;
  final double holeRadius;
  final SpringDescription spring;

  @override
  State<CoachMarkHost> createState() => _CoachMarkHostState();
}

class _CoachMarkHostState extends State<CoachMarkHost> with TickerProviderStateMixin {
  static const _width = 272.0;

  late final AnimationController _fade = AnimationController(vsync: this, duration: const Duration(milliseconds: 200));
  // 비추는 자리와 말풍선이 함께 타는 스프링. 0 = 앞 자리, 1 = 지금 자리.
  late final AnimationController _move = AnimationController.unbounded(vsync: this);
  int _step = 0;
  Rect? _from;
  Rect? _to;

  @override
  void initState() {
    super.initState();
    if (widget.visible) _later(_start);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    MediaQuery.sizeOf(context); // 화면을 돌리면 다시 잰다
    if (_to != null) _later(() => _aim(_step, jump: true));
  }

  @override
  void didUpdateWidget(CoachMarkHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.visible == widget.visible) return;
    if (widget.visible) {
      _later(_start);
    } else {
      _fade.reverse().whenComplete(() {
        if (mounted && !widget.visible) setState(() => _from = _to = null);
      });
    }
  }

  void _later(VoidCallback action) => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && widget.visible) action();
      });

  void _start() {
    _to = null;
    _aim(0);
    if (MediaQuery.disableAnimationsOf(context)) {
      _fade.value = 1;
    } else {
      _fade.forward();
    }
  }

  /// i 번째 자리를 비춘다. 화면에 없는 자리는 건너뛴다.
  void _aim(int i, {bool jump = false}) {
    if (i >= widget.steps.length) return widget.onDone();
    final host = context.findRenderObject();
    final box = widget.steps[i].target.currentContext?.findRenderObject();
    if (host is! RenderBox || box is! RenderBox || !box.hasSize) return _aim(i + 1, jump: jump);
    final rect = (box.localToGlobal(Offset.zero, ancestor: host) & box.size).inflate(widget.holePadding);
    setState(() {
      _from = _to ?? rect.inflate(24);
      _to = rect;
      _step = i;
    });
    if (jump || MediaQuery.disableAnimationsOf(context)) {
      _move.value = 1;
    } else {
      _move.value = 0;
      _move.animateWith(SpringSimulation(widget.spring, 0, 1, 0));
    }
  }

  void _next() {
    if (_step >= widget.steps.length - 1) {
      HapticFeedback.lightImpact();
      widget.onDone();
    } else {
      HapticFeedback.selectionClick();
      _aim(_step + 1);
    }
  }

  void _skip() {
    HapticFeedback.selectionClick();
    widget.onDone();
  }

  @override
  void dispose() {
    _fade.dispose();
    _move.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope<Object?>(
      canPop: !widget.visible,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && widget.visible) widget.onDone();
      },
      child: Stack(
        children: [
          Positioned.fill(child: widget.child),
          if (_to != null)
            Positioned.fill(
              child: BlockSemantics(
                child: IgnorePointer(
                  ignoring: !widget.visible,
                  child: FadeTransition(
                    opacity: _fade,
                    child: LayoutBuilder(builder: (context, box) => _overlay(box.biggest)),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _overlay(Size screen) {
    final from = _from!;
    final to = _to!;
    final below = to.center.dy < screen.height / 2;
    final width = math.min(_width, screen.width - 32);
    final left = (to.center.dx - width / 2).clamp(16.0, screen.width - width - 16);
    final arrow = (to.center.dx - left).clamp(20.0, width - 20);
    return Stack(
      children: [
        Positioned.fill(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            excludeFromSemantics: true,
            onTap: _next,
            child: AnimatedBuilder(
              animation: _move,
              builder: (context, _) => CustomPaint(painter: _HolePainter(Rect.lerp(from, to, _move.value)!, widget.holeRadius)),
            ),
          ),
        ),
        Positioned(
          left: left,
          width: width,
          top: below ? to.bottom + 14 : null,
          bottom: below ? null : screen.height - to.top + 14,
          child: AnimatedBuilder(
            animation: _move,
            builder: (context, child) {
              final t = _move.value;
              return Opacity(
                opacity: t.clamp(0.0, 1.0),
                child: Transform.translate(
                  offset: Offset(0, (1 - t) * (below ? -10 : 10)),
                  child: Transform.scale(
                    scale: 0.85 + 0.15 * t,
                    alignment: Alignment(arrow / width * 2 - 1, below ? -1 : 1),
                    child: child,
                  ),
                ),
              );
            },
            child: _bubble(arrow, below),
          ),
        ),
      ],
    );
  }

  Widget _bubble(double arrow, bool below) {
    final step = widget.steps[_step];
    final last = _step == widget.steps.length - 1;
    final active = widget.color ?? Theme.of(context).colorScheme.primary;
    const gray = Color(0xFF6B7684);
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned(
          left: arrow - 8,
          top: below ? -6 : null,
          bottom: below ? null : -6,
          child: Transform.rotate(
            angle: math.pi / 4,
            child: Container(
              width: 16,
              height: 16,
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(3)),
            ),
          ),
        ),
        Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 8, 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Semantics(
                  liveRegion: true,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(step.title, style: const TextStyle(color: Color(0xFF191F28), fontSize: 16, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 4),
                      Text(step.text, style: const TextStyle(color: gray, fontSize: 14, height: 1.5)),
                    ],
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: Text('${_step + 1} / ${widget.steps.length}', style: const TextStyle(color: gray, fontSize: 13)),
                    ),
                    if (!last)
                      TextButton(
                        key: const ValueKey('skip'), // 마지막 장에서 사라질 때 옆 버튼과 섞이지 않게
                        onPressed: _skip,
                        style: TextButton.styleFrom(foregroundColor: gray, minimumSize: const Size(48, 48)),
                        child: Text(widget.skipLabel),
                      ),
                    TextButton(
                      key: const ValueKey('next'),
                      onPressed: _next,
                      style: TextButton.styleFrom(foregroundColor: active, minimumSize: const Size(48, 48)),
                      child: Text(
                        last ? widget.doneLabel : widget.nextLabel,
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _HolePainter extends CustomPainter {
  const _HolePainter(this.hole, this.radius);

  final Rect hole;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawPath(
      Path()
        ..fillType = PathFillType.evenOdd
        ..addRect(Offset.zero & size)
        ..addRRect(RRect.fromRectAndRadius(hole, Radius.circular(radius))),
      Paint()..color = const Color(0xA8080C14),
    );
  }

  @override
  bool shouldRepaint(_HolePainter oldDelegate) => oldDelegate.hole != hole || oldDelegate.radius != radius;
}
