// Tactile Starter Kit · Security & Onboarding Auth
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: 스텝 진행률 모핑 바 + Spring Toggle(약관) + Tactile Keypad(PIN 만들기·확인)
//       + Morphing Action Button(가입 요청) + 성공 파동 모션
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const SecureOnboardingApp());
// 실제 앱에서는 SecureOnboardingFlow(onSubmit: (pin) async => api.signUp(pin), onDone: ...) 만 가져다 쓴다.
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'morphing_action_button.dart';
import 'spring_toggle.dart';
import 'tactile_keypad.dart';

const kAuthBrand = Color(0xFF3182F6);

class SecureOnboardingApp extends StatelessWidget {
  const SecureOnboardingApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Auth',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kAuthBrand, primary: kAuthBrand)),
      home: Scaffold(
        body: SafeArea(
          child: SecureOnboardingFlow(
            onSubmit: (_) => Future<void>.delayed(const Duration(milliseconds: 1200)),
          ),
        ),
      ),
    );
  }
}

/// 약관 → PIN 만들기 → PIN 확인 → 가입 → 완료(파동) 4단계 흐름.
class SecureOnboardingFlow extends StatefulWidget {
  const SecureOnboardingFlow({super.key, required this.onSubmit, this.onDone, this.pinLength = 6});

  /// 확인까지 마친 PIN 으로 가입을 요청한다. 예외를 던지면 버튼이 실패 상태로 흔들린다.
  final Future<void> Function(String pin) onSubmit;
  final VoidCallback? onDone;
  final int pinLength;

  @override
  State<SecureOnboardingFlow> createState() => SecureOnboardingFlowState();
}

class SecureOnboardingFlowState extends State<SecureOnboardingFlow> {
  static const steps = 4;
  int _step = 0;
  bool _forward = true;
  final _agree = <String, bool>{'service': false, 'privacy': false, 'marketing': false};
  String _pin = '';
  final _confirm = GlobalKey<PinInputState>();

  int get step => _step;
  bool get _required => _agree['service']! && _agree['privacy']!;

  void _go(int next) {
    HapticFeedback.selectionClick();
    setState(() {
      _forward = next > _step;
      _step = next;
    });
  }

  void _toggleAll(bool v) => setState(() => _agree.updateAll((key, old) => v));

  @override
  Widget build(BuildContext context) {
    final done = _step == steps;
    return Column(
      children: [
        SizedBox(
          height: 56,
          child: Row(
            children: [
              if (_step > 0 && !done)
                IconButton(
                  tooltip: '이전 단계',
                  onPressed: () => _go(_step == 2 ? 1 : _step - 1),
                  icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
                )
              else
                const SizedBox(width: 48),
              Expanded(child: StepProgressBar(step: done ? steps : _step + 1, total: steps)),
              const SizedBox(width: 48),
            ],
          ),
        ),
        Expanded(
          child: AnimatedSwitcher(
            duration: Duration(milliseconds: MediaQuery.disableAnimationsOf(context) ? 0 : 280),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeInCubic,
            transitionBuilder: (child, anim) {
              final incoming = child.key == ValueKey(_step);
              final dx = (incoming ? 1 : -1) * (_forward ? 0.25 : -0.25);
              return FadeTransition(
                opacity: anim,
                child: SlideTransition(
                  position: Tween(begin: Offset(dx, 0), end: Offset.zero).animate(anim),
                  child: child,
                ),
              );
            },
            child: KeyedSubtree(key: ValueKey(_step), child: _page()),
          ),
        ),
      ],
    );
  }

