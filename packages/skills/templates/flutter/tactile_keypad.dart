// Tactile · Tactile Keypad & PIN Input (숫자 키패드 + 통통 튀는 PIN 점)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 키를 누르면 깊이감 있게 들어가고(lightImpact), 점은 스프링으로 튀며 채워진다.
// 다 채우면 onCompleted, 틀렸다면 shake() 로 흔들고 지운다(mediumImpact).
//
// final pin = GlobalKey<PinInputState>();
// PinInput(key: pin, length: 6, onCompleted: (code) async { if (!await api.verify(code)) pin.currentState!.shake(); })
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

/// PIN 점 줄 + 키패드를 묶은 완성형 위젯.
class PinInput extends StatefulWidget {
  const PinInput({
    super.key,
    this.length = 6,
    required this.onCompleted,
    this.title = '비밀번호를 입력해 주세요',
    this.color,
    this.shuffle = false,
    this.squash = false,
    this.spring = const SpringDescription(mass: 1, stiffness: 400, damping: 18),
  });

  final int length;
  final ValueChanged<String> onCompleted;
  final String title;
  final Color? color;

  /// 보안 키패드: 숫자 배열을 섞는다.
  final bool shuffle;

  /// Bouncy 페르소나의 부피 보존 눌림: scaleY 0.9, scaleX 1/0.9. 감속 설정에서는 끈다.
  final bool squash;
  final SpringDescription spring;

  @override
  State<PinInput> createState() => PinInputState();
}

class PinInputState extends State<PinInput> with SingleTickerProviderStateMixin {
  String _code = '';
  late final AnimationController _shake =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  late final List<int> _digits = [for (var i = 1; i <= 9; i++) i, 0]..shuffleIf(widget.shuffle);

  String get code => _code;

  /// 틀렸을 때: 흔들고 입력을 비운다.
  Future<void> shake() async {
    HapticFeedback.mediumImpact();
    if (!MediaQuery.disableAnimationsOf(context)) await _shake.forward(from: 0);
    if (mounted) setState(() => _code = '');
  }

  void clear() => setState(() => _code = '');

  void _input(int d) {
    if (_code.length >= widget.length) return;
    setState(() => _code += '$d');
    if (_code.length == widget.length) {
      HapticFeedback.heavyImpact();
      widget.onCompleted(_code);
    }
  }

  void _delete() {
    if (_code.isEmpty) return;
    setState(() => _code = _code.substring(0, _code.length - 1));
  }

  @override
  void dispose() {
    _shake.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? Theme.of(context).colorScheme.primary;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(widget.title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
        const SizedBox(height: 24),
        AnimatedBuilder(
          animation: _shake,
          builder: (context, child) => Transform.translate(
            offset: Offset(math.sin(_shake.value * math.pi * 6) * 12 * (1 - _shake.value), 0),
            child: child,
          ),
          child: Semantics(
            liveRegion: true,
            label: '${widget.length}자리 중 ${_code.length}자리 입력됨',
            excludeSemantics: true,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < widget.length; i++)
                  _PinDot(filled: i < _code.length, color: color, spring: widget.spring),
              ],
            ),
          ),
        ),
        const SizedBox(height: 40),
        TactileKeypad(digits: _digits, onDigit: _input, onDelete: _delete, squash: widget.squash),
      ],
    );
  }
}

extension on List<int> {
  void shuffleIf(bool yes) {
    if (!yes) return;
    // 0 은 맨 아래 가운데 고정이 익숙하므로 1~9 만 섞는다.
    final head = sublist(0, 9)..shuffle();
    setRange(0, 9, head);
  }
}

class _PinDot extends StatefulWidget {
  const _PinDot({required this.filled, required this.color, required this.spring});
  final bool filled;
  final Color color;
  final SpringDescription spring;

  @override
  State<_PinDot> createState() => _PinDotState();
}

class _PinDotState extends State<_PinDot> with SingleTickerProviderStateMixin {
  // 1 = 기본 크기. 채워질 때 0.4 에서 스프링으로 튀어 오른다.
  late final AnimationController _scale = AnimationController.unbounded(vsync: this, value: 1);

  @override
  void didUpdateWidget(_PinDot old) {
    super.didUpdateWidget(old);
    if (widget.filled && !old.filled && !MediaQuery.disableAnimationsOf(context)) {
      _scale.animateWith(SpringSimulation(widget.spring, 0.4, 1, 0));
    }
  }

  @override
  void dispose() {
    _scale.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: ScaleTransition(
        scale: _scale,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 120),
          width: 14,
          height: 14,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: widget.filled ? widget.color : const Color(0x1F000000),
          ),
        ),
      ),
    );
  }
}

/// 3×4 숫자 키패드 단품. 키 레이아웃은 [digits] 10개(마지막이 맨 아래 가운데).
class TactileKeypad extends StatelessWidget {
  const TactileKeypad({
    super.key,
    this.digits = const [1, 2, 3, 4, 5, 6, 7, 8, 9, 0],
    required this.onDigit,
    required this.onDelete,
    this.keyHeight = 64,
    this.squash = false,
  }) : assert(digits.length == 10);

  final List<int> digits;
  final ValueChanged<int> onDigit;
  final VoidCallback onDelete;
  final double keyHeight;

  /// Bouncy 페르소나의 부피 보존 눌림 (PinInput.squash).
  final bool squash;

  @override
  Widget build(BuildContext context) {
    Widget row(List<Widget> keys) => Row(children: [for (final k in keys) Expanded(child: k)]);
    _Key digit(int d) => _Key(label: '$d', semanticLabel: '$d', onTap: () => onDigit(d), height: keyHeight, squash: squash);
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        for (var r = 0; r < 3; r++) row([for (var c = 0; c < 3; c++) digit(digits[r * 3 + c])]),
        row([
          SizedBox(height: keyHeight),
          digit(digits[9]),
          _Key(icon: Icons.backspace_outlined, semanticLabel: '지우기', onTap: onDelete, height: keyHeight, squash: squash),
        ]),
      ],
    );
  }
}

class _Key extends StatefulWidget {
  const _Key({this.label, this.icon, required this.semanticLabel, required this.onTap, required this.height, required this.squash});
  final String? label;
  final IconData? icon;
  final String semanticLabel;
  final VoidCallback onTap;
  final double height;
  final bool squash;

  @override
  State<_Key> createState() => _KeyState();
}

class _KeyState extends State<_Key> {
  bool _down = false;

  void _set(bool v) => setState(() => _down = v);

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      button: true,
      label: widget.semanticLabel,
      onTap: widget.onTap,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        onTapDown: (_) {
          HapticFeedback.lightImpact();
          _set(true);
        },
        onTapUp: (_) {
          _set(false);
          widget.onTap();
        },
        onTapCancel: () => _set(false),
        child: SizedBox(
          height: widget.height,
          child: Center(
            child: AnimatedContainer(
              duration: Duration(milliseconds: reduce ? 0 : 90),
              curve: Curves.easeOut,
              width: 64,
              height: 64,
              transform: Matrix4.diagonal3Values(
                _down && !(widget.squash && reduce) ? (widget.squash ? 1 / 0.9 : 0.9) : 1,
                _down && !(widget.squash && reduce) ? 0.9 : 1,
                1,
              ),
              transformAlignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _down ? const Color(0x14000000) : const Color(0x00000000),
              ),
              alignment: Alignment.center,
              child: widget.icon != null
                  ? Icon(widget.icon, size: 26)
                  : Text(widget.label!, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w600)),
            ),
          ),
        ),
      ),
    );
  }
}
