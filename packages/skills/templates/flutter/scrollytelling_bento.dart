// Tactile · Scrollytelling Bento Grid (스크롤로 넘기는 벤토 그리드 이야기)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 화면이 고정된 채, 스크롤한 만큼 벤토 카드가 하나씩 떠오르고 아래 설명이
// 단계별로 바뀐다(단계가 바뀔 때 selectionClick). 진행은 손가락에 묶여 있어 되감기도 자연스럽다.
// 애니메이션 줄이기 설정이면 카드를 모두 보여 주고 설명만 바꾼다. 스크린리더는 모든 단계의 설명을 차례로 읽는다.
//
// ScrollytellingBento(
//   steps: const [
//     BentoStep(title: '모으기', body: '흩어진 계좌를 한 곳에', tile: AccountsTile()),
//     BentoStep(title: '나누기', body: '목적별 통장으로 자동 분배', tile: SplitTile()),
//     BentoStep(title: '불리기', body: '남는 돈은 이자로', tile: InterestTile()),
//   ],
//   footer: const SliverToBoxAdapter(child: StartButton()),
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';

class BentoStep {
  const BentoStep({required this.title, required this.body, required this.tile, this.color});
  final String title;
  final String body;

  /// 이 단계에서 떠오르는 벤토 카드 내용.
  final Widget tile;
  final Color? color;
}

class ScrollytellingBento extends StatefulWidget {
  const ScrollytellingBento({
    super.key,
    required this.steps,
    this.stepExtent = 360,
    this.header,
    this.footer,
    this.onStep,
  }) : assert(steps.length > 1);

  final List<BentoStep> steps;

  /// 한 단계를 넘기는 데 필요한 스크롤 거리.
  final double stepExtent;
  final Widget? header;
  final Widget? footer;
  final ValueChanged<int>? onStep;

  @override
  State<ScrollytellingBento> createState() => ScrollytellingBentoState();
}

class ScrollytellingBentoState extends State<ScrollytellingBento> {
  final _scroll = ScrollController();
  final _progress = ValueNotifier<double>(0); // 0 .. steps-1
  final _headerKey = GlobalKey();
  int _step = 0;

  /// 지금 단계.
  int get step => _step;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scroll.dispose();
    _progress.dispose();
    super.dispose();
  }

  void _onScroll() {
    final headerH = (_headerKey.currentContext?.findRenderObject() as RenderBox?)?.size.height ?? 0;
    final p = ((_scroll.offset - headerH) / widget.stepExtent).clamp(0.0, widget.steps.length - 1.0);
    _progress.value = p;
    final s = p.round();
    if (s != _step) {
      HapticFeedback.selectionClick();
      setState(() => _step = s);
      widget.onStep?.call(s);
    }
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.steps.length;
    final reduce = MediaQuery.disableAnimationsOf(context);
    return LayoutBuilder(builder: (context, c) {
      final frameH = c.maxHeight;
      return CustomScrollView(
        controller: _scroll,
        slivers: [
          if (widget.header != null) SliverToBoxAdapter(child: KeyedSubtree(key: _headerKey, child: widget.header!)),
          // 화면을 채운 채 고정되는 프레임. 뒤따르는 빈 공간을 스크롤하는 동안 진행도가 올라간다.
          // 한 묶음이라 마지막 단계까지 보고 나면 프레임이 밀려 올라가고 footer 가 보인다.
          SliverMainAxisGroup(
            slivers: [
              SliverPersistentHeader(
                pinned: true,
                delegate: _FrameDelegate(
                  height: frameH,
                  child: Semantics(
                    container: true,
                    label: [for (var i = 0; i < n; i++) '${i + 1}단계 ${widget.steps[i].title}. ${widget.steps[i].body}'].join('\n'),
                    excludeSemantics: true,
                    child: _Frame(steps: widget.steps, progress: _progress, step: _step, reduce: reduce),
                  ),
                ),
              ),
              SliverToBoxAdapter(child: SizedBox(height: widget.stepExtent * (n - 1))),
            ],
          ),
          if (widget.footer != null) widget.footer!,
        ],
      );
    });
  }
}

class _FrameDelegate extends SliverPersistentHeaderDelegate {
  _FrameDelegate({required this.height, required this.child});
  final double height;
  final Widget child;
  @override
  double get minExtent => height;
  @override
  double get maxExtent => height;
  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) => child;
  @override
  bool shouldRebuild(_FrameDelegate oldDelegate) => height != oldDelegate.height || child != oldDelegate.child;
}

class _Frame extends StatelessWidget {
  const _Frame({required this.steps, required this.progress, required this.step, required this.reduce});
  final List<BentoStep> steps;
  final ValueNotifier<double> progress;
  final int step;
  final bool reduce;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return ColoredBox(
      color: theme.scaffoldBackgroundColor,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        child: Column(
          children: [
            Expanded(
              child: ValueListenableBuilder<double>(
                valueListenable: progress,
                builder: (context, p, _) => _Grid(steps: steps, progress: reduce ? steps.length - 1.0 : p),
              ),
            ),
            const SizedBox(height: 20),
            // 단계 점
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                for (var i = 0; i < steps.length; i++)
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutCubic,
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    width: i == step ? 18 : 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: i == step ? theme.colorScheme.primary : const Color(0x22000000),
                      borderRadius: BorderRadius.circular(3),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 90,
              child: AnimatedSwitcher(
                duration: reduce ? Duration.zero : const Duration(milliseconds: 260),
                transitionBuilder: (child, a) => FadeTransition(
                  opacity: a,
                  child: SlideTransition(position: Tween(begin: const Offset(0, 0.25), end: Offset.zero).animate(a), child: child),
                ),
                child: Column(
                  key: ValueKey(step),
                  children: [
                    Text(steps[step].title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text(steps[step].body,
                        textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, color: Color(0xFF6B7684))),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 2개씩 줄을 지어, 줄마다 큰 칸·작은 칸 위치를 번갈아 놓는 벤토 배치.
class _Grid extends StatelessWidget {
  const _Grid({required this.steps, required this.progress});
  final List<BentoStep> steps;
  final double progress;

  Widget _tile(BuildContext context, int i) {
    // i 번째 카드는 진행도 i-1 → i 사이에서 떠오른다 (첫 카드는 처음부터 보임).
    final local = i == 0 ? 1.0 : (progress - (i - 1)).clamp(0.0, 1.0);
    final t = Curves.easeOutCubic.transform(local);
    final color = steps[i].color ?? Theme.of(context).colorScheme.primary.withValues(alpha: 0.1 + 0.06 * (i % 3));
    final focus = (1 - (progress - i).abs()).clamp(0.0, 1.0);
    return Opacity(
      opacity: t,
      child: Transform.translate(
        offset: Offset(0, 28 * (1 - t)),
        child: Transform.scale(
          scale: 0.92 + 0.08 * t,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: color,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.5 * focus), width: 2),
            ),
            child: ClipRRect(borderRadius: BorderRadius.circular(20), child: steps[i].tile),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var r = 0; r * 2 < steps.length; r++) {
      final a = r * 2;
      final b = a + 1;
      final bigFirst = r.isEven;
      rows.add(Expanded(
        child: b < steps.length
            ? Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(flex: bigFirst ? 3 : 2, child: _tile(context, a)),
                  const SizedBox(width: 12),
                  Expanded(flex: bigFirst ? 2 : 3, child: _tile(context, b)),
                ],
              )
            : _tile(context, a),
      ));
      if (b + 1 < steps.length) rows.add(const SizedBox(height: 12));
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: rows);
  }
}
