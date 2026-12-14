// Tactile Starter Kit · Health & Habit Tracker
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// 조립: Sticky Section & Tab Sync(걸음·수면·습관 탭) + Interactive Scrubbing Chart(주간 그래프)
//       + Spring Toggle(습관 체크리스트) + 오늘 습관 모두 완료 시 링이 차오르는 축하
// 페르소나: Fluid & Editorial (180/24) — 숫자와 링이 부드럽게 흐른다.
//
// 사용법: 템플릿 4개 파일을 lib/tactile/ 에 복사하고
//   void main() => runApp(const HealthHabitApp());
// 실제 앱에서는 HealthDashboard(steps: ..., sleep: ..., habits: ..., onHabitChanged: api.saveHabit) 만 가져다 쓴다.
import 'package:material_ui/material_ui.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/services.dart';

import 'scrubbing_chart.dart';
import 'spring_toggle.dart';
import 'sticky_tab_sync.dart';

const kHealthBrand = Color(0xFF12B886);
const _fluid = SpringDescription(mass: 1, stiffness: 180, damping: 24);

class Habit {
  const Habit({required this.id, required this.label, required this.emoji});
  final String id;
  final String label;
  final String emoji;
}

const demoSteps = [
  ChartPoint('월', 6420),
  ChartPoint('화', 8120),
  ChartPoint('수', 5310),
  ChartPoint('목', 10250),
  ChartPoint('금', 7480),
  ChartPoint('토', 12890),
  ChartPoint('일', 9030),
];

const demoSleep = [
  ChartPoint('월', 6.5),
  ChartPoint('화', 7.2),
  ChartPoint('수', 5.8),
  ChartPoint('목', 7.9),
  ChartPoint('금', 6.1),
  ChartPoint('토', 8.4),
  ChartPoint('일', 7.6),
];

const demoHabits = [
  Habit(id: 'water', label: '물 8잔 마시기', emoji: '💧'),
  Habit(id: 'stretch', label: '아침 스트레칭 10분', emoji: '🧘'),
  Habit(id: 'walk', label: '점심 산책', emoji: '🚶'),
  Habit(id: 'vitamin', label: '비타민 챙기기', emoji: '💊'),
  Habit(id: 'phone', label: '자기 전 휴대폰 내려놓기', emoji: '📵'),
];

String _comma(double v) {
  final s = v.round().toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return b.toString();
}

String _hours(double v) {
  final h = v.floor();
  final m = ((v - h) * 60).round();
  return m == 0 ? '$h시간' : '$h시간 $m분';
}

class HealthHabitApp extends StatelessWidget {
  const HealthHabitApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Tactile Health',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: kHealthBrand, primary: kHealthBrand)),
      home: const Scaffold(
        backgroundColor: Color(0xFFF7F8FA),
        body: SafeArea(
          bottom: false,
          child: HealthDashboard(steps: demoSteps, sleep: demoSleep, habits: demoHabits, initialDone: {'water'}),
        ),
      ),
    );
  }
}

/// 걸음·수면·습관 세 섹션. 위 탭이 스크롤과 맞물리고, 차트는 손가락으로 훑으면 그날 값이 크게 뜬다.
class HealthDashboard extends StatefulWidget {
  const HealthDashboard({
    super.key,
    required this.steps,
    required this.sleep,
    required this.habits,
    this.initialDone = const {},
    this.onHabitChanged,
    this.stepGoal = 10000,
  });

  final List<ChartPoint> steps;
  final List<ChartPoint> sleep;
  final List<Habit> habits;
  final Set<String> initialDone;
  final void Function(Habit habit, bool done)? onHabitChanged;
  final double stepGoal;

  @override
  State<HealthDashboard> createState() => HealthDashboardState();
}

class HealthDashboardState extends State<HealthDashboard> with SingleTickerProviderStateMixin {
  late final Set<String> _done = {...widget.initialDone};
  int? _stepIndex;
  int? _sleepIndex;

  // 습관 완료율 링 (0..1), Fluid 스프링으로 따라간다.
  late final AnimationController _ring = AnimationController.unbounded(vsync: this, value: _ratio);

  double get _ratio => widget.habits.isEmpty ? 0 : _done.length / widget.habits.length;

  /// 완료한 습관 id.
  Set<String> get done => Set.unmodifiable(_done);

  /// 오늘 습관을 모두 지켰는지.
  bool get allDone => widget.habits.isNotEmpty && _done.length == widget.habits.length;

  @override
  void dispose() {
    _ring.dispose();
    super.dispose();
  }

  void _toggle(Habit h, bool v) {
    final wasAll = allDone;
    setState(() => v ? _done.add(h.id) : _done.remove(h.id));
    widget.onHabitChanged?.call(h, v);
    if (MediaQuery.disableAnimationsOf(context)) {
      _ring.value = _ratio;
    } else {
      _ring.animateWith(SpringSimulation(_fluid, _ring.value, _ratio, _ring.velocity));
    }
    // 토글 자체는 selectionClick. 마지막 하나를 채운 순간만 크게.
    if (allDone && !wasAll) HapticFeedback.heavyImpact();
  }

