// Tactile · Onboarding Intro (첫 실행 소개 화면)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 옆으로 넘기면 그림이 글보다 늦게 따라와 깊이가 생기고, 한 장씩 걸리며 selectionClick.
// 마지막 장에서 버튼이 '시작하기'로 바뀌고, 누르면 화면이 앞으로 열리며 앱이 나타난다(mediumImpact). 언제든 건너뛸 수 있다.
// 한 번 본 사람에게 또 뜨지 않도록, 봤는지를 앱에서 저장해 보여 줄지 정한다.
//
// Stack(children: [
//   const HomePage(),
//   if (firstRun) Positioned.fill(child: OnboardingIntro(pages: pages, onDone: () => setState(() => firstRun = false))),
// ])
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

class IntroPage {
  const IntroPage({required this.art, required this.title, required this.text});

  /// 그림. 220×220 안팎이 알맞다.
  final Widget art;
  final String title;
  final String text;
}

class OnboardingIntro extends StatefulWidget {
  const OnboardingIntro({
    super.key,
    required this.pages,
    required this.onDone,
    this.color,
    this.backgroundColor = Colors.white,
    this.nextLabel = '다음',
    this.startLabel = '시작하기',
    this.skipLabel = '건너뛰기',
    this.spring = const SpringDescription(mass: 1, stiffness: 320, damping: 30),
  }) : assert(pages.length > 0);

  final List<IntroPage> pages;

  /// 열리는 움직임이 끝난 뒤 한 번 불린다.
  final VoidCallback onDone;
  final Color? color;
  final Color backgroundColor;
  final String nextLabel;
  final String startLabel;
  final String skipLabel;
  final SpringDescription spring;

  @override
  State<OnboardingIntro> createState() => _OnboardingIntroState();
}

class _OnboardingIntroState extends State<OnboardingIntro> with SingleTickerProviderStateMixin {
  final PageController _pages = PageController();
  late final AnimationController _open = AnimationController(vsync: this);
  int _index = 0;
  bool _leaving = false;

  int get _last => widget.pages.length - 1;
  double get _page => _pages.hasClients && _pages.position.haveDimensions ? _pages.page ?? 0 : _index.toDouble();

  void _next() {
    if (_index == _last) {
      _leave();
    } else if (MediaQuery.disableAnimationsOf(context)) {
      _pages.jumpToPage(_index + 1);
    } else {
      _pages.animateToPage(_index + 1, duration: const Duration(milliseconds: 380), curve: Curves.easeOutCubic);
    }
  }

  void _leave() {
    if (_leaving) return;
    setState(() => _leaving = true);
    HapticFeedback.mediumImpact();
    if (MediaQuery.disableAnimationsOf(context)) {
      widget.onDone();
      return;
    }
    _open.animateWith(SpringSimulation(widget.spring, 0, 1, 0)).whenComplete(() {
      if (mounted) widget.onDone();
    });
  }

  @override
  void dispose() {
    _pages.dispose();
    _open.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return BlockSemantics(
      child: IgnorePointer(
        ignoring: _leaving,
        child: AnimatedBuilder(
          animation: _open,
          builder: (context, child) => Opacity(
            opacity: 1 - _open.value,
            child: Transform.scale(scale: 1 + 0.06 * _open.value, child: child),
          ),
          child: Material(
            color: widget.backgroundColor,
            child: SafeArea(child: _content(context)),
          ),
        ),
      ),
    );
  }

  Widget _content(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final active = widget.color ?? scheme.primary;
    final rest = scheme.onSurface.withValues(alpha: 0.16);
    final last = _index == _last;
    return Column(
      children: [
        SizedBox(
          height: 48,
          child: Align(
            alignment: Alignment.centerRight,
            child: last
                ? null
                : TextButton(
                    onPressed: _leave,
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFF6B7684),
                      minimumSize: const Size(88, 48),
                    ),
                    child: Text(widget.skipLabel),
                  ),
          ),
        ),
        Expanded(
          child: PageView.builder(
            controller: _pages,
            physics: _SpringPagePhysics(widget.spring),
            itemCount: widget.pages.length,
            onPageChanged: (i) {
              HapticFeedback.selectionClick();
              setState(() => _index = i);
            },
            itemBuilder: _slide,
          ),
        ),
        Semantics(
          label: '${widget.pages.length}장 중 ${_index + 1}번째',
          child: AnimatedBuilder(
            animation: _pages,
            builder: (context, _) => Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                for (var i = 0; i <= _last; i++) _dot(1 - (_page - i).abs().clamp(0.0, 1.0), active, rest),
              ],
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
          child: FilledButton(
            onPressed: _next,
            style: FilledButton.styleFrom(
              backgroundColor: active,
              foregroundColor: Colors.white,
              minimumSize: const Size.fromHeight(56),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
              textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
            child: Text(last ? widget.startLabel : widget.nextLabel),
          ),
        ),
      ],
    );
  }

  Widget _dot(double near, Color active, Color rest) => Container(
        width: 6 + 16 * near,
        height: 6,
        margin: const EdgeInsets.symmetric(horizontal: 3),
        decoration: BoxDecoration(color: Color.lerp(rest, active, near), borderRadius: BorderRadius.circular(3)),
      );

  Widget _slide(BuildContext context, int i) {
    final p = widget.pages[i];
    final reduce = MediaQuery.disableAnimationsOf(context);
    return LayoutBuilder(
      builder: (context, box) => Center(
        child: SingleChildScrollView(
          primary: false,
          padding: const EdgeInsets.symmetric(horizontal: 32),
          child: AnimatedBuilder(
            animation: _pages,
            builder: (context, art) {
              final far = reduce ? 0.0 : (i - _page).clamp(-1.0, 1.0); // 0 = 지금 보는 장, 1 = 오른쪽 장
              return Column(
                children: [
                  Transform.translate(
                    offset: Offset(far * box.maxWidth * 0.4, 0),
                    child: Transform.scale(scale: 1 - far.abs() * 0.3, child: art),
                  ),
                  const SizedBox(height: 40),
                  Opacity(
                    opacity: (1 - far.abs() * 1.4).clamp(0.0, 1.0),
                    child: Column(
                      children: [
                        Text(
                          p.title,
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: Color(0xFF191F28), fontSize: 26, fontWeight: FontWeight.w700, height: 1.35),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          p.text,
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: Color(0xFF6B7684), fontSize: 16, height: 1.55),
                        ),
                      ],
                    ),
                  ),
                ],
              );
            },
            child: ExcludeSemantics(child: p.art),
          ),
        ),
      ),
    );
  }
}

/// 한 장씩 걸리되, 걸리는 힘을 브랜드 스프링으로 바꾼다.
class _SpringPagePhysics extends PageScrollPhysics {
  const _SpringPagePhysics(this._spring, {super.parent});

  final SpringDescription _spring;

  @override
  _SpringPagePhysics applyTo(ScrollPhysics? ancestor) => _SpringPagePhysics(_spring, parent: buildParent(ancestor));

  @override
  SpringDescription get spring => _spring;
}
