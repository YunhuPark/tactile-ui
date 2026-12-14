// Tactile · Dynamic Island / Floating Pill (상단 진행 상황 알약)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·5 — 배달·업로드·타이머 같은 진행 상황이 화면 위 알약에 머문다.
// 크기는 스프링으로 늘었다 줄고(작게 ↔ 펼침), 탭하면 펼쳐지며 lightImpact, 완료되면 heavyImpact.
// 스크린리더에는 liveRegion 으로 상태 문장을 읽어 준다.
//
// final pill = FloatingPillController();
// FloatingPillHost(controller: pill, child: Scaffold(...))
// pill.show(const PillContent(icon: Icons.delivery_dining_rounded, title: '배달 중', detail: '12분 후 도착', progress: 0.4));
// pill.update(progress: 0.8, detail: '3분 후 도착');  pill.complete('도착했어요');  pill.hide();
import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class PillContent {
  const PillContent({required this.icon, required this.title, this.detail, this.progress, this.done = false});
  final IconData icon;
  final String title;
  final String? detail;

  /// 0..1, null 이면 진행률 표시 없음.
  final double? progress;
  final bool done;

  PillContent copyWith({String? title, String? detail, double? progress, bool? done}) => PillContent(
        icon: icon,
        title: title ?? this.title,
        detail: detail ?? this.detail,
        progress: progress ?? this.progress,
        done: done ?? this.done,
      );
}

class FloatingPillController extends ChangeNotifier {
  PillContent? _content;
  bool _expanded = false;
  Timer? _autoHide;

  PillContent? get content => _content;
  bool get expanded => _expanded;
  bool get visible => _content != null;

  void show(PillContent content, {bool expanded = false}) {
    _autoHide?.cancel();
    _content = content;
    _expanded = expanded;
    notifyListeners();
  }

  void update({String? title, String? detail, double? progress}) {
    if (_content == null) return;
    _content = _content!.copyWith(title: title, detail: detail, progress: progress);
    notifyListeners();
  }

  /// 완료: 펼쳐서 알리고 [hideAfter] 뒤에 사라진다.
  void complete(String title, {String? detail, Duration hideAfter = const Duration(seconds: 3)}) {
    if (_content == null) return;
    HapticFeedback.heavyImpact();
    _content = _content!.copyWith(title: title, detail: detail, progress: 1, done: true);
    _expanded = true;
    notifyListeners();
    _autoHide?.cancel();
    _autoHide = Timer(hideAfter, hide);
  }

  void toggle() {
    if (_content == null) return;
    HapticFeedback.lightImpact();
    _expanded = !_expanded;
    notifyListeners();
  }

  void hide() {
    _autoHide?.cancel();
    _content = null;
    _expanded = false;
    notifyListeners();
  }

  @override
  void dispose() {
    _autoHide?.cancel();
    super.dispose();
  }
}

class FloatingPillHost extends StatefulWidget {
  const FloatingPillHost({
    super.key,
    required this.controller,
    required this.child,
    this.color,
    this.spring = const SpringDescription(mass: 1, stiffness: 400, damping: 26),
  });

  final FloatingPillController controller;
  final Widget child;

  /// 진행률·완료 색.
  final Color? color;
  final SpringDescription spring;

  @override
  State<FloatingPillHost> createState() => _FloatingPillHostState();
}

class _FloatingPillHostState extends State<FloatingPillHost> with TickerProviderStateMixin {
  static const _hidden = Size(80, 30);
  static const _compact = Size(210, 38);
  static const _expanded = Size(340, 96);

  late final AnimationController _w = AnimationController.unbounded(vsync: this, value: _hidden.width);
  late final AnimationController _h = AnimationController.unbounded(vsync: this, value: _hidden.height);
  late final AnimationController _o = AnimationController(vsync: this, duration: const Duration(milliseconds: 160));
  PillContent? _shown; // 사라지는 동안에도 내용을 그린다

  FloatingPillController get _c => widget.controller;

  @override
  void initState() {
    super.initState();
    _c.addListener(_sync);
  }

