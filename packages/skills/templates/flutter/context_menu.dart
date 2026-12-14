// Tactile · Long-Press Context Menu & Blur (길게 눌러 떠오르는 메뉴)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 누르는 동안 살짝 눌려 들어가다가(진행 신호), 길게 누름이 확정되면 mediumImpact 와 함께
// 배경이 블러되고 요소가 떠오르며 메뉴가 스프링으로 펼쳐진다. 스크린리더는 같은 항목을 사용자 지정 동작으로.
//
// TactileContextMenu(
//   actions: [
//     TactileMenuAction(label: '답장', icon: Icons.reply_rounded, onTap: reply),
//     TactileMenuAction(label: '삭제', icon: Icons.delete_outline_rounded, onTap: remove, destructive: true),
//   ],
//   child: MessageBubble(msg),
// )
import 'dart:ui' show ImageFilter;

import 'package:material_ui/material_ui.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter/services.dart';

class TactileMenuAction {
  const TactileMenuAction({required this.label, required this.icon, required this.onTap, this.destructive = false});
  final String label;
  final IconData icon;
  final VoidCallback onTap;
  final bool destructive;
}

class TactileContextMenu extends StatefulWidget {
  const TactileContextMenu({
    super.key,
    required this.child,
    required this.actions,
    this.blur = 14,
    this.borderRadius = 16,
  }) : assert(actions.length > 0);

  final Widget child;
  final List<TactileMenuAction> actions;
  final double blur;

  /// 떠오른 복제본의 모서리 (원본 모양과 맞춘다).
  final double borderRadius;

  @override
  State<TactileContextMenu> createState() => TactileContextMenuState();
}

class TactileContextMenuState extends State<TactileContextMenu> {
  bool _pressing = false;

  /// 코드로 메뉴를 연다.
  Future<void> open() async {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    HapticFeedback.mediumImpact();
    setState(() => _pressing = false);
    final rect = box.localToGlobal(Offset.zero) & box.size;
    final picked = await Navigator.of(context).push<TactileMenuAction>(_MenuRoute(
      rect: rect,
      blur: widget.blur,
      radius: widget.borderRadius,
      actions: widget.actions,
      child: widget.child,
    ));
    picked?.onTap();
  }

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Semantics(
      customSemanticsActions: {
        for (final a in widget.actions) CustomSemanticsAction(label: a.label): a.onTap,
      },
      child: GestureDetector(
        onTapDown: (_) => setState(() => _pressing = true),
        onTapUp: (_) => setState(() => _pressing = false),
        onTapCancel: () => setState(() => _pressing = false),
        onLongPress: open,
        child: AnimatedScale(
          // 길게 누름 판정(약 0.5초) 동안 천천히 눌려 들어가 "곧 열린다"를 알린다.
          scale: _pressing ? 0.95 : 1,
          duration: reduce ? Duration.zero : Duration(milliseconds: _pressing ? 450 : 160),
          curve: Curves.easeOut,
          child: widget.child,
        ),
      ),
    );
  }
}

class _MenuRoute extends PopupRoute<TactileMenuAction> {
  _MenuRoute({required this.rect, required this.blur, required this.radius, required this.actions, required this.child});
  final Rect rect;
  final double blur;
  final double radius;
  final List<TactileMenuAction> actions;
  final Widget child;

  @override
  Color? get barrierColor => null;
  @override
  bool get barrierDismissible => true;
  @override
  String? get barrierLabel => '메뉴 닫기';
  @override
  Duration get transitionDuration => const Duration(milliseconds: 380);
  @override
  Duration get reverseTransitionDuration => const Duration(milliseconds: 200);

  @override
  Widget buildPage(BuildContext context, Animation<double> animation, Animation<double> secondaryAnimation) {
    return _MenuPage(route: this, animation: animation);
  }
}

class _MenuPage extends StatelessWidget {
  const _MenuPage({required this.route, required this.animation});
  final _MenuRoute route;
  final Animation<double> animation;

  static const _menuWidth = 230.0;
  static const _rowHeight = 48.0;

  @override
  Widget build(BuildContext context) {
    // MediaQuery 크기 대신 실제로 쓸 수 있는 영역(분할 화면·중첩 내비게이터 포함)을 기준으로 배치한다.
    return LayoutBuilder(builder: (context, c) => _build(context, c.biggest));
  }

  Widget _build(BuildContext context, Size screen) {
    final pad = MediaQuery.paddingOf(context);
    final reduce = MediaQuery.disableAnimationsOf(context);
    final rect = route.rect;
    final menuH = route.actions.length * _rowHeight;
    // 아래 공간이 모자라면 메뉴를 위로, 그래도 모자라면 요소를 위로 밀어 올린다.
    final below = screen.height - pad.bottom - rect.bottom - 12;
    final placeBelow = below >= menuH || rect.top - pad.top < menuH;
    final shift = placeBelow ? (below < menuH ? below - menuH : 0.0) : 0.0;
    final left = (rect.left).clamp(12.0, screen.width - _menuWidth - 12);

    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final t = reduce ? 1.0 : animation.value;
        final pop = reduce ? 1.0 : Curves.easeOutBack.transform(t);
        final itemTop = rect.top + shift * t;
        return Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                onTap: () => Navigator.of(context).pop(),
                child: BackdropFilter(
                  filter: ImageFilter.blur(sigmaX: route.blur * t, sigmaY: route.blur * t),
                  child: ColoredBox(color: Colors.black.withValues(alpha: 0.18 * t)),
                ),
              ),
            ),
            Positioned(
              left: rect.left,
              top: itemTop,
              width: rect.width,
              height: rect.height,
              child: ExcludeSemantics(
                child: Transform.scale(
                  scale: 1 + 0.04 * pop,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(route.radius),
                      boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.18 * t), blurRadius: 24, offset: const Offset(0, 8))],
                    ),
                    child: IgnorePointer(child: route.child),
                  ),
                ),
              ),
            ),
            Positioned(
              left: left,
              width: _menuWidth,
              top: placeBelow ? itemTop + rect.height + 12 : null,
              bottom: placeBelow ? null : screen.height - rect.top + 12,
              child: Opacity(
                opacity: t.clamp(0.0, 1.0),
                child: Transform.scale(
                  scale: 0.6 + 0.4 * pop,
                  alignment: placeBelow ? Alignment.topLeft : Alignment.bottomLeft,
                  child: _Menu(actions: route.actions),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _Menu extends StatelessWidget {
  const _Menu({required this.actions});
  final List<TactileMenuAction> actions;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: 0.96),
      borderRadius: BorderRadius.circular(14),
      clipBehavior: Clip.antiAlias,
      elevation: 0,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < actions.length; i++) ...[
            if (i > 0) const Divider(height: 1, thickness: 0.5),
            InkWell(
              onTap: () {
                HapticFeedback.selectionClick();
                Navigator.of(context).pop(actions[i]);
              },
              child: SizedBox(
                height: _MenuPage._rowHeight - (i > 0 ? 1 : 0),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          actions[i].label,
                          style: TextStyle(
                            fontSize: 16,
                            color: actions[i].destructive ? const Color(0xFFF04452) : const Color(0xFF191F28),
                          ),
                        ),
                      ),
                      Icon(actions[i].icon, size: 20, color: actions[i].destructive ? const Color(0xFFF04452) : const Color(0xFF191F28)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