  Widget _page() {
    switch (_step) {
      case 0:
        return _Terms(
          agree: _agree,
          onChanged: (k, v) => setState(() => _agree[k] = v),
          onAll: _toggleAll,
          onNext: _required ? () => _go(1) : null,
        );
      case 1:
        return _PinPage(
          child: PinInput(
            length: widget.pinLength,
            title: '비밀번호 ${widget.pinLength}자리를 만들어 주세요',
            shuffle: true,
            onCompleted: (code) {
              _pin = code;
              Timer(const Duration(milliseconds: 220), () {
                if (mounted) _go(2);
              });
            },
          ),
        );
      case 2:
        return _PinPage(
          child: PinInput(
            key: _confirm,
            length: widget.pinLength,
            title: '한 번 더 입력해 주세요',
            shuffle: true,
            onCompleted: (code) {
              if (code == _pin) {
                Timer(const Duration(milliseconds: 220), () {
                  if (mounted) _go(3);
                });
              } else {
                _confirm.currentState?.shake();
              }
            },
          ),
        );
      case 3:
        return _Submit(
          onSubmit: () => widget.onSubmit(_pin),
          onSuccess: () => Timer(const Duration(milliseconds: 600), () {
            if (!mounted) return;
            setState(() {
              _forward = true;
              _step = steps;
            });
          }),
        );
      default:
        return SuccessRipple(title: '가입이 끝났어요', subtitle: '이제 비밀번호로 안전하게 로그인할 수 있어요', onDone: widget.onDone);
    }
  }
}

/// 단계 진행률 바: 채움이 스프링으로 늘어나고, 현재 단계 표시가 알약에서 점으로 모핑된다.
class StepProgressBar extends StatefulWidget {
  const StepProgressBar({
    super.key,
    required this.step,
    required this.total,
    this.color = kAuthBrand,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  });

  /// 1..total
  final int step;
  final int total;
  final Color color;
  final SpringDescription spring;

  @override
  State<StepProgressBar> createState() => _StepProgressBarState();
}

class _StepProgressBarState extends State<StepProgressBar> with SingleTickerProviderStateMixin {
  late final AnimationController _p = AnimationController.unbounded(vsync: this, value: widget.step / widget.total);

  @override
  void didUpdateWidget(StepProgressBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = widget.step / widget.total;
    if (MediaQuery.disableAnimationsOf(context)) {
      _p.value = target;
    } else {
      _p.animateWith(SpringSimulation(widget.spring, _p.value, target, 0));
    }
  }

