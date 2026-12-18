// Tactile · Step Wizard (한 화면 한 질문)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 긴 입력을 한 화면에 한 질문씩 쪼갠다. 다음으로 가면 질문이 옆으로 밀려 바뀌고
// (앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서) 위 진행 막대가 스프링으로 차오른다. 단계가 바뀔 때 selectionClick.
// 마지막 단계에서만 finish(보통 확정 버튼)가 '다음' 자리에 나온다.
//
// StepWizard(
//   steps: [
//     WizardStep(title: '어떤 걸 받으세요?', ready: kind != null, child: chips),
//     WizardStep(title: '이대로 예약할까요?', child: summary),
//   ],
//   finish: SlideToAct(label: '밀어서 예약', onCompleted: book),
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

@immutable
class WizardStep {
  const WizardStep({required this.title, required this.child, this.ready = true});
  final String title;
  final Widget child;

  /// false 면 '다음'이 눌리지 않는다(아직 고르지 않음 등).
  final bool ready;
}

class StepWizard extends StatefulWidget {
  const StepWizard({
    super.key,
    required this.steps,
    required this.finish,
    this.color,
    this.nextLabel = '다음',
    this.backLabel = '이전',
    this.onStep,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(steps.length >= 2, 'steps 는 두 개 이상이어야 합니다');

  final List<WizardStep> steps;

  /// 마지막 단계에서 '다음' 자리에 놓는 위젯.
  final Widget finish;

  /// null 이면 테마의 primary.
  final Color? color;
  final String nextLabel;
  final String backLabel;
  final ValueChanged<int>? onStep;
  final SpringDescription spring;

  @override
  State<StepWizard> createState() => StepWizardState();
}

class StepWizardState extends State<StepWizard> with TickerProviderStateMixin {
  int _i = 0;
  int? _prev;
  int _dir = 1;
  late final AnimationController _bar = AnimationController.unbounded(vsync: this, value: 1 / widget.steps.length);
  // 0 → 1: 이전 질문이 빠지고 새 질문이 들어온다.
  late final AnimationController _slide = AnimationController.unbounded(vsync: this, value: 1);

  int get index => _i;

  /// 처음 질문으로 돌아간다(확정한 뒤 등).
  void reset() => _go(0, haptic: false);

  void _go(int to, {bool haptic = true}) {
    if (to < 0 || to >= widget.steps.length || to == _i) return;
    if (haptic) HapticFeedback.selectionClick();
    final reduce = MediaQuery.disableAnimationsOf(context);
    setState(() {
      _dir = to > _i ? 1 : -1;
      _prev = _i;
      _i = to;
    });
    widget.onStep?.call(to);
    final target = (to + 1) / widget.steps.length;
    if (reduce) {
      _bar.value = target;
      _slide.value = 1;
      setState(() => _prev = null);
      return;
    }
    _bar.animateWith(SpringSimulation(widget.spring, _bar.value, target, _bar.velocity));
    _slide.value = 0;
    _slide.animateWith(SpringSimulation(widget.spring, 0, 1, 0)).whenCompleteOrCancel(() {
      if (mounted) setState(() => _prev = null);
    });
  }

  @override
  void dispose() {
    _bar.dispose();
    _slide.dispose();
    super.dispose();
  }

  Widget _page(int i) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Semantics(
            liveRegion: i == _i,
            header: true,
            child: Text(widget.steps[i].title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, height: 1.35)),
          ),
          const SizedBox(height: 12),
          widget.steps[i].child,
        ],
      );

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    final n = widget.steps.length;
    final last = _i == n - 1;
    final step = widget.steps[_i];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          children: [
            Expanded(
              child: Semantics(
                container: true,
                label: '진행',
                value: '${_i + 1}/$n',
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(3),
                  child: SizedBox(
                    height: 6,
                    child: AnimatedBuilder(
                      animation: _bar,
                      builder: (context, _) => Stack(
                        children: [
                          Positioned.fill(child: ColoredBox(color: Colors.black.withValues(alpha: 0.08))),
                          FractionallySizedBox(
                            widthFactor: _bar.value.clamp(0.0, 1.0),
                            child: DecoratedBox(
                              decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3)),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            ExcludeSemantics(
              child: Text(
                '${_i + 1}/$n',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black.withValues(alpha: 0.45)),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        ClipRect(
          child: AnimatedBuilder(
            animation: _slide,
            builder: (context, _) {
              final t = _slide.value;
              return Stack(
                children: [
                  if (_prev != null)
                    // 나가는 질문이 새 질문보다 길어도 넘치지 않게, 제 높이로 그리고 새 질문 높이에서 자른다.
                    Positioned.fill(
                      child: ExcludeSemantics(
                        child: IgnorePointer(
                          child: ClipRect(
                            child: OverflowBox(
                              alignment: Alignment.topLeft,
                              minHeight: 0,
                              maxHeight: double.infinity,
                              child: FractionalTranslation(
                                translation: Offset(-_dir * t, 0),
                                child: Opacity(opacity: (1 - t).clamp(0.0, 1.0), child: _page(_prev!)),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  FractionalTranslation(
                    translation: Offset(_dir * (1 - t), 0),
                    child: Opacity(opacity: t.clamp(0.0, 1.0), child: KeyedSubtree(key: ValueKey(_i), child: _page(_i))),
                  ),
                ],
              );
            },
          ),
        ),
        const SizedBox(height: 24),
        Row(
          children: [
            if (_i > 0) ...[
              SizedBox(
                height: 48,
                child: TextButton(
                  onPressed: () => _go(_i - 1),
                  style: TextButton.styleFrom(
                    foregroundColor: Colors.black87,
                    backgroundColor: Colors.black.withValues(alpha: 0.05),
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: Text(widget.backLabel, style: const TextStyle(fontWeight: FontWeight.w600)),
                ),
              ),
              const SizedBox(width: 8),
            ],
            Expanded(
              child: last
                  ? widget.finish
                  : SizedBox(
                      height: 48,
                      child: FilledButton(
                        onPressed: step.ready ? () => _go(_i + 1) : null,
                        style: FilledButton.styleFrom(
                          backgroundColor: color,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                        ),
                        child: Text(widget.nextLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
                      ),
                    ),
            ),
          ],
        ),
      ],
    );
  }
}