  @override
  Widget build(BuildContext context) {
    final today = widget.steps.last;
    final step = _stepIndex == null ? today : widget.steps[_stepIndex!];
    final night = _sleepIndex == null ? widget.sleep.last : widget.sleep[_sleepIndex!];
    return StickyTabSync(
      color: kHealthBrand,
      background: const Color(0xFFF7F8FA),
      spring: _fluid,
      header: SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
          child: Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('요약', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                    SizedBox(height: 2),
                    Text('이번 주 기록', style: TextStyle(fontSize: 14, color: Color(0xFF8B95A1))),
                  ],
                ),
              ),
              _HabitRing(ring: _ring, done: _done.length, total: widget.habits.length),
            ],
          ),
        ),
      ),
      sections: [
        TabSection(
          label: '걸음',
          child: _Card(
            title: _stepIndex == null ? '오늘 걸음' : '${step.label}요일 걸음',
            value: '${_comma(step.value)}걸음',
            caption: step.value >= widget.stepGoal ? '목표 달성 🎉' : '목표까지 ${_comma(widget.stepGoal - step.value)}걸음',
            child: ScrubbingChart(
              points: widget.steps,
              color: kHealthBrand,
              height: 180,
              format: (v) => '${_comma(v)}걸음',
              semanticLabel: '이번 주 걸음 수',
              onScrub: (i) => setState(() => _stepIndex = i),
            ),
          ),
        ),
        TabSection(
          label: '수면',
          child: _Card(
            title: _sleepIndex == null ? '지난밤 수면' : '${night.label}요일 수면',
            value: _hours(night.value),
            caption: night.value >= 7 ? '충분히 잤어요' : '조금 부족해요',
            child: ScrubbingChart(
              points: widget.sleep,
              color: const Color(0xFF7C5CFF),
              height: 180,
              format: _hours,
              semanticLabel: '이번 주 수면 시간',
              onScrub: (i) => setState(() => _sleepIndex = i),
            ),
          ),
        ),
        TabSection(
          label: '습관',
          child: _Card(
            title: '오늘의 습관',
            value: '${_done.length} / ${widget.habits.length}',
            caption: allDone ? '오늘 습관을 모두 지켰어요 🎉' : '남은 습관 ${widget.habits.length - _done.length}개',
            liveCaption: true,
            child: Column(
              children: [
                for (final h in widget.habits)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Row(
                      children: [
                        Text(h.emoji, style: const TextStyle(fontSize: 22)),
                        const SizedBox(width: 12),
                        Expanded(
                          child: AnimatedDefaultTextStyle(
                            duration: const Duration(milliseconds: 200),
                            style: TextStyle(
                              fontSize: 16,
                              color: _done.contains(h.id) ? const Color(0xFF8B95A1) : const Color(0xFF191F28),
                              decoration: _done.contains(h.id) ? TextDecoration.lineThrough : TextDecoration.none,
                            ),
                            child: Text(h.label),
                          ),
                        ),
                        SpringToggle(
                          value: _done.contains(h.id),
                          activeColor: kHealthBrand,
                          semanticLabel: h.label,
                          onChanged: (v) => _toggle(h, v),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.title, required this.value, required this.caption, required this.child, this.liveCaption = false});
  final String title;
  final String value;
  final String caption;
  final Widget child;
  final bool liveCaption;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 4),
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 14, color: Color(0xFF8B95A1))),
          const SizedBox(height: 2),
          Text(value, style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
          Semantics(
            liveRegion: liveCaption,
            child: Text(caption, style: const TextStyle(fontSize: 14, color: kHealthBrand, fontWeight: FontWeight.w600)),
          ),
          const SizedBox(height: 14),
          child,
        ],
      ),
    );
  }
}

/// 습관 완료율 링. 값은 부모의 스프링 컨트롤러를 따라간다.
class _HabitRing extends StatelessWidget {
  const _HabitRing({required this.ring, required this.done, required this.total});
  final Animation<double> ring;
  final int done;
  final int total;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '오늘 습관 $total개 중 $done개 완료',
      excludeSemantics: true,
      child: SizedBox(
        width: 64,
        height: 64,
        child: AnimatedBuilder(
          animation: ring,
          builder: (context, _) => CustomPaint(
            painter: _RingPainter(ring.value.clamp(0.0, 1.2)),
            child: Center(
              child: Text(
                total == 0 ? '-' : '${(done / total * 100).round()}%',
                style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter(this.t);
  final double t;

  @override
  void paint(Canvas canvas, Size size) {
    final rect = (Offset.zero & size).deflate(5);
    final base = Paint()
      ..color = kHealthBrand.withValues(alpha: 0.15)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8;
    canvas.drawArc(rect, 0, 6.283185307179586, false, base);
    if (t <= 0) return;
    final fg = Paint()
      ..color = kHealthBrand
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(rect, -1.5707963267948966, 6.283185307179586 * t.clamp(0.0, 1.0), false, fg);
  }

  @override
  bool shouldRepaint(_RingPainter oldDelegate) => oldDelegate.t != t;
}