  @override
  void dispose() {
    _p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '${widget.total}단계 중 ${widget.step}단계',
      excludeSemantics: true,
      child: SizedBox(
        height: 6,
        child: AnimatedBuilder(
          animation: _p,
          builder: (context, _) => LayoutBuilder(
            builder: (context, c) => Stack(
              children: [
                Container(decoration: BoxDecoration(color: const Color(0x14000000), borderRadius: BorderRadius.circular(3))),
                Container(
                  width: (c.maxWidth * _p.value).clamp(6.0, c.maxWidth),
                  decoration: BoxDecoration(color: widget.color, borderRadius: BorderRadius.circular(3)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Terms extends StatelessWidget {
  const _Terms({required this.agree, required this.onChanged, required this.onAll, required this.onNext});
  final Map<String, bool> agree;
  final void Function(String key, bool value) onChanged;
  final ValueChanged<bool> onAll;
  final VoidCallback? onNext;

  static const _labels = {
    'service': ('서비스 이용약관', true),
    'privacy': ('개인정보 수집·이용', true),
    'marketing': ('혜택 소식 받기', false),
  };

  @override
  Widget build(BuildContext context) {
    final all = agree.values.every((v) => v);
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('약관에 동의해 주세요', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
          const SizedBox(height: 28),
          _Row(label: '모두 동의', bold: true, value: all, onChanged: onAll),
          const Divider(height: 24),
          for (final e in _labels.entries)
            _Row(
              label: '${e.value.$1} ${e.value.$2 ? '(필수)' : '(선택)'}',
              value: agree[e.key]!,
              onChanged: (v) => onChanged(e.key, v),
            ),
          const Spacer(),
          SizedBox(
            width: double.infinity,
            height: 56,
            child: FilledButton(
              onPressed: onNext,
              style: FilledButton.styleFrom(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
              child: const Text('다음', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({required this.label, required this.value, required this.onChanged, this.bold = false});
  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: TextStyle(fontSize: bold ? 18 : 16, fontWeight: bold ? FontWeight.w700 : FontWeight.w500)),
          ),
          SpringToggle(value: value, onChanged: onChanged, semanticLabel: label),
        ],
      ),
    );
  }
}

class _PinPage extends StatelessWidget {
  const _PinPage({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Align(alignment: Alignment.bottomCenter, child: Padding(padding: const EdgeInsets.only(bottom: 24), child: child));
  }
}

class _Submit extends StatelessWidget {
  const _Submit({required this.onSubmit, required this.onSuccess});
  final Future<void> Function() onSubmit;
  final VoidCallback onSuccess;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('거의 다 됐어요', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
          const SizedBox(height: 12),
          const Text('버튼을 누르면 가입을 마치고 비밀번호를 등록해요.', style: TextStyle(fontSize: 16, color: Color(0x8A000000))),
          const Spacer(),
          MorphingActionButton(
            label: '가입 완료하기',
            successLabel: '가입 완료',
            onPressed: () async {
              await onSubmit();
              onSuccess();
            },
          ),
        ],
      ),
    );
  }
}

/// 성공 화면: 체크 원에서 파동 세 겹이 퍼져 나간다. 처음 한 번 heavyImpact.
class SuccessRipple extends StatefulWidget {
  const SuccessRipple({super.key, required this.title, this.subtitle, this.onDone, this.color = kAuthBrand});
  final String title;
  final String? subtitle;
  final VoidCallback? onDone;
  final Color color;

  @override
  State<SuccessRipple> createState() => _SuccessRippleState();
}

class _SuccessRippleState extends State<SuccessRipple> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1800));

  @override
  void initState() {
    super.initState();
    HapticFeedback.heavyImpact();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
    } else if (!_c.isAnimating && _c.value == 0) {
      _c.forward();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: widget.subtitle == null ? widget.title : '${widget.title}, ${widget.subtitle}',
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            const Spacer(),
            SizedBox(
              width: 220,
              height: 220,
              child: AnimatedBuilder(
                animation: _c,
                builder: (context, _) => CustomPaint(
                  painter: _RipplePainter(_c.value, widget.color),
                  child: Center(
                    child: Transform.scale(
                      scale: Curves.elasticOut.transform((_c.value * 2.2).clamp(0.0, 1.0)),
                      child: Container(
                        width: 84,
                        height: 84,
                        decoration: BoxDecoration(color: widget.color, shape: BoxShape.circle),
                        child: const Icon(Icons.check_rounded, color: Colors.white, size: 48),
                      ),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 24),
            ExcludeSemantics(child: Text(widget.title, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800))),
            if (widget.subtitle != null) ...[
              const SizedBox(height: 8),
              ExcludeSemantics(
                child: Text(widget.subtitle!, textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, color: Color(0x8A000000))),
              ),
            ],
            const Spacer(),
            if (widget.onDone != null)
              SizedBox(
                width: double.infinity,
                height: 56,
                child: FilledButton(onPressed: widget.onDone, child: const Text('시작하기')),
              ),
          ],
        ),
      ),
    );
  }
}

class _RipplePainter extends CustomPainter {
  _RipplePainter(this.t, this.color);
  final double t;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    for (var i = 0; i < 3; i++) {
      final p = ((t - i * 0.18) / 0.64).clamp(0.0, 1.0);
      if (p == 0 || p == 1) continue;
      final r = 42 + (size.width / 2 - 42) * Curves.easeOutCubic.transform(p);
      canvas.drawCircle(
        center,
        r,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3 * (1 - p) + 0.5
          ..color = color.withValues(alpha: 0.5 * (1 - p)),
      );
    }
  }

  @override
  bool shouldRepaint(_RipplePainter old) => old.t != t;
}
