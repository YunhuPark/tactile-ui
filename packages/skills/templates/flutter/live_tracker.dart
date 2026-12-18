// Tactile · Live Progress Tracker (진행 단계 + 남은 시간)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 접수 → 준비 → 이동 → 완료처럼 지금 단계를 점과 막대로 보여 준다.
// 단계가 넘어가면 사이 막대가 스프링으로 차오르고, 지금 단계 점이 세 번 퍼지며 시선을 끈다.
// 단계가 넘어갈 때 selectionClick, 마지막 단계에 닿으면 heavyImpact. 지금 단계 이름은 스크린리더가 바로 읽는다.
//
// LiveTracker(steps: const ['주문 접수', '준비 중', '가는 중', '도착'], current: stage, eta: '약 8분 남음')
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class LiveTracker extends StatefulWidget {
  const LiveTracker({
    super.key,
    required this.steps,
    required this.current,
    this.eta,
    this.color,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(steps.length >= 2, 'steps 는 두 개 이상이어야 합니다');

  final List<String> steps;

  /// 지금 단계 번호(0부터).
  final int current;

  /// '약 8분 남음' 같은 남은 시간. 마지막 단계에서는 숨긴다.
  final String? eta;

  /// null 이면 테마의 primary.
  final Color? color;
  final SpringDescription spring;

  @override
  State<LiveTracker> createState() => _LiveTrackerState();
}

class _LiveTrackerState extends State<LiveTracker> with TickerProviderStateMixin {
  int get _last => widget.steps.length - 1;
  int get _at => widget.current.clamp(0, _last);

  // 막대가 찬 정도(0~1)
  late final AnimationController _fill = AnimationController.unbounded(vsync: this, value: _at / _last);

  // 지금 단계 점이 퍼지는 물결. 끝나지 않는 애니메이션은 배터리를 먹으므로 세 번만 돈다.
  late final AnimationController _pulse = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400))
    ..addStatusListener((status) {
      if (status != AnimationStatus.completed) return;
      if (--_ripplesLeft > 0) {
        _pulse.forward(from: 0);
      } else {
        _pulse.value = 0;
      }
    });
  int _ripplesLeft = 0;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_started) {
      _started = true;
      _ripple();
    }
  }

  @override
  void didUpdateWidget(LiveTracker old) {
    super.didUpdateWidget(old);
    final was = old.current.clamp(0, old.steps.length - 1);
    if (was == _at) return;
    if (_at > was) _at == _last ? HapticFeedback.heavyImpact() : HapticFeedback.selectionClick();
    final target = _at / _last;
    if (MediaQuery.disableAnimationsOf(context)) {
      _fill.value = target;
    } else {
      _fill.animateWith(SpringSimulation(widget.spring, _fill.value, target, _fill.velocity));
    }
    _ripple();
  }

  void _ripple() {
    _pulse.stop();
    _pulse.value = 0;
    if (_at >= _last || MediaQuery.disableAnimationsOf(context)) return;
    _ripplesLeft = 3;
    _pulse.forward(from: 0);
  }

  @override
  void dispose() {
    _fill.dispose();
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final muted = Colors.black.withValues(alpha: 0.45);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Expanded(
              child: Semantics(
                liveRegion: true,
                label: '지금 단계 ${widget.steps[_at]}, ${_at + 1}/${widget.steps.length}',
                child: ExcludeSemantics(
                  child: Text(widget.steps[_at], style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                ),
              ),
            ),
            if (widget.eta != null && _at < _last) Text(widget.eta!, style: TextStyle(fontSize: 14, color: muted)),
          ],
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 24,
          child: LayoutBuilder(
            builder: (context, box) {
              final span = box.maxWidth - 12;
              return AnimatedBuilder(
                animation: Listenable.merge([_fill, _pulse]),
                builder: (context, _) {
                  final fill = _fill.value.clamp(0.0, 1.0);
                  return Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Positioned(
                        left: 6,
                        right: 6,
                        top: 10,
                        height: 4,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      Positioned(
                        left: 6,
                        top: 10,
                        height: 4,
                        width: span * fill,
                        child: DecoratedBox(
                          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2)),
                        ),
                      ),
                      for (var i = 0; i <= _last; i++)
                        Positioned(
                          left: span * i / _last,
                          top: 6,
                          width: 12,
                          height: 12,
                          child: _Dot(
                            done: i <= _at,
                            current: i == _at,
                            pulse: i == _at && _pulse.isAnimating ? _pulse.value : null,
                            color: color,
                          ),
                        ),
                    ],
                  );
                },
              );
            },
          ),
        ),
        const SizedBox(height: 6),
        ExcludeSemantics(
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              for (var i = 0; i <= _last; i++)
                Text(
                  widget.steps[i],
                  style: TextStyle(
                    fontSize: 12,
                    color: i == _at ? Colors.black.withValues(alpha: 0.8) : muted,
                    fontWeight: i == _at ? FontWeight.w600 : FontWeight.w400,
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Dot extends StatelessWidget {
  const _Dot({required this.done, required this.current, required this.pulse, required this.color});
  final bool done;
  final bool current;

  /// 0~1 물결 진행. null 이면 물결 없음.
  final double? pulse;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      alignment: Alignment.center,
      children: [
        if (pulse != null)
          Transform.scale(
            scale: 1 + 1.2 * pulse!,
            child: Container(
              decoration: BoxDecoration(shape: BoxShape.circle, color: color.withValues(alpha: 0.35 * (1 - pulse!))),
            ),
          ),
        AnimatedScale(
          scale: current ? 1.25 : 1,
          duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 200),
          child: Container(
            decoration: BoxDecoration(shape: BoxShape.circle, color: done ? color : const Color(0xFFD1D6DB)),
          ),
        ),
      ],
    );
  }
}