  @override
  void didUpdateWidget(FloatingPillHost oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_sync);
      widget.controller.addListener(_sync);
    }
  }

  void _sync() {
    final target = !_c.visible ? _hidden : (_c.expanded ? _expanded : _compact);
    final reduce = MediaQuery.disableAnimationsOf(context);
    if (reduce) {
      _w.value = target.width;
      _h.value = target.height;
    } else {
      _w.animateWith(SpringSimulation(widget.spring, _w.value, target.width, _w.velocity));
      _h.animateWith(SpringSimulation(widget.spring, _h.value, target.height, _h.velocity));
    }
    if (_c.visible) {
      _shown = _c.content;
      _o.forward();
    } else {
      _o.reverse().whenComplete(() {
        if (mounted && !_c.visible) setState(() => _shown = null);
      });
    }
    setState(() {});
  }

  @override
  void dispose() {
    _c.removeListener(_sync);
    _w.dispose();
    _h.dispose();
    _o.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top + 8;
    final accent = widget.color ?? Theme.of(context).colorScheme.primary;
    final content = _shown;
    return Stack(
      children: [
        widget.child,
        if (content != null)
          Positioned(
            top: top,
            left: 0,
            right: 0,
            child: Center(
              child: AnimatedBuilder(
                animation: Listenable.merge([_w, _h, _o]),
                builder: (context, _) {
                  final w = math.max(0.0, _w.value);
                  final h = math.max(0.0, _h.value);
                  final open = ((h - _compact.height) / (_expanded.height - _compact.height)).clamp(0.0, 1.0);
                  return Opacity(
                    opacity: _o.value,
                    child: Semantics(
                      liveRegion: true,
                      button: true,
                      label: [content.title, if (content.detail != null) content.detail!].join(', '),
                      onTap: _c.toggle,
                      excludeSemantics: true,
                      child: GestureDetector(
                        onTap: _c.toggle,
                        child: Container(
                          width: w,
                          height: h,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(color: Colors.black, borderRadius: BorderRadius.circular(math.min(h / 2, 28))),
                          clipBehavior: Clip.antiAlias,
                          // 스프링 오버슈트로 잠깐 더 커지거나 작아져도 내용 배치가 깨지지 않도록 제약을 푼다.
                          child: OverflowBox(
                            minWidth: 0,
                            minHeight: 0,
                            maxWidth: double.infinity,
                            maxHeight: double.infinity,
                            alignment: Alignment.center,
                            child: SizedBox(
                              width: math.max(0.0, w - 28),
                              child: open < 0.5
                                  ? Opacity(opacity: 1 - open * 2, child: _CompactRow(content: content, accent: accent))
                                  : Opacity(opacity: (open - 0.5) * 2, child: _ExpandedBody(content: content, accent: accent)),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
      ],
    );
  }
}

class _CompactRow extends StatelessWidget {
  const _CompactRow({required this.content, required this.accent});
  final PillContent content;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(content.done ? Icons.check_circle_rounded : content.icon, color: accent, size: 18),
        const SizedBox(width: 8),
        Expanded(
          child: Text(content.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600)),
        ),
        if (content.progress != null && !content.done)
          SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(value: content.progress, strokeWidth: 2.4, color: accent, backgroundColor: Colors.white24),
          ),
      ],
    );
  }
}

class _ExpandedBody extends StatelessWidget {
  const _ExpandedBody({required this.content, required this.accent});
  final PillContent content;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(color: accent.withValues(alpha: 0.2), shape: BoxShape.circle),
              child: Icon(content.done ? Icons.check_rounded : content.icon, color: accent, size: 20),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(content.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700)),
                  if (content.detail != null)
                    Text(content.detail!,
                        maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white60, fontSize: 13)),
                ],
              ),
            ),
          ],
        ),
        if (content.progress != null) ...[
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(3),
            child: TweenAnimationBuilder<double>(
              tween: Tween(end: content.progress),
              duration: const Duration(milliseconds: 400),
              curve: Curves.easeOutCubic,
              builder: (context, v, _) => LinearProgressIndicator(value: v, minHeight: 5, color: accent, backgroundColor: Colors.white24),
            ),
          ),
        ],
      ],
    );
  }
}
