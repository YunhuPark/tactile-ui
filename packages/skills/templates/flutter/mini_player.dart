// Tactile · Mini Player (작은 재생 막대)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 화면 아래에 붙는 작은 재생 막대. 누르면 같은 자리에서 큰 재생 화면으로 스프링 확장하고,
// 다시 누르면 접힌다. 재생·멈춤은 lightImpact, 펼침·접힘은 selectionClick. 재생 중에는 아래 막대가 차오른다.
// 동작 줄이기면 펼침이 순간 전환된다.
//
// MiniPlayer(title: '새벽 산책', subtitle: '잔잔한 밴드')
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class MiniPlayer extends StatefulWidget {
  const MiniPlayer({
    super.key,
    required this.title,
    required this.subtitle,
    this.length = const Duration(minutes: 3),
    this.color,
    this.expandedHeight = 400,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  final String title;
  final String subtitle;

  /// 한 곡(편) 길이
  final Duration length;
  final Color? color;
  final double expandedHeight;
  final SpringDescription spring;

  @override
  State<MiniPlayer> createState() => _MiniPlayerState();
}

class _MiniPlayerState extends State<MiniPlayer> with SingleTickerProviderStateMixin {
  static const _collapsed = 64.0;
  late final AnimationController _c = AnimationController.unbounded(vsync: this);
  bool _open = false;
  bool _playing = false;
  int _at = 0; // 초
  Timer? _timer;

  int get _total => widget.length.inSeconds;

  void _toggle() {
    HapticFeedback.lightImpact();
    setState(() => _playing = !_playing);
    _timer?.cancel();
    if (_playing) {
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _at = (_at + 1) % _total);
      });
    }
  }

  void _expand() {
    HapticFeedback.selectionClick();
    setState(() => _open = !_open);
    final target = _open ? 1.0 : 0.0;
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = target;
    } else {
      _c.animateWith(SpringSimulation(widget.spring, _c.value, target, _c.velocity));
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _c.dispose();
    super.dispose();
  }

  String _clock(int s) => '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';

  Widget _play(Color color, double size) => Semantics(
        container: true,
        button: true,
        label: _playing ? '멈춤' : '재생',
        excludeSemantics: true,
        onTap: _toggle,
        child: GestureDetector(
          onTap: _toggle,
          child: Container(
            width: size,
            height: size,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            child: Icon(_playing ? Icons.pause_rounded : Icons.play_arrow_rounded, color: Colors.white, size: size * 0.5),
          ),
        ),
      );

  Widget _art(Color color, double size) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(size * 0.12),
          gradient: LinearGradient(colors: [color, const Color(0xFF1B2A4A)], begin: Alignment.topLeft, end: Alignment.bottomRight),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final progress = _total == 0 ? 0.0 : _at / _total;
    return Semantics(
      container: true,
      button: true,
      label: '${widget.title}, ${_playing ? '재생 중' : '멈춤'}. 눌러서 ${_open ? '접기' : '펼치기'}',
      onTap: _expand,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: _expand,
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) {
            final t = _c.value.clamp(0.0, 1.2);
            final height = _collapsed + (widget.expandedHeight - _collapsed) * t;
            final full = _c.value > 0.5;
            return Container(
              height: height,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18 + 10 * t.clamp(0.0, 1.0)),
                boxShadow: [BoxShadow(color: const Color(0xFF0F172A).withValues(alpha: 0.18), blurRadius: 24, offset: const Offset(0, 8))],
              ),
              clipBehavior: Clip.antiAlias,
              child: OverflowBox(
                alignment: Alignment.topCenter,
                minHeight: 0,
                maxHeight: double.infinity,
                child: full
                    ? Padding(
                        padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _art(color, 170),
                            const SizedBox(height: 16),
                            Text(widget.title, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700)),
                            Text(widget.subtitle, style: TextStyle(fontSize: 14, color: Colors.black.withValues(alpha: 0.45))),
                            const SizedBox(height: 16),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(3),
                              child: LinearProgressIndicator(value: progress, minHeight: 6, color: color, backgroundColor: Colors.black.withValues(alpha: 0.1)),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(_clock(_at), style: TextStyle(fontSize: 12, color: Colors.black.withValues(alpha: 0.45))),
                                Text(_clock(_total), style: TextStyle(fontSize: 12, color: Colors.black.withValues(alpha: 0.45))),
                              ],
                            ),
                            const SizedBox(height: 8),
                            _play(color, 64),
                          ],
                        ),
                      )
                    : SizedBox(
                        height: _collapsed,
                        child: Stack(
                          children: [
                            Padding(
                              padding: const EdgeInsets.fromLTRB(10, 10, 12, 10),
                              child: Row(
                                children: [
                                  _art(color, 44),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        Text(widget.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                                        Text(widget.subtitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, color: Colors.black.withValues(alpha: 0.45))),
                                      ],
                                    ),
                                  ),
                                  _play(color, 40),
                                ],
                              ),
                            ),
                            Positioned(
                              left: 0,
                              right: 0,
                              bottom: 0,
                              height: 3,
                              child: FractionallySizedBox(
                                alignment: Alignment.centerLeft,
                                widthFactor: progress,
                                child: ColoredBox(color: color),
                              ),
                            ),
                          ],
                        ),
                      ),
              ),
            );
          },
        ),
      ),
    );
  }
}
