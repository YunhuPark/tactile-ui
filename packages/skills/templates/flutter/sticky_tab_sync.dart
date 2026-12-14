// Tactile · Sticky Section & Tab Sync (스크롤과 맞물리는 고정 탭)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3 — 탭 바가 위에 붙어 있고, 스크롤하면 지금 보이는 섹션의 탭으로 밑줄이
// 스프링처럼 미끄러진다(selectionClick). 탭을 누르면 그 섹션으로 부드럽게 스크롤. 탭 줄도 따라 움직여
// 선택된 탭이 늘 보이게 한다. 스크린리더는 탭마다 selected 상태를 읽는다.
//
// StickyTabSync(
//   header: const SliverToBoxAdapter(child: StoreHeader()),
//   sections: [
//     TabSection(label: '추천', child: MenuList(best)),
//     TabSection(label: '면류', child: MenuList(noodles)),
//   ],
// )
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class TabSection {
  const TabSection({required this.label, required this.child});
  final String label;
  final Widget child;
}

class StickyTabSync extends StatefulWidget {
  const StickyTabSync({
    super.key,
    required this.sections,
    this.header,
    this.tabBarHeight = 48,
    this.color,
    this.background,
    this.onChanged,
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(sections.length > 0);

  final List<TabSection> sections;

  /// 탭 바 위에 올 슬리버 (예: 가게 정보). 스크롤되며 사라진다.
  final Widget? header;
  final double tabBarHeight;
  final Color? color;
  final Color? background;
  final ValueChanged<int>? onChanged;
  final SpringDescription spring;

  @override
  State<StickyTabSync> createState() => StickyTabSyncState();
}

class StickyTabSyncState extends State<StickyTabSync> with TickerProviderStateMixin {
  final _scroll = ScrollController();
  final _tabScroll = ScrollController();
  late List<GlobalKey> _sectionKeys = _keys();
  late List<GlobalKey> _tabKeys = _keys();
  final _rowKey = GlobalKey();
  late final AnimationController _left = AnimationController.unbounded(vsync: this);
  late final AnimationController _width = AnimationController.unbounded(vsync: this);
  int _active = 0;
  int? _jumping; // 탭으로 이동 중인 목표 (그동안 스크롤 판정으로 흔들리지 않게)
  bool _measured = false;

  /// 지금 선택된 섹션.
  int get active => _active;

  List<GlobalKey> _keys() => List.generate(widget.sections.length, (_) => GlobalKey());

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) => _moveIndicator(animate: false));
  }

  @override
  void didUpdateWidget(StickyTabSync oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.sections.length != widget.sections.length) {
      _sectionKeys = _keys();
      _tabKeys = _keys();
      _active = _active.clamp(0, widget.sections.length - 1);
      WidgetsBinding.instance.addPostFrameCallback((_) => _moveIndicator(animate: false));
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    _tabScroll.dispose();
    _left.dispose();
    _width.dispose();
    super.dispose();
  }

  /// [i] 번째 섹션 머리가 고정 탭 바 바로 아래에 오는 스크롤 위치.
  double? _offsetOf(int i) {
    final box = _sectionKeys[i].currentContext?.findRenderObject() as RenderBox?;
    final scrollBox = context.findRenderObject() as RenderBox?;
    if (box == null || scrollBox == null || !_scroll.hasClients) return null;
    // 화면에서 지금 섹션 머리의 위치 → 탭 바 아래까지 남은 거리만큼 더 스크롤하면 된다.
    final y = box.localToGlobal(Offset.zero, ancestor: scrollBox).dy;
    final barBottom = widget.tabBarHeight + MediaQuery.paddingOf(context).top;
    return _scroll.offset + y - barBottom;
  }

  bool _checkScheduled = false;

  // 스크롤 알림 시점엔 섹션 위치가 아직 이전 프레임 값이라, 판정은 레이아웃이 끝난 뒤에 한다.
  void _onScroll() {
    if (_checkScheduled) return;
    _checkScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkScheduled = false;
      if (mounted) _syncToScroll();
    });
  }

  void _syncToScroll() {
    if (_jumping != null) return;
    var next = 0;
    for (var i = 0; i < widget.sections.length; i++) {
      final o = _offsetOf(i);
      if (o != null && o <= _scroll.offset + 1) next = i;
    }
    // 맨 끝까지 내리면 마지막 섹션이 짧아도 선택되게.
    if (_scroll.hasClients && _scroll.offset >= _scroll.position.maxScrollExtent - 1) next = widget.sections.length - 1;
    _select(next);
  }

  void _select(int i) {
    if (i == _active) return;
    HapticFeedback.selectionClick();
    setState(() => _active = i);
    widget.onChanged?.call(i);
    _moveIndicator();
  }

  /// 탭을 눌러 [i] 번째 섹션으로 이동한다.
  Future<void> jumpTo(int i) async {
    final target = _offsetOf(i);
    if (target == null || !_scroll.hasClients) return;
    _select(i);
    _jumping = i;
    final to = target.clamp(0.0, _scroll.position.maxScrollExtent);
    if (MediaQuery.disableAnimationsOf(context)) {
      _scroll.jumpTo(to);
    } else {
      await _scroll.animateTo(to, duration: const Duration(milliseconds: 420), curve: Curves.easeOutCubic);
    }
    _jumping = null;
  }

  void _moveIndicator({bool animate = true}) {
    if (!mounted) return;
    final tab = _tabKeys[_active].currentContext?.findRenderObject() as RenderBox?;
    final row = _rowKey.currentContext?.findRenderObject() as RenderBox?;
    if (tab == null || row == null) return;
    final x = tab.localToGlobal(Offset.zero, ancestor: row).dx;
    final w = tab.size.width;
    if (!animate || !_measured || MediaQuery.disableAnimationsOf(context)) {
      _measured = true;
      _left.value = x;
      _width.value = w;
    } else {
      _left.animateWith(SpringSimulation(widget.spring, _left.value, x, _left.velocity));
      _width.animateWith(SpringSimulation(widget.spring, _width.value, w, _width.velocity));
    }
    // 선택된 탭이 탭 줄 가운데쯤 오도록.
    if (_tabScroll.hasClients) {
      final view = _tabScroll.position.viewportDimension;
      final to = (x + w / 2 - view / 2).clamp(0.0, _tabScroll.position.maxScrollExtent);
      if (animate) {
        _tabScroll.animateTo(to, duration: const Duration(milliseconds: 300), curve: Curves.easeOutCubic);
      } else {
        _tabScroll.jumpTo(to);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final color = widget.color ?? theme.colorScheme.primary;
    final bg = widget.background ?? theme.scaffoldBackgroundColor;
    final top = MediaQuery.paddingOf(context).top;

    final bar = ColoredBox(
      color: bg,
      child: Padding(
        padding: EdgeInsets.only(top: top),
        child: SizedBox(
          height: widget.tabBarHeight,
          child: DecoratedBox(
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0x14000000)))),
            child: SingleChildScrollView(
              controller: _tabScroll,
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Stack(
                key: _rowKey,
                children: [
                  Row(
                    children: [
                      for (var i = 0; i < widget.sections.length; i++)
                        Semantics(
                          key: _tabKeys[i],
                          selected: i == _active,
                          button: true,
                          label: widget.sections[i].label,
                          excludeSemantics: true,
                          onTap: () => jumpTo(i),
                          child: InkWell(
                            onTap: () => jumpTo(i),
                            child: Container(
                              height: widget.tabBarHeight,
                              alignment: Alignment.center,
                              padding: const EdgeInsets.symmetric(horizontal: 14),
                              child: AnimatedDefaultTextStyle(
                                duration: const Duration(milliseconds: 160),
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: i == _active ? FontWeight.w700 : FontWeight.w500,
                                  color: i == _active ? const Color(0xFF191F28) : const Color(0xFF8B95A1),
                                ),
                                child: Text(widget.sections[i].label),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  Positioned(
                    bottom: 0,
                    left: 0,
                    child: AnimatedBuilder(
                      animation: Listenable.merge([_left, _width]),
                      builder: (context, _) => Transform.translate(
                        offset: Offset(_left.value + 10, 0),
                        child: Container(
                          width: (_width.value - 20).clamp(0.0, double.infinity),
                          height: 3,
                          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2)),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );

    return CustomScrollView(
      controller: _scroll,
      slivers: [
        if (widget.header != null) widget.header!,
        SliverPersistentHeader(pinned: true, delegate: _BarDelegate(bar, widget.tabBarHeight + top)),
        // 섹션은 한 덩어리로 배치해 멀리 있는 섹션의 위치도 바로 알 수 있게 한다
        // (섹션이 아주 길다면 각 섹션 안에서 ListView 대신 Column 을 쓰는 지금 방식이 적당한 상한).
        SliverToBoxAdapter(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < widget.sections.length; i++) KeyedSubtree(key: _sectionKeys[i], child: widget.sections[i].child),
            ],
          ),
        ),
        // 마지막 섹션도 탭 바 바로 아래까지 올라올 수 있게 여백을 둔다.
        SliverLayoutBuilder(
          builder: (context, c) => SliverToBoxAdapter(child: SizedBox(height: c.viewportMainAxisExtent * 0.5)),
        ),
      ],
    );
  }
}

class _BarDelegate extends SliverPersistentHeaderDelegate {
  _BarDelegate(this.child, this.height);
  final Widget child;
  final double height;

  @override
  double get minExtent => height;
  @override
  double get maxExtent => height;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) => child;

  @override
  bool shouldRebuild(_BarDelegate oldDelegate) => true;
}
