// Tactile · Streaming Text (한 글자씩 나오는 답)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 답을 다 받을 때까지 빈 화면으로 기다리게 하지 않고 한 글자씩 이어서 보여 준다.
// 쓰는 동안 끝에 커서가 깜빡이고, 다 쓰면 커서가 사라지며 selectionClick.
// 스크린리더에는 쓰는 중 한 글자씩 읽히지 않게, 다 쓴 뒤 한 번에 읽힌다. 동작 줄이기면 바로 다 보인다.
//
// StreamingText(text: answer, onDone: () => setState(() => _ready = true))
// 실제 앱에서 서버가 조각을 보내 주면 text 를 이어 붙여 넘긴다. 앞부분이 같으면 이어서 쓴다.
import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class StreamingText extends StatefulWidget {
  const StreamingText({
    super.key,
    required this.text,
    this.charsPerSecond = 40,
    this.play = true,
    this.onDone,
    this.style,
  });

  final String text;
  final double charsPerSecond;

  /// false 면 멈춘 채 지금까지 쓴 만큼만 보인다.
  final bool play;
  final VoidCallback? onDone;
  final TextStyle? style;

  @override
  State<StreamingText> createState() => _StreamingTextState();
}

class _StreamingTextState extends State<StreamingText> {
  late List<String> _chars = widget.text.characters.toList();
  int _n = 0;
  int _ticks = 0;
  Timer? _timer;
  bool _reported = false;

  bool get _done => _n >= _chars.length;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context) && !_done) {
      _n = _chars.length;
      _finishLater();
    }
    _sync();
  }

  @override
  void didUpdateWidget(StreamingText old) {
    super.didUpdateWidget(old);
    if (old.text != widget.text) {
      final next = widget.text.characters.toList();
      // 앞부분이 같으면(서버가 조각을 이어 보낸 경우) 이어서 쓰고, 아니면 처음부터.
      final keeps = widget.text.startsWith(old.text);
      _chars = next;
      if (!keeps) _n = 0;
      _reported = false;
      if (MediaQuery.disableAnimationsOf(context)) {
        _n = _chars.length;
        _finishLater();
      }
    }
    _sync();
  }

  void _sync() {
    final run = widget.play && !_done;
    if (run && _timer == null) {
      _timer = Timer.periodic(Duration(microseconds: (1000000 / widget.charsPerSecond).round()), (_) {
        if (!mounted) return;
        setState(() {
          _ticks++;
          _n = (_n + 1).clamp(0, _chars.length);
        });
        if (_done) {
          _stop();
          _finish();
        }
      });
    } else if (!run) {
      _stop();
    }
  }

  void _stop() {
    _timer?.cancel();
    _timer = null;
  }

  /// 화면을 그리는 중에는 바깥 setState 를 부를 수 없어 다음 프레임에 알린다.
  void _finishLater() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _finish();
      });

  void _finish() {
    if (_reported || _chars.isEmpty) return;
    _reported = true;
    if (!MediaQuery.disableAnimationsOf(context)) HapticFeedback.selectionClick();
    widget.onDone?.call();
  }

  @override
  void dispose() {
    _stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final style = DefaultTextStyle.of(context).style.merge(widget.style);
    // 커서는 따로 애니메이션을 돌리지 않고 글자 박자에 맞춰 깜빡인다(다 쓰면 멈춘다).
    final caretOn = !_done && (_ticks ~/ 10).isEven;
    return Semantics(
      container: true,
      liveRegion: _done,
      label: _done ? widget.text : '답을 쓰는 중',
      child: ExcludeSemantics(
        child: Text.rich(
          TextSpan(
            text: _chars.take(_n).join(),
            children: [
              if (!_done) TextSpan(text: '▍', style: TextStyle(color: (style.color ?? Colors.black).withValues(alpha: caretOn ? 1 : 0))),
            ],
          ),
          style: style,
        ),
      ),
    );
  }
}
