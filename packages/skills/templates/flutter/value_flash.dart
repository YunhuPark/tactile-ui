// Tactile · Live Value Flash (실시간 숫자 깜빡임)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·6 — 값이 바뀌면 오르면 빨강, 내리면 파랑(국내 시세 관례, up·down 으로 바꿀 수 있음)으로
// 바탕이 번쩍였다 가라앉고 ▲/▼ 와 차이가 잠깐 붙는다. 바뀔 때 selectionClick.
// 색만으로 알리지 않게 화살표와 글로도 알리고, 스크린리더에는 liveRegion 으로 읽어 준다.
//
// ValueFlash(value: price, semanticLabel: '현재가', format: (v) => '${v.toStringAsFixed(0)}원')
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class ValueFlash extends StatefulWidget {
  const ValueFlash({
    super.key,
    required this.value,
    required this.semanticLabel,
    this.format,
    this.formatDiff,
    this.up = const Color(0xFFF04452),
    this.down = const Color(0xFF3182F6),
    this.style,
    this.flash = const Duration(milliseconds: 700),
  });

  final num value;
  final String semanticLabel;
  final String Function(num value)? format;

  /// 차이를 쓰는 방법. 없으면 format. 예: 등락률이면 (d) => '${d.toStringAsFixed(1)}%p'
  final String Function(num diff)? formatDiff;
  final Color up;
  final Color down;
  final TextStyle? style;
  final Duration flash;

  @override
  State<ValueFlash> createState() => _ValueFlashState();
}

class _ValueFlashState extends State<ValueFlash> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: widget.flash, value: 1);
  int _dir = 0; // 1 오름, -1 내림, 0 아직 안 바뀜
  num _diff = 0;

  String _fmt(num v) => widget.format?.call(v) ?? v.toString();
  String _fmtDiff(num d) => widget.formatDiff?.call(d) ?? _fmt(d);

  @override
  void didUpdateWidget(ValueFlash old) {
    super.didUpdateWidget(old);
    final d = widget.value - old.value;
    if (d == 0) return;
    HapticFeedback.selectionClick();
    setState(() {
      _dir = d > 0 ? 1 : -1;
      _diff = d.abs();
    });
    if (MediaQuery.disableAnimationsOf(context)) {
      _c.value = 1;
    } else {
      _c.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final base = DefaultTextStyle.of(context).style.merge(widget.style);
    final color = _dir == 0 ? base.color : (_dir > 0 ? widget.up : widget.down);
    final said = _dir == 0
        ? '${widget.semanticLabel} ${_fmt(widget.value)}'
        : '${widget.semanticLabel} ${_fmt(widget.value)}, ${_dir > 0 ? '올라서' : '내려서'} ${_fmtDiff(_diff)}';
    return Semantics(
      container: true,
      liveRegion: _dir != 0,
      label: said,
      child: ExcludeSemantics(
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, child) => DecoratedBox(
            decoration: BoxDecoration(
              color: _dir == 0 ? Colors.transparent : color!.withValues(alpha: 0.28 * (1 - _c.value)),
              borderRadius: BorderRadius.circular(8),
            ),
            child: child,
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(_fmt(widget.value), style: base.copyWith(color: color, fontFeatures: const [FontFeature.tabularFigures()])),
                if (_dir != 0) ...[
                  const SizedBox(width: 6),
                  Text(
                    '${_dir > 0 ? '▲' : '▼'} ${_fmtDiff(_diff)}',
                    style: base.copyWith(color: color, fontSize: (base.fontSize ?? 14) * 0.75, fontWeight: FontWeight.w600),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
