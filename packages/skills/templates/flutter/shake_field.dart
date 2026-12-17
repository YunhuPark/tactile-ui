// Tactile · Shake Field (잘못 적으면 알려 주는 칸)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 틀린 칸이 스스로 흔들리고(mediumImpact) 무엇을 고칠지 바로 아래에 적는다.
// 고치기 시작하면 곧바로 원래대로 돌아온다. '애니메이션 줄이기'면 흔들지 않고 글자와 색으로만 알린다.
//
// final _name = GlobalKey<ShakeFieldState>();
// ShakeField(key: _name, label: '이름', validator: (v) => v.trim().isEmpty ? '이름을 적어 주세요' : null)
// if (!_name.currentState!.validate()) return;   // 틀리면 흔들리며 그 칸으로 옮겨 간다
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class ShakeField extends StatefulWidget {
  const ShakeField({
    super.key,
    required this.label,
    required this.validator,
    this.hint,
    this.controller,
    this.color,
    this.keyboardType,
    this.obscureText = false,
    this.onChanged,
    this.spring = const SpringDescription(mass: 1, stiffness: 1400, damping: 18),
  });

  final String label;
  final String? hint;

  /// 고쳐야 할 점을 돌려준다. 문제가 없으면 null.
  final String? Function(String value) validator;
  final TextEditingController? controller;
  final Color? color;
  final TextInputType? keyboardType;
  final bool obscureText;
  final ValueChanged<String>? onChanged;

  /// 흔들림. 뻣뻣하고 감쇠가 작아 짧게 여러 번 떤다.
  final SpringDescription spring;

  @override
  State<ShakeField> createState() => ShakeFieldState();
}

class ShakeFieldState extends State<ShakeField> with SingleTickerProviderStateMixin {
  late final TextEditingController _text = widget.controller ?? TextEditingController();
  final _focus = FocusNode();
  late final AnimationController _x = AnimationController.unbounded(vsync: this);
  String? _error;

  String get value => _text.text;
  String? get error => _error;

  /// 맞으면 true. 틀리면 칸을 흔들고 이유를 적은 뒤 false.
  bool validate() {
    final error = widget.validator(_text.text);
    setState(() => _error = error);
    if (error == null) return true;
    HapticFeedback.mediumImpact();
    _focus.requestFocus();
    // 제자리에서 옆으로 툭 친 것처럼: 시작·목표는 0, 처음 속도만 준다.
    if (!MediaQuery.disableAnimationsOf(context)) {
      _x.animateWith(SpringSimulation(widget.spring, 0, 0, 420));
    }
    return false;
  }

  @override
  void dispose() {
    if (widget.controller == null) _text.dispose();
    _focus.dispose();
    _x.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    OutlineInputBorder border(Color color, double width) =>
        OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: color, width: width));
    return AnimatedBuilder(
      animation: _x,
      builder: (context, child) => Transform.translate(offset: Offset(_x.value, 0), child: child),
      child: TextField(
        controller: _text,
        focusNode: _focus,
        keyboardType: widget.keyboardType,
        obscureText: widget.obscureText,
        onChanged: (v) {
          if (_error != null) setState(() => _error = null);
          widget.onChanged?.call(v);
        },
        decoration: InputDecoration(
          labelText: widget.label,
          hintText: widget.hint,
          errorText: _error,
          filled: true,
          fillColor: _error == null ? scheme.onSurface.withValues(alpha: 0.04) : scheme.error.withValues(alpha: 0.06),
          border: border(Colors.transparent, 1),
          enabledBorder: border(Colors.transparent, 1),
          focusedBorder: border(widget.color ?? scheme.primary, 2),
          errorBorder: border(scheme.error, 1.5),
          focusedErrorBorder: border(scheme.error, 2),
        ),
      ),
    );
  }
}
