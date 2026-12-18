// Tactile · Drag Map Pin (지도 끌어 위치 고르기)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 핀은 가운데 고정하고 지도를 끈다. 끄는 동안 핀이 들려 그림자가 커지고(lightImpact),
// 놓으면 가장 가까운 장소가 핀 아래로 스프링 이동한 뒤 핀이 내려앉는다(mediumImpact).
// 스크린리더는 위·아래로 쓸어 장소를 하나씩 옮긴다. 지도 그림은 자리만 그려 두었으니 실제 앱에서는 map 으로 지도 위젯을 넘긴다.
//
// DragPin(spots: const [PinSpot(Offset(140, 100), '역 1번 출구 앞'), ...], value: _at, onChanged: (i) => setState(() => _at = i))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class PinSpot {
  const PinSpot(this.position, this.label);

  /// 지도(mapSize × mapSize) 위 좌표
  final Offset position;
  final String label;
}

class DragPin extends StatefulWidget {
  const DragPin({
    super.key,
    required this.spots,
    required this.value,
    required this.onChanged,
    this.height = 220,
    this.mapSize = 520,
    this.color,
    this.map,
    this.liftedLabel = '놓으면 가까운 곳으로 맞춰요',
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final List<PinSpot> spots;
  final int value;
  final ValueChanged<int> onChanged;
  final double height;
  final double mapSize;
  final Color? color;

  /// 지도 그림. 없으면 길과 블록을 그린 자리 그림
  final Widget? map;
  final String liftedLabel;
  final SpringDescription spring;

  @override
  State<DragPin> createState() => _DragPinState();
}

class _DragPinState extends State<DragPin> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController.unbounded(vsync: this, value: 1);
  Offset? _offset; // 지도가 옮겨진 만큼
  Offset _from = Offset.zero;
  Offset _to = Offset.zero;
  double _width = 0;
  bool _lifted = false;

  Offset _centerOn(int i) => Offset(_width / 2 - widget.spots[i].position.dx, widget.height / 2 - widget.spots[i].position.dy);

  Offset get _now => _c.isAnimating ? Offset.lerp(_from, _to, _c.value)! : (_offset ?? Offset.zero);

  void _go(int i) {
    _from = _now;
    _to = _centerOn(i);
    _offset = _to;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
    } else {
      _c.value = 0;
      _c.animateWith(SpringSimulation(widget.spring, 0, 1, 0));
    }
    HapticFeedback.mediumImpact();
    if (i != widget.value) widget.onChanged(i);
    setState(() {});
  }

  void _release() {
    setState(() => _lifted = false);
    final p = Offset(_width / 2, widget.height / 2) - _now;
    var best = 0;
    for (var i = 1; i < widget.spots.length; i++) {
      if ((widget.spots[i].position - p).distance < (widget.spots[best].position - p).distance) best = i;
    }
    _go(best);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final n = widget.spots.length;
    final reduce = MediaQuery.disableAnimationsOf(context);
    return LayoutBuilder(
      builder: (context, box) {
        if (_width != box.maxWidth) {
          _width = box.maxWidth;
          if (!_c.isAnimating) _offset = _centerOn(widget.value);
        }
        return Semantics(
          container: true,
          slider: true,
          label: '장소 고르기',
          value: widget.spots[widget.value].label,
          increasedValue: widget.spots[(widget.value + 1) % n].label,
          decreasedValue: widget.spots[(widget.value - 1 + n) % n].label,
          onIncrease: () => _go((widget.value + 1) % n),
          onDecrease: () => _go((widget.value - 1 + n) % n),
          child: ExcludeSemantics(
            child: GestureDetector(
              onPanStart: (_) {
                final here = _now; // 움직이던 중이면 그 자리에서 잡는다
                _c.stop();
                _offset = here;
                HapticFeedback.lightImpact();
                setState(() => _lifted = true);
              },
              onPanUpdate: (d) => setState(() => _offset = _now + d.delta),
              onPanEnd: (_) => _release(),
              onPanCancel: _release,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(24),
                child: SizedBox(
                  height: widget.height,
                  child: ColoredBox(
                    color: const Color(0xFFE9EEF3),
                    child: Stack(
                      clipBehavior: Clip.hardEdge,
                      children: [
                        Positioned.fill(
                          child: AnimatedBuilder(
                            animation: _c,
                            builder: (context, child) => Transform.translate(offset: _now, child: child),
                            child: OverflowBox(
                              alignment: Alignment.topLeft,
                              minWidth: widget.mapSize,
                              maxWidth: widget.mapSize,
                              minHeight: widget.mapSize,
                              maxHeight: widget.mapSize,
                              child: Stack(
                            children: [
                              Positioned.fill(child: widget.map ?? CustomPaint(painter: _MapPainter())),
                              for (var i = 0; i < n; i++)
                                Positioned(
                                  left: widget.spots[i].position.dx - 6,
                                  top: widget.spots[i].position.dy - 6,
                                  child: Container(
                                    width: 12,
                                    height: 12,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: i == widget.value ? color : const Color(0xFF8B95A1),
                                      border: Border.all(color: Colors.white, width: 2),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                            ),
                          ),
                        ),
                        // 가운데 핀: 들리면 위로, 그림자는 커진다
                        Positioned(
                          left: _width / 2 - 16,
                          top: widget.height / 2 - 44,
                          child: AnimatedSlide(
                            offset: Offset(0, _lifted ? -0.3 : 0),
                            duration: reduce ? Duration.zero : const Duration(milliseconds: 160),
                            curve: Curves.easeOut,
                            child: _Pin(color: color),
                          ),
                        ),
                        Positioned(
                          left: _width / 2 - 10,
                          top: widget.height / 2 - 3,
                          child: AnimatedContainer(
                            duration: reduce ? Duration.zero : const Duration(milliseconds: 160),
                            width: _lifted ? 20 : 10,
                            height: _lifted ? 6 : 4,
                            margin: EdgeInsets.only(left: _lifted ? 0 : 5),
                            decoration: BoxDecoration(color: Colors.black.withValues(alpha: _lifted ? 0.15 : 0.25), borderRadius: BorderRadius.circular(4)),
                          ),
                        ),
                        Positioned(
                          left: 12,
                          right: 12,
                          bottom: 12,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                            decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.95), borderRadius: BorderRadius.circular(14)),
                            child: Text(
                              _lifted ? widget.liftedLabel : widget.spots[widget.value].label,
                              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _Pin extends StatelessWidget {
  const _Pin({required this.color});
  final Color color;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 32,
      height: 44,
      child: Column(
        children: [
          Container(
            width: 32,
            height: 32,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 3)),
            child: Container(width: 8, height: 8, decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle)),
          ),
          Container(width: 3, height: 12, color: color),
        ],
      ),
    );
  }
}

class _MapPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final road = Paint()..color = Colors.white;
    for (final k in const [0.18, 0.42, 0.7]) {
      canvas.drawRect(Rect.fromLTWH(0, size.height * k, size.width, 14), road);
    }
    for (final k in const [0.25, 0.55, 0.82]) {
      canvas.drawRect(Rect.fromLTWH(size.width * k, 0, 14, size.height), road);
    }
    canvas.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(size.width * 0.6, size.height * 0.48, size.width * 0.18, size.height * 0.18), const Radius.circular(12)),
      Paint()..color = const Color(0xFFCFE8D4),
    );
  }

  @override
  bool shouldRepaint(_MapPainter oldDelegate) => false;
}
