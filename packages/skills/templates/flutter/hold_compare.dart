// Tactile · Hold to Compare (누르고 있으면 원본)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 누르고 있는 동안만 원본(전)을 보여 주고, 손을 떼면 바뀐 모습(후)으로 돌아온다.
// 누를 때 lightImpact. 스크린리더는 두 번 탭으로 켜고 끈다(toggled). 동작 줄이기면 서서히 바뀌지 않고 바로 바뀐다.
//
// HoldCompare(semanticLabel: '보정한 사진', before: Image.asset('raw.jpg'), after: Image.asset('edited.jpg'))
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class HoldCompare extends StatefulWidget {
  const HoldCompare({
    super.key,
    required this.before,
    required this.after,
    required this.semanticLabel,
    this.beforeLabel = '원본',
    this.afterLabel = '적용',
    this.height = 260,
  });

  final Widget before;
  final Widget after;
  final String semanticLabel;
  final String beforeLabel;
  final String afterLabel;
  final double height;

  @override
  State<HoldCompare> createState() => _HoldCompareState();
}

class _HoldCompareState extends State<HoldCompare> {
  bool _holding = false;

  void _down() {
    if (_holding) return;
    HapticFeedback.lightImpact();
    setState(() => _holding = true);
  }

  void _up() {
    if (_holding) setState(() => _holding = false);
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      container: true,
      button: true,
      toggled: _holding,
      label: '${widget.semanticLabel}. 누르고 있으면 ${widget.beforeLabel}',
      onTap: () => setState(() => _holding = !_holding),
      child: ExcludeSemantics(
        child: Listener(
          onPointerDown: (_) => _down(),
          onPointerUp: (_) => _up(),
          onPointerCancel: (_) => _up(),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(24),
            child: SizedBox(
              height: widget.height,
              width: double.infinity,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  widget.after,
                  AnimatedOpacity(
                    opacity: _holding ? 1 : 0,
                    duration: reduce ? Duration.zero : const Duration(milliseconds: 180),
                    child: widget.before,
                  ),
                  Positioned(
                    left: 12,
                    top: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.45), borderRadius: BorderRadius.circular(999)),
                      child: Text(
                        _holding ? widget.beforeLabel : widget.afterLabel,
                        style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ),
                  if (!_holding)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 12,
                      child: Text(
                        '누르고 있으면 ${widget.beforeLabel}',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12, fontWeight: FontWeight.w500),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
