// Tactile · Wheel Picker (돌려서 고르는 날짜·시간)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 던지면 관성으로 돌다가 한 칸에 걸리고, 칸이 바뀔 때마다 selectionClick.
// 열마다 따로 돌고, 보이는 칸을 누르면 그 칸이 가운데로 온다. 스크린리더는 '늘리기/줄이기' 동작으로 고른다.
//
// WheelPicker(
//   columns: const [['오늘', '내일'], ['오전 9시', '오전 10시']],
//   labels: const ['날짜', '시간'],
//   onChanged: (picked) => setState(() => when = picked), // [0, 1] = 오늘, 오전 10시
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class WheelPicker extends StatefulWidget {
  const WheelPicker({
    super.key,
    required this.columns,
    required this.labels,
    required this.onChanged,
    this.initial,
    this.visible = 5,
    this.itemExtent = 44,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  })  : assert(columns.length == labels.length),
        assert(visible % 2 == 1);

  final List<List<String>> columns;

  /// 스크린리더가 읽는 열 이름.
  final List<String> labels;

  /// 열마다 고른 칸의 번호.
  final ValueChanged<List<int>> onChanged;

  /// 처음에 골라 둘 칸. 나중에 바꿔도 바퀴는 따라 움직이지 않는다.
  final List<int>? initial;

  /// 한 번에 보이는 칸 수(홀수).
  final int visible;
  final double itemExtent;

  /// 칸에 걸리는 힘.
  final SpringDescription spring;

  @override
  State<WheelPicker> createState() => _WheelPickerState();
}

class _WheelPickerState extends State<WheelPicker> {
  late final List<int> _picked = [...widget.initial ?? List.filled(widget.columns.length, 0)];

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: widget.itemExtent * widget.visible,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Container(
            height: widget.itemExtent,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.onSurface.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(14),
            ),
          ),
          Row(
            children: [
              for (var c = 0; c < widget.columns.length; c++)
                Expanded(
                  child: _Wheel(
                    items: widget.columns[c],
                    label: widget.labels[c],
                    start: _picked[c],
                    extent: widget.itemExtent,
                    spring: widget.spring,
                    onPick: (i) {
                      _picked[c] = i;
                      widget.onChanged([..._picked]);
                    },
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Wheel extends StatefulWidget {
  const _Wheel({
    required this.items,
    required this.label,
    required this.start,
    required this.extent,
    required this.spring,
    required this.onPick,
  });

  final List<String> items;
  final String label;
  final int start;
  final double extent;
  final SpringDescription spring;
  final ValueChanged<int> onPick;

  @override
  State<_Wheel> createState() => _WheelState();
}

class _WheelState extends State<_Wheel> {
  late final FixedExtentScrollController _scroll = FixedExtentScrollController(initialItem: widget.start);
  late int _index = widget.start;

  int get _last => widget.items.length - 1;

  void _go(int i) {
    final to = i.clamp(0, _last);
    if (MediaQuery.disableAnimationsOf(context)) {
      _scroll.jumpToItem(to);
    } else {
      _scroll.animateToItem(to, duration: const Duration(milliseconds: 320), curve: Curves.easeOutCubic);
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      label: widget.label,
      value: widget.items[_index],
      increasedValue: _index < _last ? widget.items[_index + 1] : null,
      decreasedValue: _index > 0 ? widget.items[_index - 1] : null,
      onIncrease: _index < _last ? () => _go(_index + 1) : null,
      onDecrease: _index > 0 ? () => _go(_index - 1) : null,
      child: ExcludeSemantics(
        child: LayoutBuilder(
          builder: (context, box) => GestureDetector(
            // 보이는 칸을 누르면 그 칸이 가운데로 온다.
            onTapUp: (d) => _go(_index + ((d.localPosition.dy - box.maxHeight / 2) / widget.extent).round()),
            child: ListWheelScrollView.useDelegate(
              controller: _scroll,
              itemExtent: widget.extent,
              physics: _SpringWheelPhysics(widget.spring),
              diameterRatio: 1.6,
              overAndUnderCenterOpacity: 0.42,
              onSelectedItemChanged: (i) {
                HapticFeedback.selectionClick();
                setState(() => _index = i);
                widget.onPick(i);
              },
              childDelegate: ListWheelChildBuilderDelegate(
                childCount: widget.items.length,
                builder: (context, i) => Center(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      widget.items[i],
                      maxLines: 1,
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 한 칸에 걸리되, 걸리는 힘을 브랜드 스프링으로 바꾼다.
class _SpringWheelPhysics extends FixedExtentScrollPhysics {
  const _SpringWheelPhysics(this._spring, {super.parent});

  final SpringDescription _spring;

  @override
  _SpringWheelPhysics applyTo(ScrollPhysics? ancestor) => _SpringWheelPhysics(_spring, parent: buildParent(ancestor));

  @override
  SpringDescription get spring => _spring;
}
